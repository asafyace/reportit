// A small file server for this folder, so nothing has to be installed to try the page.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

export const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
    const type = types[extname(file).toLowerCase()];
    if (!file.startsWith(root) || file.slice(root.length).split(sep).some((part) => part.startsWith('.')) || !type) throw new Error('not served');
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': type }).end(body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
});

const port = Number(process.env.PORT ?? 8080);
server.listen(port, '127.0.0.1', () => console.log(`ReportIt is on http://localhost:${server.address().port}`));
