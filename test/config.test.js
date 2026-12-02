import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('defaults apply and the resource list is parsed', () => {
  const config = normalizeConfig({ host: ' 10.0.0.2 ', resources: 'light:1:A;nope' });
  assert.equal(config.host, '10.0.0.2');
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.equal(config.parsedResources.length, 1);
  assert.deepEqual(config.resourceErrors, ['nope']);
});

test('the refresh interval is coerced and clamped', () => {
  assert.equal(normalizeConfig({ poll_frequency: '30' }).poll_frequency, 30);
  assert.equal(normalizeConfig({ poll_frequency: 0 }).poll_frequency, 2);
  assert.equal(normalizeConfig({ poll_frequency: 99999 }).poll_frequency, 3600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 10);
});
