import { RUNTIME } from '#support/config/runtime.config';
import type { UiDriverInstance } from '../ui.types';
import { PlaywrightAdapter } from './playwright.adapter';
import { createPlaywrightSession } from './playwright-session.factory';

export async function createPlaywrightDriver(): Promise<UiDriverInstance> {
	const { browser, page } = await createPlaywrightSession(
		RUNTIME.browser,
		RUNTIME.webFormFactor === 'mobile' ? RUNTIME.webDeviceProfile : undefined,
		{ headless: RUNTIME.headless, recordVideo: RUNTIME.recordVideo },
	);

	const adapter = new PlaywrightAdapter(page);
	return {
		adapter,
		async close() {
			if (!page.isClosed()) {
				await page.close();
			}
			await browser.close();
		},
		platform: 'web',
	};
}
