import {handleApi} from '../src/api/routes.ts';
import {errorMessage} from '../src/types/market.ts';

function respond(status: number, body: unknown) {
  return Response.json(body, {
    status,
    headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET') return respond(405,{error:'GET required.'});
    const url = new URL(request.url);
    if (url.pathname === '/api/market') {
      const endpoint = url.searchParams.get('stoxmapEndpoint');
      if (!endpoint || !/^[a-z]+$/.test(endpoint)) return respond(404,{error:'Unknown endpoint.'});
      url.pathname = '/api/'+endpoint;
      url.searchParams.delete('stoxmapEndpoint');
    }
    try {
      return await handleApi(url,respond);
    } catch (error) {
      return respond(502,{error:errorMessage(error)});
    }
  },
};
