# Application Shell — Material

A SpyneJS application with pages, navigation and page sections, drawn in
[Material Design 3](https://m3.material.io). This project is a copy of the
[application-shell-material](https://github.com/spynejs/application-shell-material)
template, and it is yours to change.

Material Design is an open-source design system created by Google. This template is
an independent implementation of it, and is not affiliated with or endorsed by
Google. See [NOTICE.md](NOTICE.md).

## Start

Node.js 22.15 or newer.

```bash
npm install          # not needed if the create command already installed
npm start            # the site, with hot reload; opens a browser window
npm start -- --no-open   # the same, without opening a window
npm start -- --no-open --port 4101   # on a port you choose
```

`npm start` prints several addresses. The site is the one after `Loopback:`,
`http://localhost:8080/` unless that port is taken. The other addresses printed,
on port 8223 (or the next free one) and on port 52931, belong to the CMS,
described below.

Under `npm start` two development panels load with the site, each closed to a bar
at a bottom corner: the CMS on the right and the Channels Console on the left. A
bar's own buttons open it. ctrl+alt+p turns both off for the browser tab, and the
same keys turn them on again. Neither is in a build.

## What is sample content

Everything the pages say is sample content: the name "Site Branding", the pages
Home, About Us, Page View, Buttons and Forms, the photographs, and the contact
form's address. Replace it in the files named in the next section.

## Where things live

Paths are from the project's root.

| Thing | Where | How to change it |
| --- | --- | --- |
| Page text | `src/static/data/app.model.json` | Each page is a node in `content`. Its words are in `title`, `hero` and each entry of `pageItems[].props.data`. Words on every page are in `text`, `footer`, `search` and `fab`. If the file is all on one line, an editor's "format document" makes it readable. |
| A page's two headlines | the page's node, `hero.headline` and `title` | `hero.headline` is what the page shows. `title` is the page's name in the files `npm run build:static` writes, the browser tab's title among them. The breadcrumb shows the route's key. Change both. |
| A page's description | the page's node, `description` | `npm run build:static` writes it into the page's own HTML file. A page without one gets its `desc`, if it has one, and otherwise the site's description from `src/index.tmpl.html`. |
| Site title and description | `src/index.tmpl.html` | Edit `<title>` and the description `<meta>`. |
| Routes | `src/index.js`, `config.channels.ROUTE.routes` | A page needs both a route here and a node in the model with the same `pageId`. A page under another page goes in that page's nested `routePath`, by `topicId`. `npm run test:model` fails when one is missing and names it. |
| A section's HTML template | `src/app/components/page-items/templates/<name>.tmpl.html` | A page item names its file in `props.template`, with `"isPrototype": false` beside `props`. |
| Other HTML templates | `src/app/components/{pages,nav,ui-elements,material}/templates/` | The header, footer and drawer are in `ui-elements/templates/`. The HTML document is `src/index.tmpl.html`. |
| Colors | `src/scss/_theme.scss` | Set `$primary` to one color; it sets the primary roles in the light and the dark scheme. `$light` and `$dark` take any Material role by name. See "Colors" below. |
| Other SCSS tokens | `src/scss/00-spynejs-design-system/tokens/` | `_material.scss` reads Material's values from `@material/web` at build time; do not edit it. Spacing, radius, type, elevation and motion each have a file there. |
| A section's styles | `src/scss/03-components/` | Page items are in `pages/page-items/`, Material components in `material/`. Styles read colors as `var(--md-sys-color-<role>)`. The entry is `src/scss/app.scss`. Write a rule for an `h1` to `h6` or a `p` inside a section under `main#app` (`main#app .my-section h3 { ... }`): the template sets their type as `main#app h3` in `material/_type.scss`, and a rule with a class alone loses to it. |
| Channels | `src/app/channels/`, registered in `src/index.js` | Add a file and a `SpyneApp.registerChannel(...)` line. |
| Views | `src/app/components/<area>/<name>-view.js` | A view holds its constructor, `broadcastEvents`, `addActionListeners` and `onRendered`. Behavior goes in a trait. |
| Traits | `src/app/traits/<area>/` | A trait's methods carry its prefix, such as `contactUs$`. A view takes a trait in `props.traits`. |
| Images | `src/static/imgs/` | The model names one as `imgs/<file>`. `npm run test:model` fails for a path with no file. The picture shown with a shared link is `site.image`. |
| The contact form | the form's page item in the model, and `site.formUrl` | See "The contact form" below. |
| Agent instructions | `AGENTS.md`, `CLAUDE.md`, `MATERIAL.md` | See "Working with a coding agent" below. |
| Checks | `npm test`, `npm run lint` | See "Checks" below. |
| Build | `npm run build`, `npm run build:static` | Output in `dist/`. `build:static` needs the site's address in `site.url` in the model. |
| Deploy | [HOSTING.md](HOSTING.md) | The serving rule a host must follow, and configuration for several hosts. |

## How a page is drawn

The address `/about` matches the route `about` in `src/index.js`. The app finds
the node in `content` of `app.model.json` whose `pageId` is `about` and draws it
with `src/app/components/pages/page-view.js` and `templates/page.tmpl.html`. Each
entry of the node's `pageItems` becomes one section: `props.template` names a file
in `src/app/components/page-items/templates/`, `props.data` is what that template
reads, and `viewClass` names the view, through the list in
`pageItemCore$GetViewClass` in `src/app/traits/page/page-item-core-traits.js`.
`"ViewStream"` is a plain section with no behavior of its own.

A page's `hero` is drawn above its sections and holds the page's `<h1>`, from
`hero.headline`. Its picture is `hero.attrImageSrc`. For a page with no picture,
leave `attrImageSrc` out: the hero is then its words alone.

Three names do not lead where they seem to. A page's `"template":
"section-template.html"` names no file and changes nothing. `"viewClass":
"ContactUsView"` is the class `FormContactUsView`. `pages/templates/page-home.tmpl.html`
is not what draws the home page: nothing draws from it.

## Colors

`src/scss/_theme.scss` is the one file to change a color in.

```scss
$primary: #1f5fa8;
```

That one line sets the ten roles Material makes from the primary color, for the
light scheme and for the dark one. Each role takes the lightness Material gives
it, so the primary on a light page is the color at tone 40, close to the color
written when it is a dark one, and on a dark page it is the same hue at tone 80.
The other roles (secondary, tertiary, the surfaces) stay the scheme the app
starts with. To set any of them, name it in `$light` or `$dark` in the same file.

To have a role drawn in exactly the color written, name the role, for each scheme
it is wanted in:

```scss
$light: ('primary': #1f5fa8);
$dark: ('primary': #a4c9ff);
```

The scheme the app starts with is Material's baseline. In an app made by the
SpyneJS generator it is the scheme the generator wrote, every role in light and
dark, in `src/scss/03-components/generated/_theme-material.scss`. That file is
not edited: `src/scss/app.scss` loads `_theme.scss` after it, so what
`_theme.scss` sets is what is drawn.

Two files look like the place and are not: `tokens/_colors.scss` and
`02-variables/_palette.scss`. No style drawn on this template reads them.

## The contact form

The form sends one POST request with the visitor's answers as JSON. Every field in
the form's `formFields` is sent by its `attrName`; the name field, `fullName`, is
sent as `name`.

The address is `site.formUrl` in `src/static/data/app.model.json`. It is empty in
this project.

- With an address: the form sends to it. The address must answer 2xx with JSON or
  with nothing. Any other answer, and no answer, is shown as a message that was
  not sent, and the visitor's answers stay in the form.
- With no address, under `npm start`: the form sends to
  `http://localhost:52931/mock/contact`, which the CMS serves on your machine
  and which answers with what it was sent. It is a test address, so the form
  says the message was a test and was not sent.
- With no address, in a build: the form sends nothing and says the message was
  not sent.

A test address marks its answer with `"mock": true`. The form shows such an
answer as a test, whatever the address: in place of its thanks it says that the
message was not sent.

The request's body is `application/json`, and the request comes from the
site's own address. A service at another address must therefore answer the
browser's `OPTIONS` request first and allow, in its answers, the site's origin
(`Access-Control-Allow-Origin`), the method `POST` and the header `content-type`.
Without that the browser sends no message and the form says it was not sent.

The smallest page item that puts the form on a page, added to the page's
`pageItems`:

```json
{
  "isPrototype": false,
  "viewClass": "ContactUsView",
  "props": {
    "class": "contact-us",
    "template": "contact-us.tmpl.html",
    "data": {
      "title": "Write to us",
      "formFields": [
        { "attrId": "write-email", "label": "Email", "attrName": "email", "attrType": "email", "attrRequired": true }
      ]
    }
  }
}
```

The message field and the button are the template's own. `MATERIAL.md` lists
the other keys of a field.

Set `site.formUrl` before you deploy. The button's words are the form's
`submitLabel`; the words after a message is sent are the page item's
`props.successMessage`.

## The CMS

Under `npm start`, text on the page can be edited in the CMS panel. Open the panel
from its bar at the bottom right, click a text on the page, and edit it in the
field the panel then shows. Saving writes `src/static/data/app.model.json`.

Every text is edited as plain text. To edit texts as rich text, run
`npm run install:rich-text-editor` and start the app again: each text in the
panel then has an "Edit as rich text" button. The command installs TinyMCE as a
development dependency. TinyMCE is made by Tiny Technologies, Inc. and has a
license of its own.

`@spynejs/cms` is a development dependency under its own license,
GPL-3.0-or-later. `src/dev-tools.js` loads it, and only
under `npm start`: it is not in a build. To run without it, remove its lines from
`src/dev-tools.js`.

## Working with a coding agent

- `AGENTS.md` holds this project's rules. Codex and VS Code read it at the root.
- `CLAUDE.md` loads `AGENTS.md` and the SpyneJS Grammar's
  `node_modules/@spynejs/grammar/AGENTS.md` for Claude Code.
- `MATERIAL.md` is the reference for everything this app draws. `AGENTS.md` tells
  an agent to read it before adding or changing anything drawn.
- The Grammar (`@spynejs/grammar`) is installed by `npm install`. It says how
  SpyneJS code is written, and `npm test` checks the code against it.

## Checks

| Command | What it checks |
| --- | --- |
| `npm test` | Runs the four below in this order and stops at the first that fails. |
| `npm run test:model` | `app.model.json` is valid JSON; every page has a route and every route a page; every page item's template exists and reads keys its data has; every image path has a file. |
| `npm run test:grammar` | The installed Grammar and this project's agent files agree. |
| `npm run test:conformance` | The code follows the Grammar's rules (`spynejs-grammar check`). |
| `web-test-runner` | The unit tests in `src/tests/unit-tests/`, in the installed Chrome. |
| `npm run lint` | ESLint. It prints nothing when it finds nothing. |

None of these looks at what is drawn. After a change to content, a template or
styles, open the page and look: a missing picture or a style that did not apply
passes every check. A test of your own is a file named `<name>.test.js` in
`src/tests/unit-tests/`; `npm test` runs every such file, and
`page-items/hero.test.js` is a short one to copy.

## Build and deploy

| Command | What it writes |
| --- | --- |
| `npm run build` | The production build in `dist/`: debug off, no CMS, no console. |
| `npm run build:static` | The build to deploy: the production build, and one HTML file for each page. |
| `npm run preview:static` | Nothing: it serves `dist/` on this machine the way a host must, at `http://127.0.0.1:4173`, to look at the static build before deploying. |
| `npm run build:static:full` | Optional: draws in a browser the pages the static build reports as incomplete. |

Before deploying, set `site.url` and `site.formUrl` in the model, and replace
`site.image`. [HOSTING.md](HOSTING.md) has the serving rule and the hosts.

## Images and license

The photographs in `src/static/imgs/` are placeholders from
[Pexels](https://www.pexels.com), provided under the
[Pexels License](https://www.pexels.com/license/). They are not covered by this
project's MIT license. If you keep them, you are responsible for following the
Pexels terms; if you replace them, remove the `photoCredit` entry from
`src/static/data/app.model.json` to drop the footer credit.

Source code: MIT, see [LICENSE](LICENSE). The photographs are excluded, and the
Material Design values and the typeface come under licenses of their own; see
[NOTICE.md](NOTICE.md).

## About the template

Colors, the type scale, corners, elevation and motion are read at build time from
[`@material/web`](https://github.com/material-components/material-web) 2.5.0,
published by Google. Each component is plain markup and styles in this
repository, and each has a page at
[material.spynejs.com](https://material.spynejs.com). Other SpyneJS templates:
[application-shell](https://github.com/spynejs/application-shell) and
[application-starter](https://github.com/spynejs/application-starter).
