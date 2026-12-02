// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// so the rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

import { parseResources } from './ihc.js';
import { RESOURCE_TYPE_KEYS } from './devices/index.js';

// Defaults: they MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  host: '',
  username: '',
  password: '',
  resources: '',
  // Seconds between two reads of the controller.
  poll_frequency: 10,
};

/**
 * Merge the user config with the defaults, and parse the resource list.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  const { resources, errors } = parseResources(raw.resources, RESOURCE_TYPE_KEYS);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: String(raw.host ?? '').trim(),
    poll_frequency: Number.isFinite(poll) ? Math.min(3600, Math.max(2, poll)) : 10,
    parsedResources: resources,
    resourceErrors: errors,
  };
}
