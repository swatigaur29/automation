import {test, expect} from '@playwright/test';

test.describe('playwright home', () =>{
test('basic test', async({page}) =>{
    await page.goto('https://www.junipersquare.com/');
    await expect(page).toHaveTitle(/Juniper Square/);
});

test('click Sign in', async({page}) =>{
    await page.goto('https://www.junipersquare.com/');
    await page.getByText(/sign in/i).first().click();
    await expect(page.getByRole('link', { name: /portal/i }).first()).toBeVisible();
});

test('URL is junipersquare.com', async({page}) =>{
    await page.goto('https://www.junipersquare.com/');
    await expect(page).toHaveURL(/junipersquare\.com/);
});

test('homepage returns 200', async({page}) =>{
    const response = await page.goto('https://www.junipersquare.com/');
    expect(response?.status()).toBe(200);
});

test('h1 heading is visible', async({page}) =>{
    await page.goto('https://www.junipersquare.com/');
    await expect(page.locator('h1').first()).toBeVisible();
});

test('logo link goes back home', async({page}) =>{
    await page.goto('https://www.junipersquare.com/about');
    await page.getByRole('link', { name: /juniper square/i }).first().click();
    await expect(page).toHaveURL('https://www.junipersquare.com/');
});

}


);