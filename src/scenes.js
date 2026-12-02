// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the same `key`.
//   - set_output : switch an IHC light, dimmer or relay on, off or toggle it;
//   - refresh    : read the controller now instead of waiting for the timer.
// Scene TRIGGERS are fired by src/controller.js.
// Throwing fails THIS action only; the scene goes on.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { RESOURCE_TYPES, findResource } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_output(gladys, { fields, controller }) {
    logger.info(`Scene action set_output <- ${fields.device} ${fields.state}`);
    const resource = findResource(gladys, controller.resources(), fields.device);
    if (!resource || !RESOURCE_TYPES[resource.type].writable) {
      throw new Error('This device is not an IHC output');
    }
    let on = fields.state === 'on';
    if (fields.state === 'toggle') on = !controller.stateOf(resource);
    const value = RESOURCE_TYPES[resource.type].kind === 'boolean' ? on : on ? 100 : 0;
    await controller.setValue(fields.device, value);
    return { state: on };
  },

  async refresh(gladys, { controller }) {
    const updated = await controller.refresh();
    return { updated };
  },
};
