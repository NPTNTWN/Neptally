import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.PORT || 4173);
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml' };
const allowed = /^(index\.html|style\.css|(?:neptally|app|expenses|calculations|storage|language)\.js|assets\/(?:logo|icons\/[a-z0-9-]+)\.svg)$/;
createServer(async (request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  if (path === '/health') return response.end('ok');
  const file = path.replace(/^\/(?:neptally\/)?/, '') || 'index.html';
  if (request.method === 'GET' && allowed.test(file)) {
    try {
      const body = await readFile(new URL(`../${file}`, import.meta.url));
      response.writeHead(200, { 'Content-Type': `${types[file.split('.').at(-1)]}; charset=utf-8`, 'Cache-Control': 'no-store' });
      return response.end(body);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  response.writeHead(404);
  response.end('Not found');
}).listen(port, '127.0.0.1', () => console.log(`Neptally at http://127.0.0.1:${port}/neptally/`));
