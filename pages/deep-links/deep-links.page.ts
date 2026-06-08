import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import type {
	DEEP_LINK_SELECTORS_NATIVE_ANDROID,
	DEEP_LINK_SELECTORS_NATIVE_IOS,
} from '#selectors/deep-links.selectors';

type DeepLinkSelectors =
	| typeof DEEP_LINK_SELECTORS_NATIVE_ANDROID
	| typeof DEEP_LINK_SELECTORS_NATIVE_IOS;

const LINK_SETTLE_TIMEOUT_MS = 5_000;

type DeepLinkDriverAdapter = DriverAdapter &
	Required<Pick<DriverAdapter, 'waitForSelector'>>;

export class DeepLinksPage {
	#driver: DeepLinkDriverAdapter;
	#selectors: DeepLinkSelectors;
	#magicLoginLink = '';
	#originalDestination = 'Discover';

	constructor(driver: DriverAdapter, selectors: DeepLinkSelectors) {
		if (!driver.waitForSelector) {
			throw new Error('DeepLinksPage requires waitForSelector support.');
		}
		this.#driver = driver as DeepLinkDriverAdapter;
		this.#selectors = selectors;
	}

	async startOutsideApp(): Promise<void> {
		if (!this.#driver.resetAppState) {
			throw new Error('DeepLinksPage requires resetAppState support.');
		}
		await this.#driver.resetAppState();
	}

	async openLink(link: string): Promise<void> {
		if (!this.#driver.goto) {
			throw new Error('Driver does not support deep-link navigation');
		}
		await this.#driver.goto(link);
		await this.#driver.waitForAppLaunch?.({
			timeoutMs: LINK_SETTLE_TIMEOUT_MS,
		});
	}

	setOriginalDestination(destination: string): void {
		this.#originalDestination = destination;
	}

	setMagicLoginLink(link: string): void {
		this.#magicLoginLink = link;
	}

	async openMagicLoginLink(): Promise<void> {
		if (!this.#magicLoginLink) {
			throw new Error('Magic login link was not requested for this scenario.');
		}
		await this.openLink(this.#magicLoginLink);
	}

	async waitForOriginalDestination(timeoutMs: number): Promise<void> {
		await this.waitForScreen(this.#originalDestination, timeoutMs);
	}

	async waitForScreen(screenName: string, timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.screen(screenName), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForContent(content: string, timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector(this.#selectors.content(content), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}
}
