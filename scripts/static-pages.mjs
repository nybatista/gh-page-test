// What the two static builds share: how a drawn page becomes plain HTML and
// Markdown, how a page's Markdown file is put together, and how the report is
// kept and printed. build-static.mjs draws pages without a browser;
// build-static-full.mjs draws them in one. Both write the same files.
import fs from 'node:fs';
import path from 'node:path';

// The element a page's static text is in, and the marks around the drawn page
// inside it, so that the fuller build can put a page drawn in a browser where
// the first build's stood.
export const BLOCK_ID = 'static-content';
export const PAGE_START = '<!--static:page-->';
export const PAGE_END = '<!--/static:page-->';
export const REPORT_NAME = 'static-report.json';

export const wordsIn = (text) => (text.match(/[\p{L}\p{N}]+/gu) ?? []).length;

// A page's Markdown file: its title, where it is, its description if it has one
// of its own, and the page.
export const markdownOf = ({ heading, address, description, body }) =>
  [`# ${heading}`, `Source: ${address}`, description, body]
    .filter(Boolean)
    .join('\n\n');

// The report is a note on the build, not a part of the site: it is written at
// the project's root, which .gitignore names, and never into dist/.
// `notes` are what the build has to say of the site as a whole, in plain
// words: something to put right before deploying that is no fault of a page.
export const writeReport = (
  root,
  site,
  pages,
  { pageFiles = 'folders', notes = [] } = {},
) => {
  const incomplete = pages.filter((entry) => !entry.complete).length;
  fs.writeFileSync(
    path.join(root, REPORT_NAME),
    `${JSON.stringify({ site, pageFiles, routes: pages.length, incomplete, notes, pages }, null, 2)}\n`,
  );
};

// Where a page's own HTML file is, for each value `site.pageFiles` may have.
// The home page's is index.html in both.
export const PAGE_FILES = {
  folders:
    'a page is a folder with an index.html in it: /about is about/index.html',
  flat: 'a page is a file named for it: /about is about.html',
};
export const pageFileOf = (route, pageFiles) => {
  const parts = route.split('/').filter(Boolean);
  if (parts.length === 0) return 'index.html';
  return pageFiles === 'flat'
    ? `${parts.join('/')}.html`
    : [...parts, 'index.html'].join('/');
};

// The report, printed. When a route is incomplete its last line counts them and
// names the build that would render them; when none is, it says nothing of it.
export const printReport = (
  name,
  site,
  pages,
  { suggestFull, pageFiles = 'folders', notes = [] },
) => {
  const widest = Math.max(...pages.map((entry) => entry.route.length));
  console.log(`\n${name}: ${pages.length} routes for ${site}\n`);
  for (const entry of pages) {
    const state = entry.complete ? 'complete  ' : 'INCOMPLETE';
    const how = entry.drawnIn === 'browser' ? '  drawn in a browser' : '';
    console.log(
      `  ${state}  ${entry.route.padEnd(widest)}  ${String(entry.words).padStart(5)} words  description: ${entry.description || '-'}${how}`,
    );
    for (const gap of entry.gaps)
      console.log(`              ${gap.reason}: ${gap.detail}`);
  }
  console.log(
    `\n  page files: ${pageFiles} (${PAGE_FILES[pageFiles]})\n  also written: 404.html, sitemap.xml, robots.txt, llms.txt, llms-full.txt\n  the report: ${REPORT_NAME}, at the project's root`,
  );
  for (const note of notes) console.log(`\n  note: ${note}`);
  const incomplete = pages.filter((entry) => !entry.complete).length;
  if (incomplete > 0 && suggestFull) {
    console.log(
      `\n${incomplete} route${incomplete === 1 ? '' : 's'} incomplete; \`npm run build:static:full\` would render ${incomplete === 1 ? 'it' : 'them'}.`,
    );
  } else if (incomplete > 0) {
    console.log(
      `\n${incomplete} route${incomplete === 1 ? '' : 's'} still incomplete; the reason is under each.`,
    );
  }
};

// ---------------------------------------------------------------------------
// The drawn page, as plain HTML and as Markdown
// ---------------------------------------------------------------------------

const KEPT_ATTRIBUTES = new Set([
  'href',
  'src',
  'alt',
  'colspan',
  'rowspan',
  'scope',
  'lang',
]);
const NOT_SHOWN =
  'script, style, template, noscript, svg, canvas, iframe, link, meta, dialog:not([open]), [popover], [hidden]';

// What a reader is given: the page's elements and words, without the classes,
// scripts and drawings that only the running app uses, and without what the
// page holds and does not show (a closed dialog, a menu not yet opened).
export function tidy(node, window) {
  node.querySelectorAll(NOT_SHOWN).forEach((element) => element.remove());
  const walker = window.document.createTreeWalker(
    node,
    window.NodeFilter.SHOW_COMMENT,
  );
  const comments = [];
  while (walker.nextNode()) comments.push(walker.currentNode);
  comments.forEach((comment) => comment.remove());
  for (const element of node.querySelectorAll('*')) {
    for (const { name } of [...element.attributes]) {
      if (!KEPT_ATTRIBUTES.has(name)) element.removeAttribute(name);
    }
  }
  // An element left with nothing in it says nothing. Emptied from the inside
  // out, so a wrapper of empty wrappers goes too.
  const KEEP_EMPTY = new Set(['IMG', 'BR', 'HR', 'TD', 'TH', 'INPUT']);
  for (const element of [...node.querySelectorAll('*')].reverse()) {
    if (KEEP_EMPTY.has(element.tagName)) continue;
    if (
      element.textContent.trim() === '' &&
      element.querySelector('img') === null
    )
      element.remove();
  }
  return node;
}

const BLOCKS = new Set([
  'P',
  'DIV',
  'SECTION',
  'ARTICLE',
  'HEADER',
  'FOOTER',
  'MAIN',
  'ASIDE',
  'NAV',
  'FIGURE',
  'FIGCAPTION',
  'FORM',
  'FIELDSET',
  'DETAILS',
  'SUMMARY',
  'ADDRESS',
  'LABEL',
  'LEGEND',
  'DL',
  'DT',
  'DD',
]);
const squeeze = (text) => text.replace(/\s+/g, ' ');

function inline(node) {
  let out = '';
  for (const child of node.childNodes) {
    if (child.nodeType === 3) out += squeeze(child.textContent);
    else if (child.nodeType === 1) out += inlineOf(child);
  }
  return out;
}

function inlineOf(element) {
  const text = inline(element).trim();
  switch (element.tagName) {
    case 'A': {
      const href = element.getAttribute('href');
      return text && href && !href.startsWith('#')
        ? `[${text}](${href})`
        : text;
    }
    case 'IMG': {
      const alt = (element.getAttribute('alt') ?? '').trim();
      return alt ? `![${alt}](${element.getAttribute('src') ?? ''})` : '';
    }
    case 'CODE':
      return text ? `\`${text}\`` : '';
    case 'STRONG':
    case 'B':
      return text ? `**${text}**` : '';
    case 'EM':
    case 'I':
      return text ? `*${text}*` : '';
    case 'BR':
      return '\n';
    default:
      return text ? ` ${text} ` : '';
  }
}

// A link around whole blocks (a card that is one link). Markdown has no link
// that holds blocks, so the address goes on the link's heading, or on its one
// line when that is all it holds. A link with no address of its own in the
// drawn page ("#", or none) is written as its words only.
function linked(text, element) {
  const href = element.getAttribute('href');
  if (!href || href.startsWith('#')) return text;
  if (!text.includes('\n') && !/^#{1,6} /.test(text) && !text.includes(']('))
    return `[${text}](${href})`;
  let done = false;
  return text.replace(/^(#{1,6}) (.+)$/m, (line, marks, words) => {
    if (done || words.includes('](')) return line;
    done = true;
    return `${marks} [${words}](${href})`;
  });
}

export function toMarkdown(node) {
  const blocks = [];
  let run = '';
  const flush = () => {
    const text = run.replace(/[ \t]+/g, ' ').trim();
    if (text) blocks.push(text);
    run = '';
  };
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      run += squeeze(child.textContent);
      continue;
    }
    if (child.nodeType !== 1) continue;
    const tag = child.tagName;
    if (/^H[1-6]$/.test(tag)) {
      flush();
      const text = inline(child).replace(/\s+/g, ' ').trim();
      if (text) blocks.push(`${'#'.repeat(Number(tag[1]))} ${text}`);
    } else if (tag === 'PRE') {
      flush();
      blocks.push(`\`\`\`\n${child.textContent.replace(/\n+$/, '')}\n\`\`\``);
    } else if (tag === 'UL' || tag === 'OL') {
      flush();
      const items = [...child.children]
        .filter((item) => item.tagName === 'LI')
        .map((item, index) => {
          const mark = tag === 'OL' ? `${index + 1}.` : '-';
          const text = toMarkdown(item).trim();
          if (!text) return '';
          // An item of one block is one line. An item of several (a card: a
          // picture, a heading, a paragraph) keeps each as its own block,
          // set in under the item's mark, which is how Markdown says they
          // belong to it.
          if (!text.includes('\n\n'))
            return `${mark} ${text.replace(/\n+/g, ' ').trim()}`;
          const inset = ' '.repeat(mark.length + 1);
          return `${mark} ${text.replace(/\n(?=[^\n])/g, `\n${inset}`)}`;
        })
        .filter(Boolean);
      // Items of several blocks are set apart by an empty line, as their own
      // blocks are.
      if (items.length)
        blocks.push(
          items.join(items.some((item) => item.includes('\n')) ? '\n\n' : '\n'),
        );
    } else if (tag === 'TABLE') {
      flush();
      const rows = [...child.querySelectorAll('tr')].map((row) =>
        [...row.children].map((cell) =>
          inline(cell).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim(),
        ),
      );
      if (rows.length) {
        const width = Math.max(...rows.map((row) => row.length));
        const line = (row) =>
          `| ${Array.from({ length: width }, (_, index) => row[index] ?? '').join(' | ')} |`;
        blocks.push(
          [
            line(rows[0]),
            line(Array(width).fill('---')),
            ...rows.slice(1).map(line),
          ].join('\n'),
        );
      }
    } else if (tag === 'BLOCKQUOTE') {
      flush();
      const text = toMarkdown(child).trim();
      if (text) blocks.push(text.replace(/^/gm, '> '));
    } else if (tag === 'HR') {
      flush();
      blocks.push('---');
    } else if (
      BLOCKS.has(tag) ||
      child.querySelector(
        'h1, h2, h3, h4, h5, h6, p, ul, ol, table, pre, div, section, article',
      )
    ) {
      flush();
      const text = toMarkdown(child).trim();
      if (text) blocks.push(tag === 'A' ? linked(text, child) : text);
    } else {
      run += inlineOf(child);
    }
  }
  flush();
  return blocks.join('\n\n');
}
