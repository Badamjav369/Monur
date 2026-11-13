import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // '@/shared/ui' → src/shared/ui (tsconfig.json-ийн "paths"-тэй ижил)
  resolve: { alias: { '@': '/src' } },
  // Хөгжүүлэлтэд /api хүсэлтийг backend (`npm run dev` in ../backend, порт 8787) руу дамжуулна
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
});
