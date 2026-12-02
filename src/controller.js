// -----------------------------------------------------------------------------
// Runtime of the integration: keeps the IHC controller and Gladys in sync.
//
//   - a timer reads every listed resource and publishes the changes;
//   - an input that changes fires the `input_changed` scene trigger;
//   - the link to the controller going up or down fires `controller_connection`.
//
// Everything is created from a factory so the tests can inject a fake client.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { IhcClient } from './ihc.js';
import {
  FEATURE_KEY,
  RESOURCE_TYPES,
  findResource,
  idsOf,
  toGladysState,
} from './devices/index.js';

const logger = createLogger({ name: 'controller' });

export const INPUT_CHANGED_TRIGGER = 'input_changed';
export const CONNECTION_TRIGGER = 'controller_connection';
export const SCENE_TRIGGER_KEYS = [INPUT_CHANGED_TRIGGER, CONNECTION_TRIGGER];

export function createController(gladys, { clientFactory = (cfg) => new IhcClient(cfg) } = {}) {
  let config = null;
  let client = null;
  let timer = null;
  let connected = null; // null = unknown, then true / false
  const lastStates = new Map(); // feature external_id -> last published state

  const resources = () => config?.parsedResources ?? [];

  async function setConnected(value) {
    if (connected === value) return;
    const previous = connected;
    connected = value;
    await gladys
      .setConnectionStatus(
        value,
        value
          ? undefined
          : {
              en: 'The IHC controller is unreachable, check the address and the credentials.',
              fr: "Le contrôleur IHC est injoignable, vérifiez l'adresse et les identifiants.",
              de: 'Der IHC-Controller ist nicht erreichbar, prüfen Sie Adresse und Zugangsdaten.',
              es: 'El controlador IHC no responde, compruebe la dirección y las credenciales.',
            },
      )
      .catch((err) => logger.warn('setConnectionStatus failed', err));
    // The first reading is not a change: only announce real transitions.
    if (previous !== null) {
      await gladys
        .publishSceneEvent(CONNECTION_TRIGGER, { state: value ? 'connected' : 'disconnected' })
        .catch((err) => logger.warn('publishSceneEvent failed', err));
    }
  }

  async function publishResource(resource, raw) {
    const featureId = idsOf(gladys, resource).feature(FEATURE_KEY);
    const state = toGladysState(resource, raw);
    const previous = lastStates.get(featureId);
    if (previous === state) return false;
    lastStates.set(featureId, state);
    await gladys.publishState(featureId, state);
    if (resource.type === 'input' && previous !== undefined) {
      await gladys.publishSceneEvent(INPUT_CHANGED_TRIGGER, {
        device: idsOf(gladys, resource).device,
        state: state === 1 ? 'on' : 'off',
        name: resource.name,
      });
    }
    return true;
  }

  /** Read every resource once. Resolves the number of states that changed. */
  async function refresh() {
    if (!client || resources().length === 0) return 0;
    let changed = 0;
    try {
      for (const resource of resources()) {
        const raw = await client.getValue(resource.id);
        if (await publishResource(resource, raw)) changed += 1;
      }
      await setConnected(true);
    } catch (err) {
      logger.warn(`Reading the IHC controller failed: ${err.message}`);
      await setConnected(false);
    }
    return changed;
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  /** (Re)start with a configuration: new client, new timer, first read. */
  async function start(newConfig) {
    stop();
    config = newConfig;
    lastStates.clear();
    client = null;
    if (!config.host || !config.username || !config.password) {
      logger.info('Not configured yet: waiting for the controller address and credentials');
      return;
    }
    client = clientFactory({
      host: config.host,
      username: config.username,
      password: config.password,
    });
    await refresh();
    timer = setInterval(() => {
      refresh().catch((err) => logger.error('Refresh failed', err));
    }, config.poll_frequency * 1000);
    timer.unref?.();
  }

  /** Send a command to a resource and publish the new state. */
  async function setValue(externalId, value) {
    const resource = findResource(gladys, resources(), externalId);
    if (!client || !resource) throw new Error(`Unknown or unconfigured device ${externalId}`);
    const template = RESOURCE_TYPES[resource.type];
    if (!template.writable) throw new Error(`${resource.name} is read-only`);
    const sent = template.kind === 'boolean' ? Boolean(value) : Number(value);
    await client.setValue(resource.id, template.kind, sent);
    await publishResource(
      resource,
      template.kind === 'boolean' ? sent : Math.min(100, Math.max(0, sent)),
    );
  }

  /** Current known state of a resource (1/0 or number), if read yet. */
  const stateOf = (resource) => lastStates.get(idsOf(gladys, resource).feature(FEATURE_KEY));

  return {
    start,
    stop,
    refresh,
    setValue,
    stateOf,
    resources,
    isConnected: () => connected,
  };
}
