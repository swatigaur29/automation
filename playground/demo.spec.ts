import { expect, test } from '@playwright/test';

test('homepage', async ({ page }) => {
	await page.goto('https://www.junipersquare.com/');
	// Use a regex for partial match — the real title is something like
	// "Juniper Square | Modern Investment Management Software …"
	await expect(page).toHaveTitle(/Juniper Square/);
});
