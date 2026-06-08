import { chromium } from '@playwright/test';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('https://www.junipersquare.com/');
  await page.waitForLoadState('networkidle');

  const urlBefore = page.url();
  await page.getByRole('button', { name: /sign in/i }).first().click();
  await page.waitForTimeout(1500);
  const urlAfter = page.url();

  const afterClick = await page.evaluate(() => {
    const out: Array<{ tag: string; text: string; href?: string }> = [];
    document.querySelectorAll('a, button').forEach((el) => {
      const text = (el.textContent || '').trim();
      if (/sign\s*in|log\s*in|invest|manager|portal/i.test(text) && text.length < 80) {
        const rect = (el as HTMLElement).getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          out.push({
            tag: el.tagName.toLowerCase(),
            text,
            href: (el as HTMLAnchorElement).href,
          });
        }
      }
    });
    return out;
  });

  console.log('URL before:', urlBefore);
  console.log('URL after :', urlAfter);
  console.log('Visible items after click:');
  console.log(JSON.stringify(afterClick, null, 2));
  await browser.close();
})();
