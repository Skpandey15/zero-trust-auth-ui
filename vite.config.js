import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// The dev server proxies /api to the Spring Boot backend, so the browser only
// ever talks to the Vite origin — no CORS config needed on the auth service.
export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            '/api': { target: 'http://localhost:8080', changeOrigin: true },
        },
    },
});
