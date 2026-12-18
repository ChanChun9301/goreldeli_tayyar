import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Gurşawdan we .env faýllaryndan IP / HOST we PORT sazlamalaryny ýüklemek
  const env = loadEnv(mode, process.cwd(), '');

  // Islendik IP salgysyny bermek mümkinçiligi:
  // HOST ýa-da VITE_HOST arkaly anyk IP berlip bilner (mysal: '0.0.0.0', '127.0.0.1', '192.168.1.5' we ş.m.)
  // Bellenilmedik ýagdaýynda ähli ulgam interfeýsleri üçin '0.0.0.0' kabul edilýär.
  const host = env.HOST || env.VITE_HOST || process.env.HOST || process.env.VITE_HOST || '0.0.0.0';
  const port = Number(env.PORT || process.env.PORT) || 3000;

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(process.cwd(), '.'),
      },
    },
    server: {
      // IP bermek mümkinçiligi
      host: host,
      port: port,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      host: host,
      port: port,
    },
  };
});
