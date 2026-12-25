import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  fullyParallel: true,
  // Each test boots a full WebGL scene. Keep CI browser contexts serial to avoid
  // simultaneous software-renderer initialization starving the main thread.
  workers: process.env.CI ? 1 : undefined,
  timeout: 90_000,
  testDir: './e2e',
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173',
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'webkit-mobile', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
    {
      name: 'chromium-desktop',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          // Headless CI runners may not expose a hardware GPU. Opt into
          // Chromium's supported SwiftShader WebGL path for deterministic 3D tests.
          args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'],
        },
      },
    },
  ],
});
