import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  
  // Explicitly set build target to support modern features like import.meta.env
  build: {
    target: 'esnext'
  },

  // This line explicitly tells Vite to look for the .env.local file
  // in the current directory (the root of your project).
  envDir: './',

  define: {
    'process.env': process.env
  }
})

