import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests/e2e',
    use: {
        baseURL: 'https://pinpointclothing.us',
        headless: true,
    },
    timeout: 30000,
});