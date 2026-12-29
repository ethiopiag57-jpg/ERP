import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isProd = mode === 'production';

  return {
    plugins: [react(), svgr()],

    resolve: {
      alias: { '@': path.resolve(__dirname, './src') },
    },

    build: {
      // Target modern browsers — ES2020 is supported by all browsers released after 2020
      target: 'es2020',
      chunkSizeWarningLimit: 500,
      // Hidden source maps in production — useful for error tracking without exposing source
      sourcemap: isProd ? 'hidden' : true,
      minify: 'esbuild',
      assetsInlineLimit: 4096,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react/') ||
                id.includes('node_modules/react-dom/') ||
                id.includes('node_modules/scheduler/'))  return 'react-core';
            if (id.includes('node_modules/react-router')) return 'router';
            if (id.includes('node_modules/react-icons'))  return 'icons';
            if (id.includes('node_modules/@react-oauth') ||
                id.includes('node_modules/oauth'))        return 'oauth';
            if (id.includes('node_modules/swiper') ||
                id.includes('node_modules/react-datepicker') ||
                id.includes('node_modules/spinners-react') ||
                id.includes('node_modules/@headlessui'))  return 'ui-libs';
            if (id.includes('node_modules/'))             return 'vendor';
          },
        },
      },
    },

    server: {
      host: true,
      port: 5173,
      proxy: {
        '/api': {
          target: env.VITE_DEV_API_URL || 'http://localhost:8000',
          changeOrigin: true,
          secure: false,
        },
        '/media': {
          target: env.VITE_DEV_API_URL || 'http://localhost:8000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
