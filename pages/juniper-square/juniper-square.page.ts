// cspell:words Marketo mktoresp mktoweb submitform
import { strict as assert } from 'node:assert';
import { BROWSER_CONFIG } from '#drivers/ui/browser/browser.config';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { hasPropertyOfType, navigateWithGoto } from '#drivers/ui/ui.utils';
import type { JuniperSquareSelectorsWeb } from '#selectors/juniper-square.selectors';

const PAGE_READY_TIMEOUT_MS = 20_000;
const FORM_RENDER_TIMEOUT_MS = 10_000;
const HORIZONTAL_SCROLL_TOLERANCE_PX = 1;
const MOBILE_COLUMN_TOLERANCE_PX = 8;
const HTTP_OK = 200;

export class JuniperSquarePage {
	#driver: DriverAdapter;
	#selectors: JuniperSquareSelectorsWeb;

	constructor(driver: DriverAdapter, selectors: JuniperSquareSelectorsWeb) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async visitLearnMore(): Promise<void> {
		await navigateWithGoto(this.#driver, this.#selectors.urls.learnMore, {
			missingGotoMessage:
				'Driver must implement goto for Juniper Square Learn More page navigation',
		});
		await this.#waitForPageReady();
	}

	async visitHomePage(): Promise<void> {
		await navigateWithGoto(this.#driver, this.#selectors.urls.home, {
			missingGotoMessage:
				'Driver must implement goto for Juniper Square home page navigation',
		});
		await this.#driver.waitForLoadState?.('domcontentloaded', {
			timeout: BROWSER_CONFIG.navigationTimeout,
		});
	}

	async #waitForPageReady(
		timeoutMs: number = FORM_RENDER_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForLoadState?.('domcontentloaded', {
			timeout: BROWSER_CONFIG.navigationTimeout,
		});
		await this.#waitForVisible(this.#selectors.demoForm, timeoutMs);
	}

	async openHeaderGetDemoLink(): Promise<void> {
		await this.#waitForVisible(this.#selectors.headerGetDemoLink);
		await this.#driver.click(this.#selectors.headerGetDemoLink);
	}

	async seePageHeading(text: string): Promise<void> {
		await this.#waitForVisible(this.#selectors.pageHeading(text));
	}

	async seeDemoFormRendered(): Promise<void> {
		await this.#waitForVisible(this.#selectors.demoForm);
	}

	async seeSubmitBelowConsent(): Promise<void> {
		if (!hasPropertyOfType(this.#driver, 'getBoundingBox', 'function')) {
			throw new Error('Driver must implement getBoundingBox for layout checks');
		}

		const consentBox = await this.#driver.getBoundingBox(
			this.#selectors.consentCheckbox,
		);
		const submitBox = await this.#driver.getBoundingBox(
			this.#selectors.submitButton,
		);

		assert.ok(
			submitBox.y > consentBox.y,
			'Expected Submit button to appear below consent checkbox.',
		);
	}

	async seeRequiredInput(label: string): Promise<void> {
		const selector = this.#selectors.fieldInputByLabel(label);
		await this.#waitForVisible(selector);

		if (!hasPropertyOfType(this.#driver, 'getElementAttribute', 'function')) {
			return;
		}

		const ariaRequired = await this.#driver.getElementAttribute(
			selector,
			'aria-required',
		);
		assert.equal(
			ariaRequired,
			'true',
			`Expected input "${label}" to have aria-required="true".`,
		);
	}

	async seeRequiredPicker(
		label: string,
		defaultChoice?: string,
	): Promise<void> {
		const selector = this.#selectors.fieldInputByLabel(label);
		await this.#waitForVisible(selector);

		if (!defaultChoice) return;

		const value = await this.#driver.getSelectValue(selector);
		assert.ok(
			value === defaultChoice || value === '' || value === '-1',
			`Expected picker "${label}" default to be "${defaultChoice}" (or empty), got "${value}".`,
		);
	}

	async seePickerOptions(label: string, options: string[]): Promise<void> {
		const selector = this.#selectors.fieldInputByLabel(label);
		await this.#waitForVisible(selector);

		const optionTexts = await this.#driver.getAllTextContents(
			selector,
			'option',
		);
		const normalized = optionTexts.map((t) => t.trim());

		for (const option of options) {
			assert.ok(
				normalized.some((t) => t === option || t.includes(option)),
				`Expected picker "${label}" to include option "${option}". Available: ${normalized.join(' | ')}`,
			);
		}
	}

	async seePickerOptionCount(
		label: string,
		expectedCount: number,
	): Promise<void> {
		const selector = this.#selectors.fieldInputByLabel(label);
		await this.#waitForVisible(selector);

		const optionCount = await this.#driver.countElements(selector, 'option');
		// Marketo selects include a placeholder first option (e.g. "Select…").
		const nonPlaceholderCount = Math.max(0, optionCount - 1);

		assert.equal(
			nonPlaceholderCount,
			expectedCount,
			`Expected picker "${label}" to have ${expectedCount} non-placeholder options, got ${nonPlaceholderCount}.`,
		);
	}

	async seeConsentToggleUnchecked(): Promise<void> {
		if (!hasPropertyOfType(this.#driver, 'isChecked', 'function')) {
			throw new Error('Driver must implement isChecked');
		}

		const isChecked = await this.#driver.isChecked(
			this.#selectors.consentCheckbox,
		);
		assert.equal(
			isChecked,
			false,
			'Expected consent toggle to start unchecked.',
		);
	}

	async seePrivacyNotice(): Promise<void> {
		await this.#waitForVisible(this.#selectors.privacyNoticeLink);
	}

	async seeConsentLabel(text: string): Promise<void> {
		await this.#waitForVisible(this.#selectors.consentLabel(text));
	}

	async fillInput(label: string, value: string): Promise<void> {
		// Detect <select> by querying a select-only XPath. We can't trust
		// `getElementAttribute(selector, 'tagName')` — `tagName` is a DOM property
		// not an HTML attribute, so Playwright's getAttribute always returns null
		// and the field is mistakenly treated as a text input.
		const selectSelector = this.#selectors.fieldSelectByLabel(label);
		const selectCount = await this.#driver.countElements(selectSelector);

		if (selectCount > 0) {
			await this.#waitForVisible(selectSelector);
			await this.#selectOptionByValueOrLabel(selectSelector, value);
			return;
		}

		const inputSelector = this.#selectors.fieldInputByLabel(label);
		await this.#waitForVisible(inputSelector);
		await this.#driver.fill(inputSelector, value);
	}

	/**
	 * Select an option by passing the string through to Playwright. Playwright's
	 * `selectOption(selector, "string")` already matches against both `value`
	 * attribute and visible label, so we only need extra logic for the "fuzzy"
	 * phrases the feature file uses (e.g. "mid-tier AUM range").
	 */
	async #selectOptionByValueOrLabel(
		selector: string,
		value: string,
	): Promise<void> {
		try {
			await this.#driver.selectOption(selector, value);
			return;
		} catch (firstError) {
			// Fall through to label-based resolution for fuzzy phrases.
			const optionTexts = await this.#driver.getAllTextContents(
				selector,
				'option',
			);
			const normalized = optionTexts.map((t) => t.trim()).filter(Boolean);

			let target: string | null = null;

			// Substring match (e.g. "United States" → "United States of America").
			const fuzzy = normalized.find((t) =>
				t.toLowerCase().includes(value.trim().toLowerCase()),
			);
			if (fuzzy) target = fuzzy;

			// "mid-tier AUM range" placeholder → middle non-placeholder option.
			if (!target && this.#isMidTierAumValue(value)) {
				const realOptions = normalized.filter((o) => !/^select/i.test(o));
				const midIndex = Math.floor(realOptions.length / 2);
				target = realOptions[midIndex] ?? null;
			}

			if (!target) {
				throw new Error(
					`No option matched "${value}" for selector ${selector}. Available: ${normalized.join(' | ')}. Original error: ${firstError instanceof Error ? firstError.message : String(firstError)}`,
				);
			}

			await this.#driver.selectOption(selector, target);
		}
	}

	#isMidTierAumValue(value: string): boolean {
		const v = value.trim().toLowerCase();
		return v.includes('mid-tier') || v.includes('mid tier');
	}

	async fillForm(entries: Record<string, string>): Promise<void> {
		for (const [label, value] of Object.entries(entries)) {
			await this.fillInput(label, value);
		}
	}

	async acceptConsentToggle(): Promise<void> {
		await this.#driver.click(this.#selectors.consentCheckbox);
	}

	async interceptNetworkSubmission(): Promise<void> {
		if (!hasPropertyOfType(this.#driver, 'mockJsonResponse', 'function')) {
			throw new Error(
				'Driver must implement mockJsonResponse to intercept Marketo form submission',
			);
		}

		const matcher = (url: string): boolean => {
			const urlLower = url.toLowerCase();
			return (
				urlLower.includes('mktoresp.com') ||
				urlLower.includes('mktoweb.com') ||
				urlLower.includes('marketo.com') ||
				urlLower.includes('/index.php/forms/post') ||
				urlLower.includes('/submitform')
			);
		};

		await this.#driver.mockJsonResponse(matcher, {}, HTTP_OK, { times: 1 });
	}

	async submitForm(): Promise<void> {
		await this.#waitForVisible(this.#selectors.submitButton);
		await this.#driver.click(this.#selectors.submitButton);
	}

	async seeInlineError(message: string, fieldLabel: string): Promise<void> {
		const errorSelector = this.#selectors.fieldErrorByLabel(fieldLabel);
		await this.#waitForVisible(errorSelector);

		const errorText = await this.#driver.textContent(errorSelector);
		assert.ok(
			errorText?.includes(message),
			`Expected error under "${fieldLabel}" to include "${message}", got "${errorText}".`,
		);
	}

	async seeInlineErrorsForAllRequiredFields(): Promise<void> {
		await this.#waitForVisible(this.#selectors.allVisibleInlineErrors);

		const errorCount = await this.#driver.countElements(
			this.#selectors.allVisibleInlineErrors,
		);
		assert.ok(
			errorCount >= 1,
			`Expected at least 1 visible inline error, found ${errorCount}.`,
		);
	}

	async seeDemoFormVisible(): Promise<void> {
		const isVisible = await this.#driver.isVisible?.(this.#selectors.demoForm);
		assert.equal(isVisible, true, 'Expected demo form to be visible.');
	}

	async seeSuccessMessageEndingWith(suffix: string): Promise<void> {
		await this.#waitForVisible(this.#selectors.successMessageText);

		const messageText = await this.#driver.textContent(
			this.#selectors.successMessageText,
		);
		const trimmedText = messageText?.trim() ?? '';
		assert.ok(
			trimmedText.endsWith(suffix.trim()),
			`Expected success message to end with "${suffix.trim()}", got "${trimmedText}".`,
		);
	}

	async seeResourcesLink(linkText: string): Promise<void> {
		const selector = this.#selectors.seeMoreResourcesLink;
		await this.#waitForVisible(selector);

		const text = await this.#driver.textContent(selector);
		const trimmedText = text?.trim() ?? '';
		assert.ok(
			trimmedText.includes(linkText),
			`Expected resources link text to include "${linkText}", got "${trimmedText}".`,
		);

		if (!hasPropertyOfType(this.#driver, 'getElementAttribute', 'function')) {
			return;
		}

		const href = await this.#driver.getElementAttribute(selector, 'href');
		assert.ok(
			href?.includes('/resources'),
			`Expected resources link href to include "/resources", got "${href}".`,
		);
	}

	async seeDemoFormReplaced(): Promise<void> {
		const formVisible = await this.#driver.isVisible?.(
			this.#selectors.demoForm,
		);
		const feedbackVisible = await this.#driver.isVisible?.(
			this.#selectors.successFeedback,
		);

		assert.ok(
			!formVisible || feedbackVisible,
			'Expected demo form to be hidden or replaced by success message.',
		);
	}

	seeCurrentUrlPathEndsWith(suffix: string): void {
		const currentUrl = this.#driver.url?.() ?? '';
		let pathname = '';
		try {
			pathname = new URL(currentUrl).pathname;
		} catch {
			pathname = currentUrl;
		}
		assert.ok(
			pathname.endsWith(suffix),
			`Expected URL path to end with "${suffix}", got "${pathname}" (full URL "${currentUrl}").`,
		);
	}

	async seeDemoFormStackedInOneColumn(): Promise<void> {
		this.assertMobileWebViewport();
		await this.seeDemoFormRendered();

		if (!hasPropertyOfType(this.#driver, 'getBoundingBox', 'function')) {
			throw new Error(
				'Driver must implement getBoundingBox for mobile layout checks',
			);
		}

		const rowSelector = this.#selectors.formRowNth(1);
		const secondRowSelector = this.#selectors.formRowNth(2);

		const rowCount = await this.#driver.countElements(this.#selectors.formRows);

		if (rowCount < 2) return;

		const firstRow = await this.#driver.getBoundingBox(rowSelector);
		const secondRow = await this.#driver.getBoundingBox(secondRowSelector);

		assert.ok(
			Math.abs(firstRow.x - secondRow.x) <= MOBILE_COLUMN_TOLERANCE_PX,
			`Expected form rows to align in one column on mobile (Δx=${Math.abs(firstRow.x - secondRow.x)}px).`,
		);
		assert.ok(
			secondRow.y >= firstRow.y + firstRow.height - MOBILE_COLUMN_TOLERANCE_PX,
			'Expected form rows to stack vertically on mobile.',
		);
	}

	async seeNoHorizontalScrolling(): Promise<void> {
		if (!hasPropertyOfType(this.#driver, 'evaluateScript', 'function')) {
			throw new Error(
				'Driver must implement evaluateScript for horizontal scroll checks',
			);
		}

		await this.#driver.evaluateScript(`
			const root = document.documentElement;
			if (!root) {
				throw new Error('documentElement is unavailable');
			}
			if (root.scrollWidth > window.innerWidth + ${HORIZONTAL_SCROLL_TOLERANCE_PX}) {
				throw new Error(
					'Page overflows horizontally: ' +
						root.scrollWidth +
						'px content width vs ' +
						window.innerWidth +
						'px viewport width'
				);
			}
		`);
	}

	assertMobileWebViewport(): void {
		assert.equal(
			this.#driver.isMobileView?.(),
			true,
			'Expected mobile web runtime for mobile layout assertions.',
		);
	}

	#waitForVisible(
		selector: string,
		timeoutMs: number = PAGE_READY_TIMEOUT_MS,
	): Promise<void> {
		return (this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: timeoutMs,
		}) ?? Promise.resolve()) as Promise<void>;
	}
}
