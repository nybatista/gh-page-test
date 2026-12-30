# AGENTS.md — application-shell

This is a SpyneJS application. **Before writing or modifying any SpyneJS code in this repo, read `node_modules/@spynejs/grammar/AGENTS.md`** — it is the working contract for the SpyneJS Grammar installed with this project (`@spynejs/grammar`, stackVersion v50-r14): the fetch discipline, the ambient rules, and the task-recognition table that routes a task to the cards and records that govern it. The Grammar itself lives under `node_modules/@spynejs/grammar/grammar/` — `trees.md` routes a task, `cards/` are the operations, `records/` are the constructions, `01-mental-model.md` is what kind of thing everything is; `manifest.json` at the package root is the machine-readable index.

If `node_modules/@spynejs/grammar` is missing, run `npm install` first — the Grammar is a declared devDependency, and SpyneJS code should not be authored without it.

## This repo specifically

- All page content lives in `src/static/data/app.model.json`; the route tree lives in `config.channels.ROUTE` in `src/index.js`. Adding a page is a data edit (see the Grammar's `author-app-model-node` card), not a new view class.
- `npm start` — dev server; `npm test` — the checks: the content file against the routes, the templates and the images (`scripts/check-model.mjs`, by itself `npm run test:model`), the Grammar's wiring (`scripts/check-grammar.mjs`), its conformance check (`spynejs-grammar check`) and the web-test-runner suite; `npm run lint` — ESLint; `npm run build` — production build; `npm run build:static` — the build to deploy (see Deploying).
- `debug` in `src/index.js` follows the build: on under `npm start`, off in `npm run build`, and the CMS and the console load the same way. The framework's warnings are written only while debug is on, so read them under `npm start`, not in a build.
- Under `npm start` the CMS panel and the Channels Console are in the page, each closed to a bar at a bottom corner; a bar's own buttons open it, and ctrl+alt+p turns both off for the browser tab. `src/dev-tools.js` sets how they open.
- Rich text editing in the CMS panel is off until TinyMCE is installed: `npm run install:rich-text-editor`, then start the dev server again. `webpack.config.js` checks for TinyMCE, and without it the line in `src/dev-tools.js` that loads the editor loads nothing. Run the command only when the developer asks for rich text: it adds a development dependency that has a license of its own.
- `README.md` has a table, "Where things live", with the path of each kind of thing in this app: page text, routes, HTML templates, style tokens, channels, traits, images, checks, build and deploy.

## When the developer asks how to get started

The create command ends by telling the developer to open this folder in their coding agent and ask "How do I get started with this site?". They may know nothing of SpyneJS. Answer that question, and any like it ("what is this?", "what do I do next?"), from this project's files, and keep the first answer short: under 200 words. The answer writes no code, so the Grammar's routing starts only once they choose a change.

1. First read `README.md` (its table "Where things live"), `src/static/data/app.model.json` and the routes in `src/index.js`, and run `npm test`. It needs Chrome on the machine; if it cannot run, say so and go on.
2. Tell them three things:
   - What the site is: the name its header shows (`text.header` in the model), its top-level pages by their route keys in `src/index.js` (the navigation shows those keys), and whether its words and pictures are the template's sample content or were written by the generator. `README.md` says which: its opening paragraph names the generator if it wrote the pages, and otherwise its section "What is sample content" lists what to replace.
   - How to see it: `npm start` opens it in a browser. `README.md`, "The CMS", says how to change words on the page itself. Start it for them only if they ask.
   - Whether the checks pass, and if not, which one fails.
3. Offer three first changes, each written from this app's own pages and small enough for one request, and ask which one to make. Describe each in the developer's words; the words in parentheses below are for you, not for them:
   - new words on one page (a change to `src/static/data/app.model.json` and no other file);
   - a new section on a page (a view: a template file of its own, with its words in the content file);
   - something on one page that changes another part of the site (behavior: the state is carried in a channel).

   If you created this app yourself in this conversation with the `create_app` tool, its result holds three such requests in `firstRequests`: offer those.

4. Make only the change they choose. Afterward run `npm test`, name each file that changed and say in one sentence what that kind of file is for, then offer the next change.
5. When they ask about putting the site online, follow "Deploying" below and `HOSTING.md`.

Name a part of the framework when a change touches it, with the path of its file. Do not explain the parts ahead of that.

## Deploying

A reader that does not run JavaScript (a search engine's first pass, a link preview, an agent's fetch) must be given each page's own HTML. `npm run build` alone gives every address the same file. So build a site for deployment with the static build:

- `npm run build:static` builds the app and then writes, into `dist/`, one `index.html` per page with that page's own title, description, canonical address and text, and from the same pass a Markdown file per page, `llms.txt`, `llms-full.txt`, `sitemap.xml`, `robots.txt` and `404.html` (for an address that is no page: the app's file with the text of its own not-found page, which `add404s: true` in `src/index.js` turns on). It runs the built app in Node; it starts no browser and downloads none.
- Before it will run, set the site's public address in `src/static/data/app.model.json`: `"site": { "url": "https://example.com", "image": "/assets/static/imgs/og-placeholder.png" }`. `site.url` is required and the build stops without it. `site.image` is the picture a shared link shows (an address, or a path under the site). It starts as the template's placeholder, a plain picture with no words: put the site's own in `src/static/imgs/` (1200 by 630 is the size a preview asks for) and name it here. Never leave it empty. `site.url` is the root of a host: with a path in it (`https://example.com/site`) the build stops, because the app is served from the root.
- `site.pageFiles` names a page's file: `"folders"` (the default; leave the key out) writes `about/index.html`, `"flat"` writes `about.html`. Set `"flat"` only when the person's host redirects `/about` to `/about/`; `HOSTING.md` says why. Any other value stops the build.
- If a page draws the contact form, `site.formUrl` is where it sends. A static host cannot receive a form. When the report's `notes` say `site.formUrl` is empty or names localhost, tell the person and ask for the address; do not make one up.
- A page's title is its `title` in the model, written as "title | the site's title"; the home page has the site's title alone. The site's title and description are the `<title>` and the description in `src/index.tmpl.html`. A page's node may carry a `description` of its own; one without it gets its `desc` if it has one, and otherwise the site's. The report says which. Do not write a description the person did not give you or that the page's own words do not say.
- **Rebuild whenever content changes.** The pages' files are written at build time. After any edit to `app.model.json`, a template or a view, run `npm run build:static` again before deploying.
- The host must serve a page's own file where there is one, and `404.html` (or `index.html`) where there is not. `HOSTING.md` has the rule and a prompt to give a hosting tool.

The build prints a report, saved as `static-report.json` at the project's root (it is not part of the site, and `.gitignore` names it): each route, what was written, and what could not be, with the reason. Read it after every run.

- If every route is complete, you are done. Say nothing of the full build.
- If routes are incomplete, the report's last line counts them and names `npm run build:static:full`, which draws those routes in a real browser. Tell the person which routes are incomplete and why, as the report says it, and ask once whether to run the full build. It needs `playwright-core`, which is deliberately not in `package.json`: the command is `npm install --no-save playwright-core` (about 14 MB), and it drives Chrome or Edge already on the machine, so no browser is downloaded and `package.json` does not change.
- Never install `playwright-core` or run `build:static:full` without a yes. After a no, do not ask again until the report's incomplete routes change.

## Material Design

This app is on the Material template: Material Design 3 for the SpyneJS Application Shell. Material Design is an open-source design system created by Google; the template is an independent implementation of it, not affiliated with or endorsed by Google, and an app made from it should not say otherwise. All of it is already in this repo, written as SpyneJS code. A component here is not something to import: it is plain markup with classes, drawn from `src/static/data/app.model.json`.

**Before adding or changing anything this app draws, read `MATERIAL.md` at the project's root.** That is any page, section, page item, control, template, style, color, type, shape, motion or icon, and any key of `app.model.json` that asks for one of them; it is not only for adding a component. `MATERIAL.md` lists what the template has and the file each thing is made in, the keys a model writes, the markup and the `CHANNEL_MATERIAL` actions to use in a view, and how to add a Material component the template does not have. The Grammar says how the code is written; `MATERIAL.md` says what there is to write it with.

The app's own colors are set in `src/scss/_theme.scss`: Material's color roles as custom properties, for light and for dark. Change a color there and nowhere else.
