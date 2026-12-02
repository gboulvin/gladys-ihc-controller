import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IhcClient, parseResources, parseRuntimeValue } from '../src/ihc.js';

const TYPES = ['light', 'input'];

test('parseResources reads type:id:name entries and reports the invalid ones', () => {
  const { resources, errors } = parseResources(
    'light:12345:Living room; input:23456\nbogus:1:x; light:abc:y; light:12345:dup',
    TYPES,
  );
  assert.deepEqual(resources, [
    { type: 'light', id: '12345', name: 'Living room' },
    { type: 'input', id: '23456', name: 'input 23456' },
  ]);
  assert.equal(errors.length, 3);
});

test('parseRuntimeValue reads booleans, integers and floats', () => {
  assert.equal(parseRuntimeValue('<ns2:value>true</ns2:value>'), true);
  assert.equal(parseRuntimeValue('<ns2:value>false</ns2:value>'), false);
  assert.equal(parseRuntimeValue('<ns2:integer>42</ns2:integer>'), 42);
  assert.equal(parseRuntimeValue('<ns2:floatingPointValue>21.5</ns2:floatingPointValue>'), 21.5);
  assert.equal(parseRuntimeValue('<nothing/>'), undefined);
});

function fakeFetch(handler) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    const { status = 200, body = '', cookie } = handler(url, init);
    return {
      ok: status < 400,
      status,
      text: async () => body,
      headers: { get: (name) => (name === 'set-cookie' ? (cookie ?? null) : null) },
    };
  };
  return { impl, calls };
}

test('the client logs in, then reads and writes with the session cookie', async () => {
  const { impl, calls } = fakeFetch((url) =>
    url.endsWith('AuthenticationService')
      ? { body: '<loginWasSuccessful>true</loginWasSuccessful>', cookie: 'sid=abc; Path=/' }
      : { body: '<ns2:value>true</ns2:value>' },
  );
  const client = new IhcClient({
    host: 'http://192.168.1.20/',
    username: 'u',
    password: 'p<&',
    fetchImpl: impl,
  });
  assert.equal(await client.getValue('12345'), true);
  await client.setValue('12345', 'integer', 55.4);
  assert.equal(calls[0].url, 'http://192.168.1.20/ws/AuthenticationService');
  assert.match(calls[0].init.body, /p&lt;&amp;/, 'credentials are XML-escaped');
  assert.equal(calls[1].init.headers.Cookie, 'sid=abc');
  assert.match(calls[2].init.body, /WSIntegerValue.*<ns2:integer>55<\/ns2:integer>/);
  assert.equal(calls.filter((c) => c.url.endsWith('AuthenticationService')).length, 1);
});

test('a refused login throws', async () => {
  const { impl } = fakeFetch(() => ({ body: '<loginWasSuccessful>false</loginWasSuccessful>' }));
  const client = new IhcClient({ host: 'h', username: 'u', password: 'p', fetchImpl: impl });
  await assert.rejects(client.getValue('1'), /refused the login/);
});
