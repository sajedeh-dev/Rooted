import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// مسیر نسبی، تا خروجی روی GitHub Pages و هر زیرپوشه‌ای کار کند
export default defineConfig({ base: './', plugins: [react()] })
