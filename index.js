// -----------------------------------------------------------------------------
// Entry point: SDK wiring only. The work lives in src/controller.js (polling
// and commands), src/scenes.js and src/widgets.js. Handlers are registered
// BEFORE connect().
//
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createController } from './src/controller.js';
import { buildDiscoveredDevices } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const controller = createController(gladys);

let config = normalizeConfig();

async function publishDevices() {
  if (config.resourceErrors.length > 0) {
    logger.warn(`Ignored invalid resource entries: ${config.resourceErrors.join(' | ')}`);
  }
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config.parsedResources));
}

// Discovery: the devices are the resources the user listed.
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the listed IHC resources');
  await publishDevices();
});

// Command: the user acts on a light, dimmer or relay.
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  // Throwing sends a success:false acknowledgement to Gladys.
  await controller.setValue(feature.external_id, value);
});

// Polling is driven by the controller's own timer (devices are published with
// should_poll: false); a Gladys poll just forces a read.
gladys.onPoll(async () => {
  await controller.refresh();
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, controller }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, controller }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, controller }),
    );
  }
}

async function applyConfig(rawConfig) {
  config = normalizeConfig(rawConfig);
  await publishDevices();
  await controller.start(config);
  refreshWidgets(gladys);
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  await applyConfig(newConfig);
});

gladys.on('connected', async () => {
  try {
    await applyConfig(await gladys.getConfig());
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.on('disconnected', () => controller.stop());

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  controller.stop();
});

logger.info('Starting the IHC Controller integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
