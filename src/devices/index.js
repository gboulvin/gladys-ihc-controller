// -----------------------------------------------------------------------------
// Device catalog: one Gladys device per IHC resource listed by the user.
//
// IHC has no discovery: the resource ids live in the installer's project, so
// the user lists them in the configuration (`type:id:name`). Each type below
// maps to one Gladys feature and to the value kind the controller expects.
//
// External ids are built from the resource id, the one thing that never
// changes in an IHC project: renaming a device never creates a new one.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const FEATURE_KEY = 'state';

/** Feature template and value kind of every resource type. */
export const RESOURCE_TYPES = {
  light: {
    category: DEVICE_FEATURE_CATEGORIES.LIGHT,
    type: DEVICE_FEATURE_TYPES.LIGHT.BINARY,
    min: 0,
    max: 1,
    writable: true,
    kind: 'boolean',
  },
  dimmer: {
    category: DEVICE_FEATURE_CATEGORIES.LIGHT,
    type: DEVICE_FEATURE_TYPES.LIGHT.BRIGHTNESS,
    unit: DEVICE_FEATURE_UNITS.PERCENT,
    min: 0,
    max: 100,
    writable: true,
    kind: 'integer',
  },
  relay: {
    category: DEVICE_FEATURE_CATEGORIES.SWITCH,
    type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
    min: 0,
    max: 1,
    writable: true,
    kind: 'boolean',
  },
  input: {
    category: DEVICE_FEATURE_CATEGORIES.SWITCH,
    type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
    min: 0,
    max: 1,
    writable: false,
    kind: 'boolean',
  },
  temperature: {
    category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
    type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.CELSIUS,
    min: -50,
    max: 100,
    writable: false,
    kind: 'float',
  },
  humidity: {
    category: DEVICE_FEATURE_CATEGORIES.HUMIDITY_SENSOR,
    type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.PERCENT,
    min: 0,
    max: 100,
    writable: false,
    kind: 'float',
  },
};

export const RESOURCE_TYPE_KEYS = Object.keys(RESOURCE_TYPES);

/** The Gladys external ids of a resource. */
export function idsOf(gladys, resource) {
  return gladys.externalIds(resource.type, resource.id);
}

/** Discovery payload of one resource. */
export function buildDevice(gladys, resource) {
  const template = RESOURCE_TYPES[resource.type];
  const ids = idsOf(gladys, resource);
  const feature = {
    name: resource.name,
    external_id: ids.feature(FEATURE_KEY),
    category: template.category,
    type: template.type,
    min: template.min,
    max: template.max,
    read_only: !template.writable,
    has_feedback: template.writable,
    keep_history: true,
  };
  if (template.unit) feature.unit = template.unit;
  return {
    name: resource.name,
    external_id: ids.device,
    // The integration reads the controller on its own timer (see
    // src/controller.js): Gladys must not poll on top of it.
    should_poll: false,
    features: [feature],
  };
}

/** Discovery payload of every resource. */
export function buildDiscoveredDevices(gladys, resources) {
  return resources.map((resource) => buildDevice(gladys, resource));
}

/** Find a resource from a device or feature external_id. */
export function findResource(gladys, resources, externalId) {
  return resources.find((resource) => {
    const ids = idsOf(gladys, resource);
    return ids.device === externalId || ids.feature(FEATURE_KEY) === externalId;
  });
}

/** Convert a value read from the controller to the number Gladys stores. */
export function toGladysState(resource, raw) {
  if (typeof raw === 'boolean') return raw ? 1 : 0;
  const { min, max } = RESOURCE_TYPES[resource.type];
  return Math.min(max, Math.max(min, Number(raw)));
}
