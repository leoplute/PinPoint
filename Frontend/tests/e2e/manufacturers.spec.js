import { test, expect } from '@playwright/test';

test('home page loads', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL('https://pinpointclothing.us/');
});

test('manufacturer cards are visible', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('[data-testid="manufacturer-grid"]');
    const cards = page.locator('[data-testid="manufacturer-grid"] article');
    await expect(cards.first()).toBeVisible();
});

test('clicking a manufacturer navigates to their profile', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('[data-testid="manufacturer-grid"]');
    await page.getByRole('button', { name: 'View Profile' }).first().click();
    await expect(page).toHaveURL(/\/manufacturers\//, { timeout: 10000 });
});