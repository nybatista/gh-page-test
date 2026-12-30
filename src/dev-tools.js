// dev-tools.js
import { SpyneApp } from 'spyne';
import { SpynePluginConsole } from 'spyne-plugin-console';
import { SpyneCmsPlugin } from '@spynejs/cms';
// Rich text editing in the CMS panel. It is off until TinyMCE is installed:
// `npm run install:rich-text-editor`, then start the app again. Until then
// webpack.config.js makes this line load nothing.
import '@spynejs/cms/rich-text.js';
import { CmsReadyNullView } from 'components/ui-elements/null-views/cms-ready-null-view.js';

// On first load the site is what shows. The CMS panel and the Channels Console are
// each closed to a bar at a bottom corner, and a bar's own buttons open it:
// `minimize` is what closes one (the CMS's `openOnLoad: false` does not). To have
// the CMS open beside the site from the start, as a split window, write
// `maximize: true` in place of `minimize: true` here.
const cmsPluginConfig = {
  position: ['bottom', 'right'],
  darkMode: true,
  maximize: false,
  minimize: true,
};

export const devToolsReady = new Promise((resolve) => {
  const spyneCmsPlugin = new SpyneCmsPlugin(cmsPluginConfig);
  const cmsIsOn = SpyneApp.registerPlugin(spyneCmsPlugin);

  SpyneApp.registerPlugin(
    new SpynePluginConsole({
      position: ['bottom', 'left'],
      minimize: true,
    }),
  );

  // The CMS was turned off by the plugins' toggle keys (ctrl+alt+p by default):
  // nothing will answer, so do not wait for it.
  if (cmsIsOn === false) {
    resolve();
    return;
  }

  /**
   * Resolve once the CMS has settled: its registry lookup
   * (CHANNEL_FETCH_REGISTRY_INFO) has answered. Data channels registered
   * before that answer race it — whichever localhost server replies first
   * decides whether the fetched data is proxified, and a lost race renders
   * the page with no editable items until a refresh re-rolls it.
   * The timeout keeps the app booting when the adapter is not running.
   */
  const fallback = setTimeout(resolve, 5000);
  const onReady = () => {
    clearTimeout(fallback);
    resolve();
  };
  new CmsReadyNullView({ onReady }).appendToNull();
});
