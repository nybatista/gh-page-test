import { expect } from 'chai';
import {
  FORM_URL_DEV_MOCK,
  formBodyOf,
  formUrlOf,
  isSendFailure,
  isTestAnswer,
  sendAddressOf,
} from '/src/app/traits/utils/form-url.js';

describe('formUrlOf', () => {
  it("should give the address in the model's site node", () => {
    expect(
      formUrlOf({ site: { formUrl: ' https://example.com/contact ' } }),
    ).to.eq('https://example.com/contact');
  });

  it('should give an empty string where the model has no address', () => {
    expect(formUrlOf({ site: { formUrl: '' } })).to.eq('');
    expect(formUrlOf({ site: {} })).to.eq('');
    expect(formUrlOf({})).to.eq('');
    expect(formUrlOf(undefined)).to.eq('');
    expect(formUrlOf({ site: { formUrl: 12 } })).to.eq('');
  });
});

describe('sendAddressOf', () => {
  it("should give the model's address, developing or not", () => {
    expect(sendAddressOf('https://example.com/c', true)).to.eq(
      'https://example.com/c',
    );
    expect(sendAddressOf('https://example.com/c', false)).to.eq(
      'https://example.com/c',
    );
  });

  it('should give the mock while developing, where the model has no address', () => {
    expect(sendAddressOf('', true)).to.eq(FORM_URL_DEV_MOCK);
    expect(sendAddressOf(undefined, true)).to.eq(FORM_URL_DEV_MOCK);
    expect(sendAddressOf('   ', true)).to.eq(FORM_URL_DEV_MOCK);
  });

  it('should give no address in a build, where the model has none', () => {
    expect(sendAddressOf('', false)).to.eq(null);
    expect(sendAddressOf(undefined, false)).to.eq(null);
    expect(sendAddressOf(undefined, undefined)).to.eq(null);
  });

  it("should never give an address on the visitor's own machine in a build", () => {
    expect(String(sendAddressOf('', false))).to.not.include('localhost');
  });
});

describe('formBodyOf', () => {
  it('should send the name, the email address and the message by those names', () => {
    expect(
      formBodyOf([
        ['fullName', 'Ada'],
        ['email', 'ada@example.com'],
        ['message', 'Hello'],
      ]),
    ).to.deep.eq({ name: 'Ada', email: 'ada@example.com', message: 'Hello' });
  });

  it('should send every other field by the name the model gives it', () => {
    const body = formBodyOf([
      ['fullName', 'Ada'],
      ['heard', 'friend'],
      ['party', '4'],
      ['terms', 'yes'],
    ]);

    expect(body).to.deep.eq({
      name: 'Ada',
      heard: 'friend',
      party: '4',
      terms: 'yes',
    });
  });

  it('should send a name with several answers as a list', () => {
    expect(
      formBodyOf([
        ['days', 'mon'],
        ['days', 'tue'],
        ['days', 'wed'],
      ]),
    ).to.deep.eq({ days: ['mon', 'tue', 'wed'] });
  });

  it('should read a FormData as it is', () => {
    const form = document.createElement('form');

    form.innerHTML =
      '<input name="fullName" value="Ada" /><input name="visit" value="2026-01-02" /><input type="checkbox" name="copy" value="yes" /><textarea name="message">Hi</textarea>';

    // a checkbox that is not checked has no answer
    expect(formBodyOf(new FormData(form))).to.deep.eq({
      name: 'Ada',
      visit: '2026-01-02',
      message: 'Hi',
    });
  });
});

describe('isSendFailure', () => {
  it("should be true for ChannelFetchUtil's error payload only", () => {
    expect(isSendFailure({ isChannelFetchError: true })).to.eq(true);
    expect(isSendFailure({ ok: true })).to.eq(false);
    expect(isSendFailure(null)).to.eq(false);
    expect(isSendFailure(undefined)).to.eq(false);
  });
});

describe('isTestAnswer', () => {
  it('should be true for an answer marked `mock: true` only', () => {
    expect(isTestAnswer({ ok: true, mock: true })).to.eq(true);
    expect(isTestAnswer({ ok: true })).to.eq(false);
    expect(isTestAnswer({ ok: true, mock: 'true' })).to.eq(false);
    expect(isTestAnswer({ ok: true, mock: false })).to.eq(false);
    expect(isTestAnswer(null)).to.eq(false);
    expect(isTestAnswer(undefined)).to.eq(false);
    expect(isTestAnswer('')).to.eq(false);
  });
});
