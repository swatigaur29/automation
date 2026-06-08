import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import type { AskSelectorsNative } from '#selectors/ask.selectors';

const DEFAULT_WAIT_MS = 10_000;
const TAB_LABELS = ['Ask', 'Discover'] as const;

type AskTabLabel = (typeof TAB_LABELS)[number];

export class AskPage {
	#driver: DriverAdapter;
	#selectors: AskSelectorsNative;

	constructor(driver: DriverAdapter, selectors: AskSelectorsNative) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async pressTab(label: string): Promise<void> {
		const tab = this.#toSupportedTab(label);
		const selector = this.#selectors.tabBar.tab(tab);
		await this.#driver.waitForSelector?.(selector, {
			timeout: DEFAULT_WAIT_MS,
		});
		await this.#driver.click(selector);
	}

	async waitForTab(label: string, timeoutMs = DEFAULT_WAIT_MS): Promise<void> {
		const tab = this.#toSupportedTab(label);
		await this.#driver.waitForSelector?.(this.#selectors.tabBar.tab(tab), {
			timeout: timeoutMs,
		});
	}

	async waitForScreen(timeoutMs = DEFAULT_WAIT_MS): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.screen.container, {
			timeout: timeoutMs,
		});
	}

	async waitForActiveTab(
		label: string,
		timeoutMs = DEFAULT_WAIT_MS,
	): Promise<void> {
		const tab = this.#toSupportedTab(label);
		await this.#driver.waitForSelector?.(
			this.#selectors.tabBar.activeTab(tab),
			{ timeout: timeoutMs },
		);
	}

	#toSupportedTab(label: string): AskTabLabel {
		const match = TAB_LABELS.find((tab) => tab === label);
		if (!match) {
			throw new Error(`Unsupported Ask tab navigation label: ${label}`);
		}
		return match;
	}
}
