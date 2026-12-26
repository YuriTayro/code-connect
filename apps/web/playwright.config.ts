import { defineConfig, devices } from '@playwright/test'

const port = 5174
const chromium = devices['Desktop Chrome']

// Testes de acessibilidade (WCAG 2.2 nível AA) em navegador real.
export default defineConfig({
  testDir: './a11y',
  testMatch: '**/*.a11y.ts',
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: 'mobile', use: { ...chromium, viewport: { width: 390, height: 844 } } },
    { name: 'tablet', use: { ...chromium, viewport: { width: 768, height: 1024 } } },
    { name: 'desktop', use: { ...chromium, viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    // Audita o build de produção; não disputa a porta nem o lock do `pnpm dev`.
    command: `pnpm exec vite build && pnpm exec vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
  },
})
