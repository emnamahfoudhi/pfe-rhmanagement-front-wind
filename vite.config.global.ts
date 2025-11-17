import { defineConfig } from 'vite';

// Alternative polyfill configuration for Vite
export default defineConfig({
  define: {
    global: 'globalThis',
  },
});
