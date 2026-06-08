import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
	type Browser,
	type BrowserContextOptions,
	chromium,
	devices,
	firefox,
	type Page,
	webkit,
} from 'playwright';
import { resolveReusableWebStorageState } from '#support/config/reusable-state.config';

export async function createPlaywrightSession(
	browserName: 'chromium' | 'firefox' | 'msedge' | 'webkit',
	deviceProfile?: string,
	options?: { headless?: boolean; recordVideo?: boolean },
): Promise<{ browser: Browser; page: Page }> {
	let browser: Browser;
	const launchOptions = { headless: options?.headless };

	// biome-ignore lint/nursery/noUnnecessaryConditions: Switch statement compares truthy values
	switch (browserName) {
		case 'firefox':
			browser = await firefox.launch(launchOptions);
			break;

		case 'msedge':
			browser = await chromium.launch({
				...launchOptions,
				channel: 'msedge',
			});
			break;

		case 'webkit':
			browser = await webkit.launch(launchOptions);
			break;

		default:
			browser = await chromium.launch(launchOptions);
	}

	const profile: BrowserContextOptions | undefined = deviceProfile
		? devices[deviceProfile]
		: undefined;

	const contextOptions: BrowserContextOptions = profile ? { ...profile } : {};
	const storageState = await resolveReusableWebStorageState();
	if (storageState) {
		contextOptions.storageState = storageState;
	}

	if (options?.recordVideo) {
		const videoDir = resolve(process.cwd(), 'reports', 'videos', 'raw');
		await mkdir(videoDir, { recursive: true });

		contextOptions.recordVideo = {
			dir: videoDir,
		};
	}

	const context = await browser.newContext(contextOptions);
	const page = await context.newPage();

	return { browser, page };
}
