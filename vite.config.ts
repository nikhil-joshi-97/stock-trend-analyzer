import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleApiRequest } from './server.ts';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name:'stoxmap-api',
      configureServer(server) {
        server.middlewares.use((request,response,next) => {
          const url = new URL(request.url ?? '/','http://localhost');
          if (!url.pathname.startsWith('/api/')) return next();
          return handleApiRequest(request,response,url);
        });
      },
    },
  ],
  server: {
    host:'127.0.0.1',
    port:Number(process.env.PORT ?? 3000),
    fs:{
      deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/server.ts','**/src/api/{routes,provider}.ts'],
    },
  },
});
