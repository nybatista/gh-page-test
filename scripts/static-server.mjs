// A dist/ served as a host must serve it, by the three rules of HOSTING.md:
// a file as itself, a page's own file at the page's address, and the file for
// an address that is no page (404.html, with status 404) for everything else.
// The preview (preview-static.mjs) and the fuller static build
// (build-static-full.mjs) both serve the build with it, so what is looked at
// locally and what a browser is shown at build time follow one set of rules.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pageFileOf } from './static-pages.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.xml': 'application/xml',
};

const isFile = (file) => fs.existsSync(file) && fs.statSync(file).isFile();

// What a request for `pathname` is answered with: a status and a file, or a
// status alone. `pageFiles` is the layout the build wrote ("folders" or
// "flat"). /about and /about/ are the same page: neither is redirected.
export const answerFor = (dist, pathname, pageFiles) => {
  const inside = (file) => file === dist || file.startsWith(dist + path.sep);
  const asked = path.join(dist, pathname);
  // A path that leaves dist/ (/../package.json, however it is written) is
  // refused: nothing outside the build is the site's.
  if (!inside(asked)) return { status: 403 };
  if (!pathname.endsWith('/') && isFile(asked))
    return { status: 200, file: asked };
  const route = pathname.replace(/\/+$/, '') || '/';
  const own = path.join(dist, pageFileOf(route, pageFiles));
  if (inside(own) && isFile(own)) return { status: 200, file: own };
  // An address that is no file and no page. One with an extension asked for a
  // file (/assets/gone.js) and gets nothing; any other gets the application,
  // which draws its not-found page.
  if (path.extname(route)) return { status: 404 };
  for (const name of ['404.html', 'index.html']) {
    const file = path.join(dist, name);
    if (isFile(file)) return { status: 404, file };
  }
  return { status: 404 };
};

const decoded = (text) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
};

export const createStaticServer = (dist, pageFiles) =>
  http.createServer((request, response) => {
    const end = (status) => {
      response.writeHead(status);
      response.end();
    };
    // The address as it was sent. A URL is read with any /../ already worked
    // out of it, so the line itself is looked at for one: a request that
    // tries to leave dist/ is refused, not quietly answered from inside it.
    const sent = decoded(request.url.split(/[?#]/)[0]);
    if (sent === null) return end(400);
    if (/(^|[\\/])\.\.([\\/]|$)/.test(sent)) return end(403);
    const pathname = decoded(new URL(request.url, 'http://x').pathname);
    if (pathname === null) return end(400);
    const { status, file } = answerFor(dist, pathname, pageFiles);
    if (!file) return end(status);
    response.writeHead(status, {
      'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
    });
    if (request.method === 'HEAD') response.end();
    else fs.createReadStream(file).pipe(response);
  });
