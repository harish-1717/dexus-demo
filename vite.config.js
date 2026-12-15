import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion', 'gsap', 'lenis'],
          firebaseCore: ['firebase/app', 'firebase/auth'],
          firebaseData: ['firebase/firestore', 'firebase/storage'],
        },
      },
    },
  },
});
