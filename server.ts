import type { IncomingMessage, ServerResponse } from 'node:http';
import { errorMessage } from './src/types/market.ts';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { handleApi } from './src/api/routes.ts';

function send(response: ServerResponse, status: number, body: unknown, type = 'application/json') {
  response.writeHead(status, {
    'Content-Type':type + '; charset=utf-8',
    'X-Content-Type-Options':'nosniff',
    'Cache-Control':'no-store',
  });
  response.end(type === 'application/json' ? JSON.stringify(body) : body as Buffer | undefined);
}

export async function handleApiRequest(request: IncomingMessage, response: ServerResponse, url: URL) {
  if (request.method !== 'GET') return send(response,405,{error:'GET required.'});
  try {
    await handleApi(url,(status,body)=>send(response,status,body));
  } catch (error) {
    send(response,502,{error:errorMessage(error)});
  }
}

export function createTerminalServer() {
  return createServer(async (request,response) => {
    const url = new URL(request.url ?? '/','http://localhost');
    if (url.pathname.startsWith('/api/')) return handleApiRequest(request,response,url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return send(response,405,{error:'GET or HEAD required.'});
    const isHome = url.pathname === '/';
    const isLogo = url.pathname === '/stoxmap.svg';
    const asset = /^\/assets\/[\w.-]+\.(?:js|css)$/.test(url.pathname);
    if (!isHome && !isLogo && !asset) return send(response,404,{error:'Page not found.'});
    const path = isHome ? 'index.html' : url.pathname.slice(1);
    const type = isHome ? 'text/html' : isLogo ? 'image/svg+xml' : path.endsWith('.css') ? 'text/css' : 'text/javascript';
    try {
      const body = await readFile(new URL('./dist/'+path,import.meta.url));
      send(response,200,request.method === 'HEAD' ? undefined : body,type);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return send(response,isHome ? 503 : 404,{error:isHome ? 'Run npm run build before starting the production server.' : 'Asset not found.'});
      }
      send(response,500,{error:'Could not load the dashboard.'});
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST || '127.0.0.1';
  createTerminalServer().listen(port,host,()=>console.log('StoxMap is running at http://'+host+':'+port));
}
