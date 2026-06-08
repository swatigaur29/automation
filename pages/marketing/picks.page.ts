import { strict as assert } from 'node:assert';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import type { MARKETING_SELECTORS_WEB } from '#selectors/marketing.selectors';
import { RUNTIME } from '#support/config/runtime.config';

const DEFAULT_TIMEOUT_MS = 20_000;
const NAVIGATION_TIMEOUT_MS = 30_000;
const POPUP_TIMEOUT_MS = 10_000;
const COLUMN_ALIGNMENT_TOLERANCE_PX = 24;
const HORIZONTAL_SCROLL_TOLERANCE_PX = 1;
const SUPPORTED_BLOG_CARD_FIELDS = new Set(['Title', 'Link']);

type Selectors = typeof MARKETING_SELECTORS_WEB;
type WebAdapter = DriverAdapter;

function toAbsoluteUrl(route: string): string {
	if (/^https?:\/\//i.test(route)) return route;

	const baseUrl = RUNTIME.domain ?? 'https://www.junipersquare.com';
	return new URL(route, baseUrl).toString();
}

function isTimeoutError(error: unknown): boolean {
	return error instanceof Error && /timeout/i.test(error.message);
}

function assertWaitForURL(
	driver: DriverAdapter,
): asserts driver is DriverAdapter & {
	waitForURL: NonNullable<DriverAdapter['waitForURL']>;
} {
	assert.ok(driver.waitForURL, 'Driver must implement waitForURL');
}

function assertWaitForSelector(
	driver: DriverAdapter,
): asserts driver is DriverAdapter & {
	waitForSelector: NonNullable<DriverAdapter['waitForSelector']>;
} {
	assert.ok(driver.waitForSelector, 'Driver must implement waitForSelector');
}

function assertGoBack(
	driver: DriverAdapter,
): asserts driver is DriverAdapter & {
	goBack: NonNullable<DriverAdapter['goBack']>;
} {
	assert.ok(driver.goBack, 'Driver must implement goBack');
}

function assertGoto(driver: DriverAdapter): asserts driver is DriverAdapter & {
	goto: NonNullable<DriverAdapter['goto']>;
} {
	assert.ok(driver.goto, 'Driver must implement goto');
}

function assertIsMobileView(
	driver: DriverAdapter,
): asserts driver is DriverAdapter & {
	isMobileView: NonNullable<DriverAdapter['isMobileView']>;
} {
	assert.ok(driver.isMobileView, 'Driver must implement isMobileView');
}

function assertBoundingBox(
	driver: DriverAdapter,
): asserts driver is DriverAdapter & {
	getBoundingBox: NonNullable<DriverAdapter['getBoundingBox']>;
} {
	assert.ok(driver.getBoundingBox, 'Driver must implement getBoundingBox');
}

function assertEvaluateScript(
	driver: DriverAdapter,
): asserts driver is DriverAdapter & {
	evaluateScript: NonNullable<DriverAdapter['evaluateScript']>;
} {
	assert.ok(driver.evaluateScript, 'Driver must implement evaluateScript');
}

export class PicksPage {
	#driver: WebAdapter;
	#popupAdapter: WebAdapter | null = null;
	#selectors: Selectors;

	constructor(driver: WebAdapter, selectors: Selectors) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async visit(route: string = this.#selectors.picks.route): Promise<void> {
		assertGoto(this.#driver);

		this.#popupAdapter = null;
		const targetUrl = toAbsoluteUrl(route);
		const picksUrl = toAbsoluteUrl(this.#selectors.picks.route);
		const isPicksRoute =
			new URL(targetUrl).pathname === new URL(picksUrl).pathname;
		await this.#driver.goto(targetUrl);
		if (isPicksRoute) {
			assertWaitForURL(this.#driver);
			await this.#driver.waitForURL(
				this.#selectors.picks.urlPattern,
				NAVIGATION_TIMEOUT_MS,
			);
		}

		try {
			await this.#driver.waitForSelector?.(
				isPicksRoute
					? this.#selectors.picks.heading
					: this.#selectors.staticMarketing.pageRoot,
				{ timeout: DEFAULT_TIMEOUT_MS },
			);
		} catch (error) {
			if (!isTimeoutError(error)) throw error;
			await this.verifyUnavailableGuidanceVisible();
		}
	}

	async verifyHeadingVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.picks.heading, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async verifyHeroContentVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.picks.hero, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.waitForSelector(this.#selectors.picks.signUpCta, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async verifyRecommendedPickCardsVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.picks.pickCardCards, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.waitForSelector(this.#selectors.picks.pickCardLinks, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async verifyReviewsContentVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.picks.reviewsSection, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async verifyFaqContentVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.picks.faqSection, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.waitForSelector(this.#selectors.picks.faqItems, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async openFirstPickCard(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.picks.pickCardLink(1), {
			timeout: DEFAULT_TIMEOUT_MS,
		});

		if (this.#driver.waitForPopupAndGetAdapter) {
			try {
				this.#popupAdapter = await this.#driver.waitForPopupAndGetAdapter(
					() => this.#driver.click(this.#selectors.picks.pickCardLink(1)),
					POPUP_TIMEOUT_MS,
				);
				return;
			} catch (error) {
				if (!isTimeoutError(error)) throw error;
			}
		}

		this.#popupAdapter = null;
		await this.#driver.click(this.#selectors.picks.pickCardLink(1));
	}

	async verifyPickCardDestination(): Promise<void> {
		const destination = this.#getDestinationAdapter();
		assertWaitForURL(destination);
		await destination.waitForURL(
			/\/events\/|\/performers\/|\/teams\/|\/mlb\/|\/nba\/|\/nfl\/|\/nhl\/|\/mls\//,
			NAVIGATION_TIMEOUT_MS,
		);

		const currentUrl = destination.url?.() ?? '';
		assert.match(
			currentUrl,
			/\/events\/|\/performers\/|\/teams\/|\/mlb\/|\/nba\/|\/nfl\/|\/nhl\/|\/mls\//,
			`Expected Picks card destination URL to show event or performer context, got: ${currentUrl}`,
		);
	}

	async verifyDestinationShowsEventOrPerformerContext(): Promise<void> {
		const destination = this.#getDestinationAdapter();
		assertWaitForSelector(destination);
		await destination.waitForSelector(
			'//main//*[self::h1 or self::h2 or self::time or self::a][normalize-space()]',
			{ timeout: DEFAULT_TIMEOUT_MS },
		);
	}

	async followSignUpCallToAction(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.picks.signUpCta, {
			timeout: DEFAULT_TIMEOUT_MS,
		});

		if (this.#driver.waitForPopupAndGetAdapter) {
			try {
				this.#popupAdapter = await this.#driver.waitForPopupAndGetAdapter(
					() => this.#driver.click(this.#selectors.picks.signUpCta),
					POPUP_TIMEOUT_MS,
				);
				return;
			} catch (error) {
				if (!isTimeoutError(error)) throw error;
			}
		}

		this.#popupAdapter = null;
		await this.#driver.click(this.#selectors.picks.signUpCta);
	}

	async verifySignUpDestination(): Promise<void> {
		const destination = this.#getDestinationAdapter();
		assertWaitForURL(destination);
		await destination.waitForURL(
			/\/login|\/signup|\/sign-up|\/register|\/join|\/account/i,
			NAVIGATION_TIMEOUT_MS,
		);

		const currentUrl = destination.url?.() ?? '';
		assert.match(
			currentUrl,
			/\/login|\/signup|\/sign-up|\/register|\/join|\/account/i,
			`Expected sign-up CTA to land on an auth route, got: ${currentUrl}`,
		);
	}

	async returnToPicksPageFromBrowserBack(): Promise<void> {
		if (this.#popupAdapter) {
			await this.#driver.bringToFront?.();
			this.#popupAdapter = null;
		} else {
			assertGoBack(this.#driver);
			await this.#driver.goBack();
		}

		await this.verifyRemainsOnPicksPage();
	}

	async openFirstFaqItem(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.picks.faqItem, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(this.#selectors.picks.faqItem);
	}

	async verifyFaqAnswerVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.picks.faqAnswer, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async verifyRemainsOnPicksPage(): Promise<void> {
		if (this.#driver.waitForURL) {
			await this.#driver.waitForURL(
				this.#selectors.picks.urlPattern,
				NAVIGATION_TIMEOUT_MS,
			);
		}
		const currentUrl = this.#driver.url?.() ?? '';
		assert.match(
			currentUrl,
			this.#selectors.picks.urlPattern,
			`Expected to remain on Picks page, got: ${currentUrl}`,
		);
	}

	async verifyUnavailableGuidanceVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(
			this.#selectors.picks.unavailableGuidance,
			{
				timeout: DEFAULT_TIMEOUT_MS,
			},
		);
	}

	async verifyDiscoveryPathVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(this.#selectors.picks.discoveryCta, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	assertMobileWebViewport(): void {
		assertIsMobileView(this.#driver);
		assert.equal(
			this.#driver.isMobileView(),
			true,
			'Expected a mobile web viewport for Picks page assertions',
		);
	}

	async verifyPickCardsSingleColumn(): Promise<void> {
		assertBoundingBox(this.#driver);
		await this.verifyRecommendedPickCardsVisible();

		const firstCard = await this.#driver.getBoundingBox(
			this.#selectors.picks.pickCardCard(1),
		);
		const secondCard = await this.#driver.getBoundingBox(
			this.#selectors.picks.pickCardCard(2),
		);

		assert.ok(
			firstCard,
			'Expected first Picks card bounding box to be available',
		);
		assert.ok(
			secondCard,
			'Expected second Picks card bounding box to be available for single-column validation',
		);
		assert.ok(
			Math.abs(firstCard.x - secondCard.x) <= COLUMN_ALIGNMENT_TOLERANCE_PX,
			`Expected Picks cards to share a single-column alignment, got x=${firstCard.x} and x=${secondCard.x}`,
		);
		assert.ok(
			secondCard.y >=
				firstCard.y + firstCard.height - COLUMN_ALIGNMENT_TOLERANCE_PX,
			`Expected second Picks card to stack below the first, got y=${firstCard.y} and y=${secondCard.y}`,
		);
	}

	async verifySignUpCtaWithoutHorizontalScrolling(): Promise<void> {
		assertEvaluateScript(this.#driver);

		const selector = JSON.stringify(this.#selectors.picks.signUpCta);
		await this.#driver.evaluateScript(`
			(() => {
				const selector = ${selector};
				const doc = document;
				const result = doc.evaluate(
					selector,
					doc,
					null,
					XPathResult.FIRST_ORDERED_NODE_TYPE,
					null,
				).singleNodeValue;
				const cta = result instanceof HTMLElement ? result : null;
				if (!cta) throw new Error('Sign-up CTA was not found for overflow validation');
				const viewportWidth = doc.documentElement.clientWidth;
				const scrollWidth = doc.documentElement.scrollWidth;
				if (scrollWidth > viewportWidth + 1) {
					throw new Error(
						'Picks page requires horizontal scrolling: ' +
							String(scrollWidth) +
							' > ' +
							String(viewportWidth),
					);
				}
				const rect = cta.getBoundingClientRect();
				if (rect.left < 0 || rect.right > viewportWidth + 1) {
					throw new Error(
						'Sign-up CTA overflows viewport bounds: [' +
							String(rect.left) +
							', ' +
							String(rect.right) +
							'] vs ' +
							String(viewportWidth),
					);
				}
			})()
		`);
	}

	async verifyStaticHeadingVisible(text: string): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(
			this.#selectors.staticMarketing.heading(text),
			{ timeout: DEFAULT_TIMEOUT_MS },
		);
	}

	async verifyStaticContentVisible(text: string): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(
			this.#selectors.staticMarketing.contentBlock(text),
			{ timeout: DEFAULT_TIMEOUT_MS },
		);
	}

	async verifyStaticLinkHasValidDestination(label: string): Promise<void> {
		assertWaitForSelector(this.#driver);
		const selector = this.#selectors.staticMarketing.link(label);
		await this.#driver.waitForSelector(selector, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
		const href = await this.#driver.getElementAttribute?.(selector, 'href');
		assert.ok(href, `Expected "${label}" link to have a destination.`);
		assert.ok(
			!href.startsWith('#'),
			`Expected "${label}" link to leave the current document.`,
		);
		const resolved = new URL(
			href,
			RUNTIME.domain ?? 'https://www.junipersquare.com',
		);
		assert.ok(
			resolved.protocol === 'http:' || resolved.protocol === 'https:',
			`Expected "${label}" link to resolve to http(s), got "${href}".`,
		);
	}

	async verifyStaticCallToActionVisible(label?: string): Promise<void> {
		assertWaitForSelector(this.#driver);
		const selector = label
			? this.#selectors.staticMarketing.link(label)
			: this.#selectors.staticMarketing.callToAction;
		await this.#driver.waitForSelector(selector, {
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async verifyBlogPostCardsVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(
			this.#selectors.staticMarketing.blogCard(),
			{ timeout: DEFAULT_TIMEOUT_MS },
		);
		await this.#driver.waitForSelector(
			this.#selectors.staticMarketing.blogCardLink(),
			{ timeout: DEFAULT_TIMEOUT_MS },
		);
	}

	async verifyVisibleBlogCardsInclude(
		fields: readonly string[],
	): Promise<void> {
		await this.verifyBlogPostCardsVisible();
		for (const field of fields) {
			assert.ok(
				SUPPORTED_BLOG_CARD_FIELDS.has(field),
				`Unsupported blog card field "${field}". Supported fields: Title, Link.`,
			);
		}
		const count = await this.#driver.countElements(
			this.#selectors.staticMarketing.blogCard(),
		);
		for (let index = 1; index <= count; index += 1) {
			const cardText =
				(await this.#driver.textContent(
					this.#selectors.staticMarketing.blogCard(index),
				)) ?? '';
			if (fields.includes('Title')) {
				assert.ok(
					cardText.trim(),
					`Expected blog card ${String(index)} to include a title.`,
				);
			}
			if (fields.includes('Link')) {
				const href = await this.#driver.getElementAttribute?.(
					this.#selectors.staticMarketing.blogCardLink(index),
					'href',
				);
				assert.ok(
					href,
					`Expected blog card ${String(index)} to include a link.`,
				);
			}
		}
		assert.ok(
			count > 0,
			'Expected at least one visible blog card to validate.',
		);
	}

	async openFirstBlogPostCard(): Promise<void> {
		await this.verifyBlogPostCardsVisible();
		await this.#driver.click(this.#selectors.staticMarketing.blogCardLink(1));
	}

	async verifyBlogPostDetailVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(
			this.#selectors.staticMarketing.heading(),
			{ timeout: DEFAULT_TIMEOUT_MS },
		);
	}

	async verifyBlogPostArticleBodyVisible(): Promise<void> {
		assertWaitForSelector(this.#driver);
		await this.#driver.waitForSelector(
			this.#selectors.staticMarketing.articleBody,
			{ timeout: DEFAULT_TIMEOUT_MS },
		);
	}

	verifyCurrentPathStartsWith(pathPrefix: string): void {
		const currentUrl = this.#driver.url?.() ?? '';
		assert.ok(currentUrl, `Expected a valid current URL, got "${currentUrl}".`);
		const path = new URL(currentUrl).pathname;
		assert.ok(
			path.startsWith(pathPrefix),
			`Expected current path to start with "${pathPrefix}", got "${path}".`,
		);
	}

	async verifyStaticContentSingleColumn(): Promise<void> {
		assertBoundingBox(this.#driver);
		const first = await this.#driver.getBoundingBox(
			this.#selectors.staticMarketing.heading(),
		);
		const cta = await this.#driver.getBoundingBox(
			this.#selectors.staticMarketing.callToAction,
		);
		assert.ok(first, 'Expected static page heading bounding box.');
		assert.ok(cta, 'Expected static page CTA bounding box.');
		assert.ok(
			Math.abs(first.x - cta.x) <= COLUMN_ALIGNMENT_TOLERANCE_PX,
			'Expected static marketing content to align in one mobile column.',
		);
	}

	async verifyStaticPageAvoidsHorizontalScrolling(): Promise<void> {
		assertEvaluateScript(this.#driver);
		await this.#driver.evaluateScript(`
			(() => {
				const root = document.documentElement;
				if (root.scrollWidth > window.innerWidth + ${HORIZONTAL_SCROLL_TOLERANCE_PX}) {
					throw new Error(
						'Static marketing page requires horizontal scrolling: ' +
							String(root.scrollWidth) +
							' > ' +
							String(window.innerWidth),
					);
				}
			})()
		`);
	}

	#getDestinationAdapter(): WebAdapter {
		return this.#popupAdapter ?? this.#driver;
	}
}
