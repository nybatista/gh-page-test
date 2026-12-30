import { expect } from 'chai';
import { DomElementTemplate, SpyneApp, SpyneAppProperties } from 'spyne';
import HeroTmpl from '/src/app/components/page-items/templates/hero.tmpl.html';
import { PageItemCoreTraits } from '/src/app/traits/page/page-item-core-traits.js';

// A page's hero: its template and the data it is given, after the page-item core
// has said whether there is a picture. A hero with no picture draws no <img>.

// A template is drawn through the app's sanitizer, which the app sets up as it
// starts.
before(() => {
  SpyneApp.init({ debug: false });
});

const render = (hero) => {
  const el = document.createElement('div');
  const shaped = PageItemCoreTraits.pageItemCore$GiveHeroPicture(hero);

  el.appendChild(new DomElementTemplate(HeroTmpl, shaped).renderDocFrag());

  return el;
};

describe('hero', () => {
  const words = { headline: 'Repair Classes', subheadline: 'In small groups.' };

  it('should draw the picture a hero names', () => {
    const el = render({
      ...words,
      attrImageSrc: 'imgs/classes.jpg',
      attrImageAlt: 'A wheel on a stand',
    });
    const img = el.querySelector('.hero__image img');

    expect(img.getAttribute('src')).to.equal('imgs/classes.jpg');
    expect(img.getAttribute('alt')).to.equal('A wheel on a stand');
    expect(el.querySelector('.hero__headline').textContent).to.equal(
      'Repair Classes',
    );
  });

  it('should draw no picture element for a hero with no picture', () => {
    [
      { ...words },
      { ...words, attrImageSrc: '' },
      { ...words, attrImageSrc: '  ' },
    ].forEach((hero) => {
      const el = render(hero);

      expect(el.querySelector('img')).to.equal(null);
      expect(el.querySelector('.hero__image')).to.equal(null);
      expect(el.querySelector('.hero__layout').children.length).to.equal(1);
      expect(el.querySelector('.hero__headline').textContent).to.equal(
        'Repair Classes',
      );
    });
  });

  it('should draw a picture with no description as one with an empty alt', () => {
    const el = render({ ...words, attrImageSrc: 'imgs/classes.jpg' });

    expect(el.querySelector('.hero__image img').getAttribute('alt')).to.equal(
      '',
    );
  });

  // Under `npm start` the CMS hands the app its data behind a proxy, and a copy
  // must be made anew behind one (safeClone does it, a spread does not): the
  // hero's words are edited on the page through it.
  it('should keep a hero with a picture linked to the CMS', () => {
    const name = 'HERO_TEST_PROXY';
    const marks = {
      __proxy__proxyName: name,
      __proxy__isProxy: true,
      __proxy__props: {},
    };
    const linked = (data) =>
      new Proxy(data, { get: (target, key) => marks[key] ?? target[key] });

    SpyneAppProperties.registerProxyReviver(name, linked);

    const shaped = PageItemCoreTraits.pageItemCore$GiveHeroPicture(
      linked({ ...words, attrImageSrc: 'imgs/classes.jpg' }),
    );

    expect(shaped.__proxy__proxyName).to.equal(name);
    expect(shaped.headline).to.equal('Repair Classes');
    expect(shaped.picture.attrImageSrc).to.equal('imgs/classes.jpg');
  });

  it('should hand back what is not a hero as it came', () => {
    expect(PageItemCoreTraits.pageItemCore$GiveHeroPicture(null)).to.equal(
      null,
    );
    expect(PageItemCoreTraits.pageItemCore$GiveHeroPicture(undefined)).to.equal(
      undefined,
    );
  });
});
