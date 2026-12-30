// Checks the app's content file against the rest of the app, before a browser
// is opened: `npm run test:model`, and the first step of `npm test`.
//
//   node scripts/check-model.mjs [project directory] [--notes]
//
// The app draws its pages from src/static/data/app.model.json. A mistake in that
// file does not stop the build: the page is left out, or a part of it is drawn
// empty, and nothing says why. This says why. It fails for:
//
//   1. a model file that is not valid JSON (the app then draws no page at all)
//   2. a page in the model that has no route in src/index.js
//   3. a route in src/index.js that has no page in the model
//   4. a page item whose template would draw nothing
//   5. an image path with no file in src/static/imgs
//
// Each failure names the key in the model and what to change. A name that the
// app resolves by falling back to a default does not fail; `--notes` lists
// those. Nothing is written and nothing is fetched.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);

// `--notes` also lists the names that resolve by falling back to a default.
const showNotes = args.includes('--notes');

const root = path.resolve(
  args.find((arg) => !arg.startsWith('--')) ??
    path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
);

const MODEL = 'src/static/data/app.model.json';
const INDEX = 'src/index.js';
const TEMPLATES = 'src/app/components/page-items/templates';
const PAGE_TEMPLATES = 'src/app/components/pages/templates';
const VIEW_CLASSES = 'src/app/traits/page/page-item-core-traits.js';
const IMAGES = 'src/static/imgs';

// The keys of a route, outermost first, as src/index.js names them.
const ROUTE_KEYS = ['pageId', 'topicId', 'optionId'];

const failures = [];
const notes = [];
const fail = (key, problem, fix) => failures.push({ key, problem, fix });
const note = (key, words) => notes.push({ key, words });

const at = (...parts) => path.join(root, ...parts);
const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const finish = (checked) => {
  if (showNotes) {
    notes.forEach(({ key, words }) =>
      console.log(`NOTE  ${key}\n      ${words}`),
    );
  }
  failures.forEach(({ key, problem, fix }) =>
    console.error(`FAIL  ${key}\n      ${problem}\n      Fix: ${fix}`),
  );

  if (failures.length > 0) {
    console.error(
      `\ncheck-model: ${failures.length} problem${failures.length === 1 ? '' : 's'} in ${MODEL}`,
    );
    process.exit(1);
  }

  console.log(`PASS  check-model: ${checked}`);
};

// 1. The model is valid JSON --------------------------------------------------

// Where JSON.parse stopped, as a line and a column of the file.
const placeOf = (text, message) => {
  const lineColumn = /line (\d+) column (\d+)/.exec(message);
  const position = /position (\d+)/.exec(message);

  if (lineColumn !== null) {
    return { line: Number(lineColumn[1]), column: Number(lineColumn[2]) };
  }

  if (position === null) {
    // "Unexpected end of JSON input" names no place: it is the file's end
    const lines = text.split('\n');

    return { line: lines.length, column: lines.at(-1).length + 1 };
  }

  const before = text.slice(0, Number(position[1]));

  return {
    line: before.split('\n').length,
    column: before.length - before.lastIndexOf('\n'),
  };
};

const readModel = () => {
  if (!fs.existsSync(at(MODEL))) {
    fail(
      MODEL,
      'The file is not there.',
      `Put the app's content file back at ${MODEL}.`,
    );

    return null;
  }

  const text = fs.readFileSync(at(MODEL), 'utf8');

  try {
    return JSON.parse(text);
  } catch (error) {
    const { line, column } = placeOf(text, error.message);
    const lineText = text.split('\n')[line - 1] ?? '';
    const near = lineText.slice(Math.max(0, column - 31), column + 29);

    fail(
      `${MODEL}:${line}:${column}`,
      `The file is not valid JSON, so the app draws no page. ${error.message.replace(/\.$/, '')}. At line ${line}, column ${column}, near: ${JSON.stringify(near)}`,
      'Correct the file at that place. The usual causes are a comma that is missing or left after the last entry, a quote that is missing, and a comment.',
    );

    return null;
  }
};

// 2 and 3. Pages and routes ---------------------------------------------------

// The object written after `routes:` in src/index.js. It is a plain literal of
// strings and objects, so it is read as one; nothing else of the file is run.
const readRoutes = () => {
  const source = fs.existsSync(at(INDEX))
    ? fs.readFileSync(at(INDEX), 'utf8')
    : '';
  const start = /["']?routes["']?\s*:\s*\{/.exec(source);

  if (start === null) {
    return null;
  }

  const open = start.index + start[0].length - 1;
  let depth = 0;

  for (let i = open; i < source.length; i += 1) {
    depth += source[i] === '{' ? 1 : source[i] === '}' ? -1 : 0;

    if (depth === 0) {
      try {
        return new Function(`return (${source.slice(open, i + 1)});`)();
      } catch {
        return null;
      }
    }
  }

  return null;
};

// Every route as the list of its ids, outermost first: ['about'],
// ['about', 'contact-us'].
const routeIdsOf = (node, parents = []) => {
  const routePath = node?.routePath;

  if (!isObject(routePath)) {
    return [];
  }

  return Object.entries(routePath)
    .filter(([id]) => id !== 'routeName')
    .flatMap(([id, value]) => [
      [...parents, id],
      ...routeIdsOf(value, [...parents, id]),
    ]);
};

// Every page of the model, with the ids of its route and its key in the file.
const pagesOf = (content, depth = 0, key = 'content') =>
  (Array.isArray(content) ? content : []).flatMap((page, i) => {
    const pageKey = `${key}[${i}]`;
    const ids = ROUTE_KEYS.slice(0, depth + 1).map((name) => page?.[name]);

    return [
      { page, ids, key: pageKey },
      ...pagesOf(page?.content, depth + 1, `${pageKey}.content`),
    ];
  });

const routeLineOf = (ids) =>
  ids.length === 1
    ? `add \`'${ids[0]}': '${ids[0]}'\` beside the other pages`
    : `give \`'${ids.at(-2)}'\` a \`routePath\` that has \`routeName: '${ROUTE_KEYS[ids.length - 1]}'\` and \`'${ids.at(-1)}': '${ids.at(-1)}'\``;

// A page's own `template` names no file of the app: every page is drawn by
// page.tmpl.html. Said once.
let pageTemplateNoted = false;

const notePageTemplate = (name) => {
  if (pageTemplateNoted || fs.existsSync(at(PAGE_TEMPLATES, name))) {
    return;
  }

  pageTemplateNoted = true;
  note(
    `"template": "${name}" on a page`,
    `No file has this name. Every page is drawn by ${PAGE_TEMPLATES}/page.tmpl.html whatever its \`template\` says; the key changes nothing.`,
  );
};

const checkRoutes = (model) => {
  const routes = readRoutes();

  if (routes === null) {
    fail(
      INDEX,
      'The routes could not be read: `routes: { ... }` was not found as a plain object.',
      `Keep the routes in ${INDEX} as an object of strings and objects, at config.channels.ROUTE.routes.`,
    );

    return 0;
  }

  const routeIds = routeIdsOf(routes).map((ids) => ids.join('/'));
  const pages = pagesOf(model.content);
  const pageIds = pages.map(({ ids }) => ids.join('/'));

  pages.forEach(({ page, ids, key }) => {
    const missing = ids.findIndex((id) => typeof id !== 'string');

    if (missing !== -1) {
      fail(
        key,
        `This page has no \`${ROUTE_KEYS[missing]}\`, so no route can lead to it.`,
        `Give it a \`${ROUTE_KEYS[missing]}\`, and the same id as a route in ${INDEX}.`,
      );
    } else if (!routeIds.includes(ids.join('/'))) {
      fail(
        `${key} (${ROUTE_KEYS[ids.length - 1]}: "${ids.at(-1)}")`,
        `The model has this page and ${INDEX} has no route for it, so its address shows the "not found" page.`,
        `In ${INDEX}, at config.channels.ROUTE.routes, ${routeLineOf(ids)}. Or take the page out of the model.`,
      );
    }

    if (isObject(page) && typeof page.template === 'string') {
      notePageTemplate(page.template);
    }
  });

  routeIds
    .filter((id) => !pageIds.includes(id))
    .forEach((id) => {
      const parts = id.split('/');

      fail(
        `${INDEX} route "${id}"`,
        `${INDEX} has this route and the model has no page for it, so its address draws a page with nothing in it.`,
        `Add a page to \`content\` in ${MODEL} with ${parts
          .map((part, i) => `\`"${ROUTE_KEYS[i]}": "${part}"\``)
          .join(
            ' and ',
          )}${parts.length > 1 ? ', inside the `content` of its parent page' : ''}. Or take the route out.`,
      );
    });

  return pages.length;
};

// 4. Page items ---------------------------------------------------------------

// The names a page item's `viewClass` may have: the keys of the lookup in the
// page items' trait. Any other name is drawn as a plain ViewStream.
const viewClassNames = () => {
  const source = fs.existsSync(at(VIEW_CLASSES))
    ? fs.readFileSync(at(VIEW_CLASSES), 'utf8')
    : '';
  const lookup = /classLookup\s*=\s*\{([^}]*)\}/.exec(source);

  return lookup === null
    ? null
    : [...lookup[1].matchAll(/([A-Za-z0-9_$]+)\s*[:,]/g)].map((m) => m[1]);
};

// The keys a template reads from its data at its top level: {{title}},
// {{#items}}, {{hero.headline}} (as `hero`).
const keysReadBy = (template) => [
  ...new Set(
    [...template.matchAll(/\{\{\s*[#^]?\s*([A-Za-z_$][\w$]*)/g)].map(
      (m) => m[1],
    ),
  ),
];

const itemsOf = (content, key = 'content') =>
  (Array.isArray(content) ? content : []).flatMap((page, i) => [
    ...(Array.isArray(page?.pageItems) ? page.pageItems : []).map(
      (item, n) => ({ item, key: `${key}[${i}].pageItems[${n}]` }),
    ),
    ...itemsOf(page?.content, `${key}[${i}].content`),
  ]);

const checkItems = (model) => {
  const templateFiles = fs.existsSync(at(TEMPLATES))
    ? fs.readdirSync(at(TEMPLATES)).filter((name) => name.endsWith('.html'))
    : [];
  const viewClasses = viewClassNames();
  const items = itemsOf(model.content);

  items.forEach(({ item, key }) => {
    const template = item?.props?.template;
    const data = item?.props?.data;
    const named = item?.isPrototype === false;

    if (typeof template !== 'string' || template.trim() === '') {
      fail(
        `${key}.props.template`,
        'This page item has no template, so it draws nothing.',
        `Give the item \`"isPrototype": false\` and, in \`props\`, a \`template\` that is the name of a file in ${TEMPLATES}, such as "article.tmpl.html".`,
      );

      return;
    }

    if (named && !templateFiles.includes(template)) {
      fail(
        `${key}.props.template ("${template}")`,
        `No file in ${TEMPLATES} has this name, so the item draws the words "Missing Template".`,
        `Use the name of a file that is there, or add ${TEMPLATES}/${template}.`,
      );

      return;
    }

    if (!named && /^[\w.-]+\.html$/.test(template.trim())) {
      fail(
        `${key}.props.template ("${template}")`,
        'This is the name of a file, and the item does not have `"isPrototype": false`, so the name itself is drawn in place of the file.',
        'Add `"isPrototype": false` to the item, beside `props`.',
      );

      return;
    }

    const keys = keysReadBy(
      named ? fs.readFileSync(at(TEMPLATES, template), 'utf8') : template,
    );

    if (
      keys.length > 0 &&
      !keys.some((name) => isObject(data) && name in data)
    ) {
      fail(
        `${key}.props.data`,
        `The template reads ${keys
          .slice(0, 6)
          .map((name) => `\`${name}\``)
          .join(
            ', ',
          )}${keys.length > 6 ? ' and others' : ''}, and the item's data has none of them, so it draws no words.`,
        'Give `props.data` the keys the template reads.',
      );
    }

    if (
      viewClasses !== null &&
      typeof item.viewClass === 'string' &&
      item.viewClass !== 'ViewStream' &&
      !viewClasses.includes(item.viewClass)
    ) {
      note(
        `${key}.viewClass ("${item.viewClass}")`,
        `No view has this name in pageItemCore$GetViewClass (${VIEW_CLASSES}), so the item is drawn as a plain ViewStream, with no behavior of its own.`,
      );
    }
  });

  return items.length;
};

// 5. Images -------------------------------------------------------------------

const IMAGE_PATH =
  /^\/?(?:assets\/)?(?:static\/)?imgs\/([^?#]+\.(?:png|jpe?g|webp|gif|svg|avif))$/i;

// Every string in the model that is the path of an image of the app's own:
// "imgs/a.jpg", "/assets/static/imgs/a.jpg". An address on another site is not
// checked.
const imagePathsOf = (value, key = '') => {
  if (typeof value === 'string') {
    const local = IMAGE_PATH.exec(value.trim());

    return local === null ? [] : [{ key, value, file: local[1] }];
  }

  if (Array.isArray(value)) {
    return value.flatMap((entry, i) => imagePathsOf(entry, `${key}[${i}]`));
  }

  if (isObject(value)) {
    return Object.entries(value).flatMap(([name, entry]) =>
      imagePathsOf(entry, key === '' ? name : `${key}.${name}`),
    );
  }

  return [];
};

const checkImages = (model) => {
  const images = imagePathsOf(model);

  images
    .filter(({ file }) => !fs.existsSync(at(IMAGES, file)))
    .forEach(({ key, value, file }) => {
      fail(
        `${key} ("${value}")`,
        `There is no file ${IMAGES}/${file}, so the image is drawn broken.`,
        `Put the image at ${IMAGES}/${file}, or change the path to a file that is there.`,
      );
    });

  return images.length;
};

// -----------------------------------------------------------------------------

const model = readModel();

if (model === null) {
  finish('');
} else if (!isObject(model) || !Array.isArray(model.content)) {
  fail(
    `${MODEL} content`,
    'The model has no `content` list, so the app has no pages.',
    'Give the model a `content` key that holds a list of pages.',
  );
  finish('');
} else {
  const pages = checkRoutes(model);
  const items = checkItems(model);
  const images = checkImages(model);

  finish(
    `${pages} pages have routes, ${items} page items have templates and data, ${images} image paths have files`,
  );
}
