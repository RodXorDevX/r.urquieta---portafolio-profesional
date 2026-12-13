import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';

/**
 * En desarrollo sirve las funciones de `api/` (handlers Web `GET(request)`) igual que Vercel.
 * Las variables de `.env.local` se cargan en process.env solo del servidor: no llegan al bundle.
 */
function devApiFunctions(): Plugin {
  return {
    name: 'dev-api-functions',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [key, value] of Object.entries(env)) process.env[key] ??= value;

      server.middlewares.use('/api/fleet', async (req, res, next) => {
        if (req.method !== 'GET') return next();
        try {
          const mod = await server.ssrLoadModule('/api/fleet.ts');
          const response: Response = await mod.GET(new Request(`http://localhost${req.originalUrl ?? req.url}`));
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApiFunctions()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
