import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, relative, resolve, sep } from 'node:path';

const host = '127.0.0.1';
const port = Number(process.env.PLAYWRIGHT_PORT ?? 4173);
const basePath = (process.env.PAGES_BASE_PATH ?? '/MeshSpace').replace(/\/+$/, '');
const outputDirectory = resolve(process.cwd(), 'build');

const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.wasm', 'application/wasm'],
  ['.woff2', 'font/woff2']
]);

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? '/', `http://${host}:${port}`).pathname);
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }

  if (pathname === basePath) {
    response.writeHead(308, { Location: `${basePath}/` }).end();
    return;
  }

  if (!pathname.startsWith(`${basePath}/`)) {
    response.writeHead(404).end('Not found');
    return;
  }

  const relativePath = pathname.slice(basePath.length) || '/';
  const filePath = resolve(outputDirectory, `.${relativePath}`);
  const safeRelativePath = relative(outputDirectory, filePath);
  if (safeRelativePath.startsWith('..') || safeRelativePath === '..' || safeRelativePath.includes(sep + '..')) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  let targetPath = filePath;
  let statusCode = 200;
  try {
    const fileInfo = await stat(targetPath);
    if (fileInfo.isDirectory()) targetPath = resolve(targetPath, 'index.html');
  } catch {
    statusCode = 404;
    targetPath = resolve(outputDirectory, '404.html');
  }

  try {
    const fileInfo = await stat(targetPath);
    response.writeHead(statusCode, {
      'Cache-Control': 'no-store',
      'Content-Length': fileInfo.size,
      'Content-Type': contentTypes.get(extname(targetPath)) ?? 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    createReadStream(targetPath).on('error', () => {
      if (!response.headersSent) response.writeHead(500);
      response.end();
    }).pipe(response);
  } catch {
    response.writeHead(404).end('Not found');
  }
});

server.listen(port, host, () => {
  console.log(`Serving ${outputDirectory} at http://${host}:${port}${basePath}/`);
});
