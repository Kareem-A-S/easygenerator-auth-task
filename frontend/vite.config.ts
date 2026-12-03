import path from 'node:path';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
    server: {
      port: 5173,
      // Same-origin in development: the browser calls /api on :5173 and Vite
      // forwards it to the API, so the httpOnly cookie and CORS just work.
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY_TARGET ?? 'http://127.0.0.1:3000',
          changeOrigin: false,
        },
      },
    },
    test: {
      environment: 'jsdom',
      // A real origin so relative /api URLs resolve (and MSW intercepts them).
      environmentOptions: { jsdom: { url: 'http://localhost:5173/' } },
      setupFiles: ['./test/setup/setup.ts'],
      include: ['test/**/*.test.{ts,tsx}'],
      restoreMocks: true,
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        // Bootstrap wiring (equivalent providers are mounted by test/utils/render.tsx) and dev-only pages.
        exclude: [
          'src/main.tsx',
          'src/app/App.tsx',
          'src/app/providers.tsx',
          'src/vite-env.d.ts',
          'src/pages/dev/**',
          'src/**/*.d.ts',
        ],
        reportsDirectory: 'coverage',
        // Enforced in CI. Measured ~90% lines; thresholds leave headroom, not a target to chase.
        thresholds: { lines: 85, statements: 85, functions: 80, branches: 75 },
      },
    },
    build: {
      sourcemap: false,
      rolldownOptions: {
        output: {
          // Stable vendor chunks: cached across deploys, downloaded only by pages that use them.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/ },
              { name: 'data', test: /node_modules[\\/](@tanstack|axios)[\\/]/ },
              { name: 'motion', test: /node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/ },
              { name: 'gsap', test: /node_modules[\\/](gsap|@gsap)[\\/]/ },
              { name: 'forms', test: /node_modules[\\/](zod|react-hook-form|@hookform)[\\/]/ },
            ],
          },
        },
      },
    },
  };
});
