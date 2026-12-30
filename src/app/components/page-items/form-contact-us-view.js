import { ViewStream } from 'spyne';
import { FormContactUsTraits } from 'traits/form/form-contact-us-traits.js';

export class FormContactUsView extends ViewStream {
  constructor(props = {}) {
    props.traits = [FormContactUsTraits];
    // CHANNEL_APP carries the address the model gives for the form
    props.channels = ['CHANNEL_UI', 'CHANNEL_APP'];
    // each field's entry decides which control it gets (required, disabled,
    // several lines); worked out here, before the template renders
    props.data = FormContactUsTraits.contactUs$ShapeData(props.data);
    // The form sends one POST request, as JSON, to the address in the model's
    // `site.formUrl`. With none it sends to the CMS adapter's mock under
    // `npm start`, and in a build it sends nothing and says the message was
    // not sent (traits/utils/form-url.js).
    props.mode = 'api';

    // Shown beneath the greeting once a submission succeeds.
    props.successMessage =
      props.successMessage ||
      'Your message has been sent. We will get back to you shortly.';

    super(props);
  }

  addActionListeners() {
    return [
      ['CHANNEL_UI_SUBMIT_EVENT', 'contactUs$SendFormData'],
      ['CHANNEL_UI_INPUT_EVENT', 'contactUs$OnFieldInput'],
      [
        'CHANNEL_APP_INIT_EVENT|CHANNEL_APP_PAGE_DATA_EVENT',
        'contactUs$OnAppData',
      ],
    ];
  }

  broadcastEvents() {
    return [
      ['form', 'submit'],
      ['input, textarea, select', 'input'],
    ];
  }

  onRendered() {
    this.contactUs$AddOptions();
    this.contactUs$AddDateFields();
    this.contactUs$FillSliders();
  }
}
