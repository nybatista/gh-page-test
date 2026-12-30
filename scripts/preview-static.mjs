// The static build, served on this machine the way a host must serve it.
//
//   npm run preview:static            http://127.0.0.1:4173
//   npm run preview:static -- 4321    another port
//
// It serves dist/ by the three rules of HOSTING.md, so what is seen here is
// what a host that follows them returns: /about and /about/ are the same file
// with no redirect, and an address that is no page is answered with 404.html
// and status 404. A general file server may follow other rules, such as
// redirecting /about to /about/. It reads `site.pageFiles` from the model, so
// it finds a page's file in either layout.
// It builds nothing: run `npm run build:static` first.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOCK_ID, PAGE_FILES } from './static-pages.mjs';
import { createStaticServer } from './static-server.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const MODEL_NAME = 'src/static/data/app.model.json';
const DEFAULT_PORT = 4173;

const stop = (message) => {
  console.error(`preview:static: ${message}`);
  process.exit(1);
};

const given = process.argv[2];
const port = given === undefined ? DEFAULT_PORT : Number(given);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  stop(
    `"${given}" is not a port. Give a number, as in \`npm run preview:static -- 4321\`; left out, it is ${DEFAULT_PORT}.`,
  );
}

const home = path.join(dist, 'index.html');
if (
  !fs.existsSync(home) ||
  !fs.existsSync(path.join(dist, '404.html')) ||
  !fs.readFileSync(home, 'utf8').includes(`id="${BLOCK_ID}"`)
) {
  stop(
    'dist/ holds no static build. Run `npm run build:static` first, then this again.',
  );
}

const model = JSON.parse(fs.readFileSync(path.join(root, MODEL_NAME), 'utf8'));
const pageFiles = model.site?.pageFiles ?? 'folders';
if (!Object.hasOwn(PAGE_FILES, pageFiles)) {
  stop(
    `\`site.pageFiles\` in ${MODEL_NAME} is ${JSON.stringify(pageFiles)}. It is "folders" or "flat".`,
  );
}

const server = createStaticServer(dist, pageFiles);
server.on('error', (error) => {
  stop(
    error.code === 'EADDRINUSE'
      ? `port ${port} is in use. Give another, as in \`npm run preview:static -- ${port + 1}\`.`
      : error.message,
  );
});
server.listen(port, '127.0.0.1', () => {
  console.log(
    `\npreview:static: dist/ at http://127.0.0.1:${port} (page files: ${pageFiles})\n\n  It is served by the rules in HOSTING.md. The pages' canonical addresses and\n  the sitemap still name site.url, not this address. Stop it with ctrl+c.\n`,
  );
});
