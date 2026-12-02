import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { createController } from '../src/controller.js';
import { buildDiscoveredDevices, RESOURCE_TYPE_KEYS } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { IHC_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';

const RAW = {
  host: '192.168.1.20',
  username: 'u',
  password: 'p',
  resources: 'light:1:Hall; dimmer:2:Desk; relay:3:Pump; input:4:Button; temperature:5:Attic',
};

function fakeClient(values) {
  const writes = [];
  return {
    writes,
    values,
    fail: false,
    async getValue(id) {
      if (this.fail) throw new Error('down');
      return this.values[id];
    },
    async setValue(id, kind, value) {
      writes.push({ id, kind, value });
      this.values[id] = value;
    },
  };
}

async function setup(raw = RAW) {
  const gladys = createFakeGladys({ config: raw });
  const client = fakeClient({ 1: false, 2: 30, 3: false, 4: false, 5: 18.5 });
  const controller = createController(gladys, { clientFactory: () => client });
  const config = normalizeConfig(raw);
  gladys.fake.config = raw;
  return { gladys, client, controller, config };
}

test('every resource type becomes a device with the mandatory feature fields', async () => {
  const { gladys, config } = await setup();
  const devices = buildDiscoveredDevices(gladys, config.parsedResources);
  assert.equal(devices.length, 5);
  assert.ok(RESOURCE_TYPE_KEYS.length >= 5);
  // The fake Gladys refuses a feature missing name/min/max/read_only/has_feedback.
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 5);
  const input = gladys.fake.discoveredDevices.find((d) => d.name === 'Button');
  assert.equal(input.features[0].read_only, true);
});

test('start reads the controller, publishes states and reports the connection', async () => {
  const { gladys, controller, config } = await setup();
  await controller.start(config);
  controller.stop();
  assert.equal(gladys.fake.states.length, 5);
  assert.equal(gladys.fake.connectionStatus?.connected ?? gladys.fake.connectionStatus, true);
  assert.equal(controller.isConnected(), true);
});

test('a changed input fires input_changed once, the first read fires nothing', async () => {
  const { gladys, client, controller, config } = await setup();
  await controller.start(config);
  controller.stop();
  assert.equal(gladys.fake.sceneEvents.length, 0);
  client.values[4] = true;
  assert.equal(await controller.refresh(), 1);
  assert.equal(await controller.refresh(), 0);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, 'input_changed');
  assert.equal(gladys.fake.sceneEvents[0].data.state, 'on');
});

test('losing then recovering the controller fires controller_connection', async () => {
  const { gladys, client, controller, config } = await setup();
  await controller.start(config);
  controller.stop();
  client.fail = true;
  await controller.refresh();
  client.fail = false;
  await controller.refresh();
  const states = gladys.fake.sceneEvents.map((e) => e.data.state);
  assert.deepEqual(states, ['disconnected', 'connected']);
});

test('onSetValue style commands reach the controller and refuse read-only inputs', async () => {
  const { gladys, client, controller, config } = await setup();
  await controller.start(config);
  controller.stop();
  const [hall, desk, , button] = buildDiscoveredDevices(gladys, config.parsedResources);
  await controller.setValue(hall.features[0].external_id, 1);
  await controller.setValue(desk.features[0].external_id, 150);
  assert.deepEqual(client.writes, [
    { id: '1', kind: 'boolean', value: true },
    { id: '2', kind: 'integer', value: 150 },
  ]);
  assert.equal(gladys.fake.lastState(desk.features[0].external_id), 100);
  await assert.rejects(controller.setValue(button.features[0].external_id, 1), /read-only/);
  await assert.rejects(controller.setValue('unknown', 1), /Unknown/);
});

test('nothing is read until the address and credentials are set', async () => {
  const { gladys, controller } = await setup();
  await controller.start(normalizeConfig({}));
  assert.equal(gladys.fake.states.length, 0);
});

test('scene actions: set_output (on, off, toggle) and refresh', async () => {
  const { gladys, client, controller, config } = await setup();
  await controller.start(config);
  controller.stop();
  const hall = buildDiscoveredDevices(gladys, config.parsedResources)[0].external_id;
  const run = (name, fields) => SCENE_ACTIONS[name](gladys, { fields, controller });
  assert.deepEqual(await run('set_output', { device: hall, state: 'on' }), { state: true });
  assert.deepEqual(await run('set_output', { device: hall, state: 'toggle' }), { state: false });
  assert.equal(client.writes.at(-1).value, false);
  await assert.rejects(run('set_output', { device: 'nope', state: 'on' }), /not an IHC output/);
  client.values[5] = 20;
  assert.deepEqual(await run('refresh', {}), { updated: 1 });
});

test('the widget content is valid, bound to published features, and its button works', async () => {
  const { gladys, controller, config } = await setup();
  await controller.start(config);
  controller.stop();
  const widget = WIDGETS[IHC_STATUS_WIDGET];
  const content = await widget.get(gladys, { settings: {}, language: 'en', controller });
  assert.deepEqual(validateWidgetContent(content), []);
  const published = new Set(
    buildDiscoveredDevices(gladys, config.parsedResources).flatMap((d) =>
      d.features.map((f) => f.external_id),
    ),
  );
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 5);
  for (const tile of tiles) assert.ok(published.has(tile.device_feature));
  const button = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: button.action.key, controller });
  assert.ok(toast.en);
  await assert.rejects(widget.action(gladys, { actionKey: 'x', controller }), /Unknown/);
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes.length > 0, true);
});
