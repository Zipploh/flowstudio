import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { ideasApi } from './server/ideasApi.mjs'
import { scriptApi } from './server/scriptApi.mjs'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Server-side only (never sent to the browser): FLOW_LLM_BASE_URL,
  // FLOW_LLM_MODEL, FLOW_LLM_API_KEY or ANTHROPIC_API_KEY for /api/ideas and /api/script.
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') }
  return {
    plugins: [react(), ideasApi(env), scriptApi(env)],
  }
})
