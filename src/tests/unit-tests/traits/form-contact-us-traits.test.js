import { expect } from 'chai';
import { SpyneApp } from 'spyne';
import { FormContactUsTraits } from '/src/app/traits/form/form-contact-us-traits.js';

const controlFor = (field) => FormContactUsTraits.contactUs$ControlFor(field);
const shape = (data) => FormContactUsTraits.contactUs$ShapeData(data);

const optionFor = (option, field) =>
  FormContactUsTraits.contactUs$OptionFor(option, field);

const CONTROLS = [
  'controlInput',
  'controlInputRequired',
  'controlInputDisabled',
  'controlTextarea',
  'controlTextareaRequired',
  'controlTextareaDisabled',
  'controlCheckbox',
  'controlCheckboxChecked',
  'controlCheckboxRequired',
  'controlCheckboxDisabled',
  'controlCheckboxDisabledChecked',
  'controlSwitch',
  'controlSwitchChecked',
  'controlSwitchDisabled',
  'controlSwitchDisabledChecked',
  'controlRadioGroup',
];

const OPTIONS = [
  'option',
  'optionChecked',
  'optionRequired',
  'optionRequiredChecked',
  'optionDisabled',
  'optionDisabledChecked',
];

describe('contactUs$ControlFor', () => {
  it('should give a plain input to a field with none of the keys', () => {
    expect(controlFor({})).to.eq('controlInput');
  });

  it('should make a field required only when attrRequired is true', () => {
    expect(controlFor({ attrRequired: true })).to.eq('controlInputRequired');
    expect(controlFor({ attrRequired: 'true' })).to.eq('controlInputRequired');
    expect(controlFor({ attrRequired: false })).to.eq('controlInput');
    expect(controlFor({ attrRequired: 'false' })).to.eq('controlInput');
    expect(controlFor({ attrRequired: '' })).to.eq('controlInput');
  });

  it('should give several lines a textarea', () => {
    expect(controlFor({ multiline: true })).to.eq('controlTextarea');
    expect(controlFor({ multiline: true, attrRequired: true })).to.eq(
      'controlTextareaRequired',
    );
    expect(controlFor({ multiline: false, attrRequired: true })).to.eq(
      'controlInputRequired',
    );
  });

  it('should disable a field, and not write required on a disabled one', () => {
    expect(controlFor({ attrDisabled: true })).to.eq('controlInputDisabled');
    expect(controlFor({ attrDisabled: true, attrRequired: true })).to.eq(
      'controlInputDisabled',
    );
    expect(controlFor({ attrDisabled: true, multiline: true })).to.eq(
      'controlTextareaDisabled',
    );
  });
});

describe('contactUs$ControlFor, for a choice', () => {
  it('should give a checkbox to a field of that kind', () => {
    expect(controlFor({ kind: 'checkbox' })).to.eq('controlCheckbox');
    expect(controlFor({ kind: 'checkbox', attrChecked: true })).to.eq(
      'controlCheckboxChecked',
    );
    expect(controlFor({ kind: 'checkbox', attrChecked: 'true' })).to.eq(
      'controlCheckboxChecked',
    );
  });

  it('should start a checkbox that must be ticked unticked', () => {
    expect(controlFor({ kind: 'checkbox', attrRequired: true })).to.eq(
      'controlCheckboxRequired',
    );
    expect(
      controlFor({ kind: 'checkbox', attrRequired: true, attrChecked: true }),
    ).to.eq('controlCheckboxRequired');
  });

  it('should give a switch to a field of that kind, and never require one', () => {
    expect(controlFor({ kind: 'switch' })).to.eq('controlSwitch');
    expect(controlFor({ kind: 'switch', attrChecked: true })).to.eq(
      'controlSwitchChecked',
    );
    expect(controlFor({ kind: 'switch', attrRequired: true })).to.eq(
      'controlSwitch',
    );
  });

  it('should disable a choice, on or off, and not require a disabled one', () => {
    expect(controlFor({ kind: 'checkbox', attrDisabled: true })).to.eq(
      'controlCheckboxDisabled',
    );
    expect(
      controlFor({ kind: 'checkbox', attrDisabled: true, attrChecked: true }),
    ).to.eq('controlCheckboxDisabledChecked');
    expect(
      controlFor({ kind: 'checkbox', attrDisabled: true, attrRequired: true }),
    ).to.eq('controlCheckboxDisabled');
    expect(
      controlFor({ kind: 'switch', attrDisabled: true, attrChecked: true }),
    ).to.eq('controlSwitchDisabledChecked');
  });

  it('should give a set of radio buttons one section, whatever its keys', () => {
    expect(controlFor({ kind: 'radio' })).to.eq('controlRadioGroup');
    expect(
      controlFor({ kind: 'radio', attrRequired: true, attrDisabled: true }),
    ).to.eq('controlRadioGroup');
  });

  it('should take a kind it does not know as a text field', () => {
    expect(controlFor({ kind: 'dial' })).to.eq('controlInput');
  });
});

describe('contactUs$OptionFor', () => {
  it('should give a plain radio button, or the one that starts chosen', () => {
    expect(optionFor({}, {})).to.eq('option');
    expect(optionFor({ attrChecked: true }, {})).to.eq('optionChecked');
  });

  it("should carry the field's required and disabled", () => {
    expect(optionFor({}, { attrRequired: true })).to.eq('optionRequired');
    expect(optionFor({ attrChecked: true }, { attrRequired: true })).to.eq(
      'optionRequiredChecked',
    );
    expect(optionFor({}, { attrDisabled: true })).to.eq('optionDisabled');
    expect(
      optionFor(
        { attrChecked: true },
        { attrDisabled: true, attrRequired: true },
      ),
    ).to.eq('optionDisabledChecked');
  });
});

describe('contactUs$ShapeData, for a choice', () => {
  const data = () => ({
    formFields: [
      {
        attrId: 'contact-name',
        label: 'Name',
        attrName: 'fullName',
        attrType: 'text',
      },
      {
        kind: 'checkbox',
        attrId: 'contact-copy',
        label: 'Send me a copy',
        attrName: 'copy',
      },
      {
        kind: 'switch',
        attrId: 'contact-news',
        label: 'News by email',
        attrName: 'news',
        attrValue: 'yes',
        attrChecked: true,
      },
      {
        kind: 'radio',
        attrId: 'contact-reason',
        label: 'What is it about?',
        attrName: 'reason',
        attrRequired: true,
        options: [
          { label: 'A booking', attrValue: 'booking' },
          { label: 'A question', attrValue: 'question', attrChecked: true },
        ],
      },
    ],
  });

  it('should give every field exactly one control', () => {
    shape(data()).formFields.forEach((field) => {
      const given = CONTROLS.filter((control) => field[control] !== undefined);

      expect(given).to.have.lengthOf(1);
    });
  });

  it('should say which element holds a field: a text field, a row or a set', () => {
    const classes = shape(data()).formFields.map(
      (field) => field.attrFieldClass,
    );

    expect(classes).to.deep.eq([
      'contact-us__field',
      'contact-us__choice selection',
      'contact-us__choice selection',
      'contact-us__choice selection-group',
    ]);
  });

  it("should give a checkbox the browser's own value when it has none", () => {
    const [, copy, news] = shape(data()).formFields;

    expect(copy.controlCheckbox).to.deep.eq({
      attrId: 'contact-copy',
      attrName: 'copy',
      attrValue: 'on',
    });
    expect(news.controlSwitchChecked.attrValue).to.eq('yes');
  });

  it('should give every option exactly one radio button', () => {
    const [, , , reason] = shape(data()).formFields;

    reason.controlRadioGroup.options.forEach((option) => {
      const given = OPTIONS.filter((button) => option[button] !== undefined);

      expect(given).to.have.lengthOf(1);
    });
  });

  it('should put on each radio button what it takes from its field', () => {
    const [, , , reason] = shape(data()).formFields;
    const [booking, question] = reason.controlRadioGroup.options;

    expect(reason.controlRadioGroup.attrId).to.eq('contact-reason');
    expect(booking).to.deep.eq({
      label: 'A booking',
      attrValue: 'booking',
      attrOptionId: 'contact-reason-1',
      optionRequired: {
        attrOptionId: 'contact-reason-1',
        attrName: 'reason',
        attrValue: 'booking',
        attrErrorId: 'contact-reason-error',
      },
    });
    expect(question.optionRequiredChecked.attrOptionId).to.eq(
      'contact-reason-2',
    );
  });

  it("should shape each option in place, so that it is the field's own entry", () => {
    const [, , , reason] = shape(data()).formFields;

    // what the CMS has put on an entry of the data is on that entry: one made
    // anew would hold the same words and not be editable
    reason.controlRadioGroup.options.forEach((option, index) => {
      expect(option).to.eq(reason.options[index]);
    });
    expect(reason.options[1].attrChecked).to.eq(true);
  });

  it('should take a set of radio buttons with no options listed', () => {
    const [field] = shape({
      formFields: [{ kind: 'radio', attrId: 'contact-reason' }],
    }).formFields;

    expect(field.controlRadioGroup.options).to.deep.eq([]);
  });

  it('should not change the data it was given, and shape twice alike', () => {
    const given = data();
    const once = shape(given);

    expect(given).to.deep.eq(data());
    expect(shape(once)).to.deep.eq(once);
  });
});

describe('contactUs$ShapeData', () => {
  const data = () => ({
    title: 'Write to us',
    formFields: [
      {
        attrId: 'contact-name',
        label: 'Name',
        attrName: 'fullName',
        attrType: 'text',
        attrPlaceholder: 'Your name',
        attrRequired: true,
      },
      {
        attrId: 'contact-notes',
        label: 'Notes',
        attrName: 'notes',
        attrPlaceholder: 'Anything else',
        multiline: true,
      },
    ],
  });

  it('should give every field exactly one control', () => {
    shape(data()).formFields.forEach((field) => {
      const given = CONTROLS.filter((control) => field[control] !== undefined);

      expect(given).to.have.lengthOf(1);
    });
  });

  it('should give the control the attributes it takes', () => {
    const [name, notes] = shape(data()).formFields;

    expect(name.controlInputRequired).to.deep.eq({
      attrId: 'contact-name',
      attrName: 'fullName',
      attrType: 'text',
      attrPlaceholder: 'Your name',
    });
    expect(notes.controlTextarea.attrId).to.eq('contact-notes');
  });

  it('should leave the authored keys as they are', () => {
    const [name] = shape(data()).formFields;

    expect(name.label).to.eq('Name');
    expect(name.attrRequired).to.eq(true);
  });

  it('should not change the data it was given', () => {
    const given = data();

    shape(given);

    expect(given).to.deep.eq(data());
  });

  it('should give the same result when shaped twice', () => {
    const once = shape(data());
    const twice = shape(once);

    expect(twice).to.deep.eq(once);
  });

  it('should take a form with no fields listed', () => {
    // the button's words are the one key added: the model gave none
    expect(shape({ title: 'Write to us' })).to.deep.eq({
      title: 'Write to us',
      submitLabel: 'Send Message',
    });
  });
});

// A stand-in for the form's view: the element its trait reads and writes, and a
// record of what it sends to a channel.
const formOf = (data = {}) => {
  const el = document.createElement('div');

  el.innerHTML =
    '<div class="contact-us__status" role="status"><h2 class="contact-us__status-title"></h2><p class="contact-us__status-msg"></p></div><form><textarea name="message">What I wrote</textarea><p class="contact-us__send-failure" role="alert"></p></form>';

  const el$ = (selector) => ({ el: el.querySelector(selector) });

  el$.addClass = (name) => el.classList.add(name);
  el$.toggleClass = (name, on) => el.classList.toggle(name, on);

  const view = {
    props: {
      el,
      el$,
      data,
      successMessage: 'Your message has been sent.',
      submittedData: { name: 'Ada' },
    },
    sent: [],
    sendInfoToChannel(...args) {
      this.sent.push(args);
    },
  };

  [
    'contactUs$OnAnswer',
    'contactUs$OnFailure',
    'contactUs$OnSuccess',
    'contactUs$ShowSendFailure',
    'contactUs$SendFormViaApi',
    'contactUs$OnAppData',
  ].forEach((method) => {
    view[method] = FormContactUsTraits[method].bind(view);
  });

  return view;
};

const failureOf = (view) =>
  view.props.el.querySelector('.contact-us__send-failure');

const isSubmitted = (view) =>
  view.props.el.classList.contains('contact-us--submitted');

const isShownAsTest = (view) =>
  view.props.el.classList.contains('contact-us--test');

const titleOf = (view) =>
  view.props.el.querySelector('.contact-us__status-title').innerText;

const messageOf = (view) =>
  view.props.el.querySelector('.contact-us__status-msg').innerText;

// What the form says in place of its thanks for an answer from a test address.
const TEST_TITLE = 'This was a test. Your message was not sent.';

// What window.fetch answers with, for one test; put back after it.
const withFetch = async (answer, run) => {
  const fetchWas = window.fetch;

  window.fetch = answer;

  try {
    await run();
  } finally {
    window.fetch = fetchWas;
  }
};

const until = async (isTrue) => {
  for (let tries = 0; tries < 100 && isTrue() === false; tries += 1) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

const sendAndWait = async (view, fetchAnswer) => {
  await withFetch(fetchAnswer, async () => {
    view.contactUs$SendFormViaApi({ name: 'Ada' }, 'https://example.com/c');
    await until(() => isSubmitted(view) || failureOf(view).innerText !== '');
  });
};

describe('contactUs$ShapeData, the button', () => {
  it("should keep the model's submitLabel", () => {
    expect(shape({ submitLabel: 'Book a table' }).submitLabel).to.eq(
      'Book a table',
    );
  });

  it('should say "Send Message" where the model gives none', () => {
    expect(shape({}).submitLabel).to.eq('Send Message');
    expect(shape({ submitLabel: '' }).submitLabel).to.eq('Send Message');
  });
});

describe('contactUs$OnAppData', () => {
  it("should keep the address the app's model gives", () => {
    const view = formOf();

    view.contactUs$OnAppData({
      payload: { initData: { formUrl: 'https://example.com/c' } },
    });

    expect(view.props.formUrl).to.eq('https://example.com/c');
  });
});

describe('contactUs$OnAnswer', () => {
  it('should show the success state for an answer that is not a failure', () => {
    const view = formOf();

    view.contactUs$OnAnswer({ ok: true });

    expect(isSubmitted(view)).to.eq(true);
    expect(failureOf(view).innerText).to.eq('');
    expect(view.sent).to.have.length(1);
  });

  it('should show the success state for an answer with nothing in it', () => {
    const view = formOf();

    view.contactUs$OnAnswer(null);

    expect(isSubmitted(view)).to.eq(true);
  });

  it('should thank the sender by name for an answer that is not a test', () => {
    const view = formOf();

    view.contactUs$OnAnswer({ ok: true });

    expect(titleOf(view)).to.eq('Thanks, Ada.');
    expect(messageOf(view)).to.eq('Your message has been sent.');
    expect(isShownAsTest(view)).to.eq(false);
    expect(view.sent[0][1]).to.deep.eq({
      message: 'Your message has been sent.',
    });
  });

  it('should not thank the sender for an answer from a test address', () => {
    const view = formOf();

    view.contactUs$OnAnswer({ ok: true, mock: true });

    // the form is swapped for its two lines, which say what happened
    expect(isSubmitted(view)).to.eq(true);
    expect(isShownAsTest(view)).to.eq(true);
    expect(titleOf(view)).to.eq(TEST_TITLE);
    expect(messageOf(view)).to.include('test address');
    expect(messageOf(view)).to.include('"Your message has been sent."');
    expect(`${titleOf(view)} ${messageOf(view)}`).to.not.include('Thanks');
    // and so does the snackbar
    expect(view.sent[0][1]).to.deep.eq({ message: TEST_TITLE });
  });

  it('should say only that it was a test where the form has no words of its own', () => {
    const view = formOf();

    view.props.successMessage = undefined;
    view.contactUs$OnAnswer({ ok: true, mock: true });

    expect(titleOf(view)).to.eq(TEST_TITLE);
    expect(messageOf(view)).to.eq(
      'The form is using a test address, which passes messages on to no one.',
    );
  });

  it('should take the test class away for a later answer that is not a test', () => {
    const view = formOf();

    view.contactUs$OnAnswer({ ok: true, mock: true });
    view.contactUs$OnAnswer({ ok: true });

    expect(isShownAsTest(view)).to.eq(false);
    expect(titleOf(view)).to.eq('Thanks, Ada.');
  });

  it('should never show the success state for a failure', () => {
    const view = formOf();

    view.contactUs$OnAnswer({ isChannelFetchError: true, status: 500 });

    expect(isSubmitted(view)).to.eq(false);
    expect(view.sent).to.have.length(0);
    expect(
      view.props.el.querySelector('.contact-us__status-title').innerText,
    ).to.eq('');
  });

  it('should say the message was not sent, in a line that is read out', () => {
    const view = formOf();

    view.contactUs$OnAnswer({ isChannelFetchError: true });

    expect(failureOf(view).innerText).to.include('was not sent');
    expect(failureOf(view).getAttribute('role')).to.eq('alert');
    expect(view.props.el.classList.contains('contact-us--not-sent')).to.eq(
      true,
    );
  });

  it("should keep the visitor's words in the form", () => {
    const view = formOf();

    view.contactUs$OnAnswer({ isChannelFetchError: true });

    expect(view.props.el.querySelector('textarea').value).to.eq('What I wrote');
    expect(view.props.el.querySelector('form')).to.not.eq(null);
  });

  it("should say the model's own failureMessage where it gives one", () => {
    const view = formOf({ failureMessage: 'Please call us instead.' });

    view.contactUs$OnAnswer({ isChannelFetchError: true });

    expect(failureOf(view).innerText).to.eq('Please call us instead.');
  });

  it('should take the failure line away again', () => {
    const view = formOf();

    view.contactUs$OnFailure();
    view.contactUs$ShowSendFailure('');

    expect(failureOf(view).innerText).to.eq('');
    expect(view.props.el.classList.contains('contact-us--not-sent')).to.eq(
      false,
    );
  });
});

describe('contactUs$SendFormViaApi, with the request answered', () => {
  // An answer is read through the app's sanitizer, which the app sets up as it
  // starts.
  before(() => {
    SpyneApp.init({ debug: false });
  });

  it('should show the failure for a connection that is refused', async () => {
    const view = formOf();

    await sendAndWait(view, () =>
      Promise.reject(new TypeError('Failed to fetch')),
    );

    expect(isSubmitted(view)).to.eq(false);
    expect(failureOf(view).innerText).to.include('was not sent');
  });

  it('should show the failure for an answer that is not 2xx', async () => {
    const view = formOf();

    await sendAndWait(view, () =>
      Promise.resolve(
        new Response('{"error":"no"}', {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    expect(isSubmitted(view)).to.eq(false);
    expect(failureOf(view).innerText).to.include('was not sent');
  });

  it('should show the failure for an answer that cannot be read', async () => {
    const view = formOf();

    await sendAndWait(view, () =>
      Promise.resolve(
        new Response('<html>not json</html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      ),
    );

    expect(isSubmitted(view)).to.eq(false);
    expect(failureOf(view).innerText).to.include('was not sent');
  });

  it('should show the success state for a 2xx answer with JSON', async () => {
    const view = formOf();
    let asked;

    await sendAndWait(view, (url, options) => {
      asked = { url, options };

      return Promise.resolve(
        new Response('{"ok":true}', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
    });

    expect(failureOf(view).innerText).to.eq('');
    expect(isSubmitted(view)).to.eq(true);
    expect(asked.url).to.eq('https://example.com/c');
    expect(asked.options.method).to.eq('POST');
    // asked for as JSON: a form service may answer anything else with a page
    expect(new Headers(asked.options.headers).get('Accept')).to.eq(
      'application/json',
    );
    expect(isShownAsTest(view)).to.eq(false);
  });

  it('should say it was a test for a 2xx answer that is marked as one', async () => {
    const view = formOf();

    // what the CMS adapter's address, and the public test address, answer with
    await sendAndWait(view, () =>
      Promise.resolve(
        new Response('{"ok":true,"mock":true,"fields":["name"]}', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    expect(failureOf(view).innerText).to.eq('');
    expect(isSubmitted(view)).to.eq(true);
    expect(isShownAsTest(view)).to.eq(true);
    expect(titleOf(view)).to.eq(TEST_TITLE);
  });

  it('should show the failure for a test address that answers as failed', async () => {
    const view = formOf();

    // the test address with ?fail=true
    await sendAndWait(view, () =>
      Promise.resolve(
        new Response(
          '{"ok":false,"mock":true,"error":"Simulated mock failure"}',
          {
            status: 500,
            headers: { 'content-type': 'application/json' },
          },
        ),
      ),
    );

    expect(isSubmitted(view)).to.eq(false);
    expect(isShownAsTest(view)).to.eq(false);
    expect(failureOf(view).innerText).to.include('was not sent');
  });
});
