/**
 * Where the contact form sends a message.
 *
 * An app gives the address at the root of its model, in the `site` node:
 *
 *   "site": { "formUrl": "https://example.com/contact" }
 *
 * The form sends one POST request to it, with the visitor's answers as JSON.
 * An answer of 2xx with JSON or with nothing in it is a message sent; anything
 * else, and no answer at all, is a message not sent, and the form says so.
 *
 * With no address:
 *
 *   - under `npm start` the form sends to FORM_URL_DEV_MOCK, an address the CMS
 *     adapter serves on this machine, which answers with what it was sent and
 *     marks the answer as a test (see isTestAnswer). Add
 *     `?fail=true` to that address in `site.formUrl` to see the failure, or
 *     `?delay=800` to see the wait.
 *   - in a build (`npm run build`) the form sends nothing and says the message
 *     was not sent. A visitor's browser is never sent to an address on its own
 *     machine.
 */
export const FORM_URL_DEV_MOCK = 'http://localhost:52931/mock/contact';

/** The address in the model, with no space around it; '' where there is none. */
export const formUrlOf = (model) => {
  const url = model?.site?.formUrl;

  return typeof url === 'string' ? url.trim() : '';
};

/**
 * The address a message is sent to, or null where it is not to be sent:
 * the model's own; with none, the mock while developing, and null in a build.
 */
export const sendAddressOf = (formUrl, isDevelopment) => {
  const url = typeof formUrl === 'string' ? formUrl.trim() : '';

  if (url !== '') {
    return url;
  }

  return isDevelopment === true ? FORM_URL_DEV_MOCK : null;
};

/**
 * What is sent: every answer of the form, by the name of its field
 * (`attrName` in the model). The name field is sent as `name`. A name with
 * more than one answer is sent as a list.
 */
export const formBodyOf = (entries) => {
  const body = {};

  for (const [fieldName, value] of entries) {
    const key = fieldName === 'fullName' ? 'name' : fieldName;

    body[key] = key in body ? [].concat(body[key], value) : value;
  }

  return body;
};

/** True where a request's answer says it failed (ChannelFetchUtil's error payload). */
export const isSendFailure = (answer) => answer?.isChannelFetchError === true;

/**
 * True where an answer says it came from a test address: FORM_URL_DEV_MOCK,
 * and any address that marks its answers the same way, with `"mock": true`.
 * A test address answers the form and passes the message on to no one, so the
 * form says that in place of its thanks.
 */
export const isTestAnswer = (answer) => answer?.mock === true;
