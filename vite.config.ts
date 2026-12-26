import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = new URL((env.VITE_API_URL || 'https://trendora-api-7l0p.onrender.com').trim()).origin;
  return {
    base: process.env.GITHUB_ACTIONS === 'true' ? '/trendora/' : '/',
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (/\/(react|react-dom|scheduler|react-redux|react-router|react-router-dom)\//.test(id)) return 'vendor-react';
            if (id.includes('/recharts/') || /\/d3-[^/]+\//.test(id)) return 'vendor-charts';
            if (id.includes('/framer-motion/')) return 'vendor-motion';
            if (id.includes('/lucide-react/')) return 'vendor-icons';
          },
        },
      },
    },
    server: { port: 8080, proxy: { '/api/v1': { target: apiTarget, changeOrigin: true } } },
  };
});
