// -----------------------------------------------------------------------------
// Minimal client of the IHC controller (Schneider Electric / LK) web services.
//
// The controller exposes SOAP services over plain HTTP on the local network:
//   - /ws/AuthenticationService         : log in, returns a session cookie;
//   - /ws/ResourceInteractionService    : read and write a "resource" (an
//     input, an output, a sensor...) addressed by its numeric resource id.
//
// Resource ids come from the installer's IHC Visual project (they are shown in
// the project tree): the user lists the ones to expose in the configuration.
//
// The `fetch` implementation is injectable so the tests never touch a network.
// -----------------------------------------------------------------------------

const ENVELOPE_START =
  '<?xml version="1.0" encoding="UTF-8"?>' +
  '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" ' +
  'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><soapenv:Body>';
const ENVELOPE_END = '</soapenv:Body></soapenv:Envelope>';

const REQUEST_TIMEOUT_MS = 8000;

function xmlEscape(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Parse the `resources` setting: entries separated by `;` or new lines, each
 * one `type:id:name` (the name is optional), e.g. `light:12345:Living room`.
 * Invalid or duplicated entries are reported in `errors` and skipped.
 * @param {string} text
 * @param {string[]} validTypes
 */
export function parseResources(text, validTypes) {
  const resources = [];
  const errors = [];
  const seen = new Set();
  for (const raw of String(text ?? '').split(/[;\n]/)) {
    const entry = raw.trim();
    if (!entry) continue;
    const [type, id, ...nameParts] = entry.split(':').map((part) => part.trim());
    if (!validTypes.includes(type) || !/^\d+$/.test(id ?? '')) {
      errors.push(entry);
      continue;
    }
    if (seen.has(id)) {
      errors.push(entry);
      continue;
    }
    seen.add(id);
    resources.push({ type, id, name: nameParts.join(':').trim() || `${type} ${id}` });
  }
  return { resources, errors };
}

/**
 * Extract the typed value out of a getRuntimeValue / waitForResourceValueChanges
 * answer: a boolean, an integer or a floating point value.
 * @returns {boolean | number | undefined}
 */
export function parseRuntimeValue(xml) {
  const bool = xml.match(/<[\w-]*:?value>\s*(true|false)\s*</i);
  if (bool) return bool[1].toLowerCase() === 'true';
  const int = xml.match(/<[\w-]*:?integer>\s*(-?\d+)\s*</);
  if (int) return Number(int[1]);
  const float = xml.match(/<[\w-]*:?floatingPointValue>\s*(-?[\d.]+(?:e[-+]?\d+)?)\s*</i);
  if (float) return Number(float[1]);
  return undefined;
}

export class IhcClient {
  /**
   * @param {{ host: string, username: string, password: string, fetchImpl?: typeof fetch }} options
   */
  constructor({ host, username, password, fetchImpl = globalThis.fetch }) {
    this.host = String(host)
      .trim()
      .replace(/^https?:\/\//, '')
      .replace(/\/+$/, '');
    this.username = username;
    this.password = password;
    this.fetch = fetchImpl;
    this.cookie = null;
  }

  async soap(service, action, body, { withSession = true } = {}) {
    const headers = { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: action };
    if (withSession && this.cookie) headers.Cookie = this.cookie;
    const response = await this.fetch(`http://${this.host}/ws/${service}`, {
      method: 'POST',
      headers,
      body: ENVELOPE_START + body + ENVELOPE_END,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`IHC controller answered HTTP ${response.status}`);
    }
    return { xml: await response.text(), headers: response.headers };
  }

  /** Log in; throws when the controller refuses the credentials. */
  async authenticate() {
    const { xml, headers } = await this.soap(
      'AuthenticationService',
      'authenticate',
      `<authenticate1 xmlns="utcs"><password>${xmlEscape(this.password)}</password>` +
        `<username>${xmlEscape(this.username)}</username><application>treeview</application></authenticate1>`,
      { withSession: false },
    );
    if (!/loginWasSuccessful>\s*true/i.test(xml)) {
      throw new Error('IHC controller refused the login (check the username and password)');
    }
    const setCookie = headers.get('set-cookie');
    this.cookie = setCookie ? setCookie.split(';')[0] : null;
  }

  /** Run a call, logging in first, and once more when the session expired. */
  async withSession(call) {
    if (!this.cookie) await this.authenticate();
    try {
      return await call();
    } catch (err) {
      if (!/HTTP (401|403|500)/.test(err.message)) throw err;
      await this.authenticate();
      return call();
    }
  }

  /** Read the current value of a resource. */
  async getValue(resourceId) {
    return this.withSession(async () => {
      const { xml } = await this.soap(
        'ResourceInteractionService',
        'getRuntimeValue',
        `<ns1:getRuntimeValue1 xmlns:ns1="utcs">${Number(resourceId)}</ns1:getRuntimeValue1>`,
      );
      const value = parseRuntimeValue(xml);
      if (value === undefined) {
        throw new Error(`Unreadable value for resource ${resourceId}`);
      }
      return value;
    });
  }

  /**
   * Write a resource. `kind` is the controller's value type: 'boolean' or
   * 'integer'.
   */
  async setValue(resourceId, kind, value) {
    const typed =
      kind === 'boolean'
        ? `<ns2:value>${value ? 'true' : 'false'}</ns2:value>`
        : `<ns2:integer>${Math.round(Number(value))}</ns2:integer>`;
    const xsiType = kind === 'boolean' ? 'WSBooleanValue' : 'WSIntegerValue';
    await this.withSession(() =>
      this.soap(
        'ResourceInteractionService',
        'setResourceValue',
        '<setResourceValue1 xmlns="utcs" xmlns:ns1="utcs.values">' +
          `<ns1:value xmlns:ns2="utcs.values" xsi:type="ns2:${xsiType}">${typed}</ns1:value>` +
          `<ns1:resourceID>${Number(resourceId)}</ns1:resourceID>` +
          '<isValueRuntime>true</isValueRuntime></setResourceValue1>',
      ),
    );
  }
}
