// cspell:disable
import { strict as assert } from 'node:assert';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { hasPropertyOfType } from '#drivers/ui/ui.utils';
import type { SITEMAP_SELECTORS_WEB } from '#selectors/sitemap.selectors';
import { RUNTIME } from '#support/config/runtime.config';

const DEFAULT_TIMEOUT_MS = 20_000;
const NAVIGATION_TIMEOUT_MS = 30_000;
const NO_DATA_BLOCKER =
	'Automation blocker: HTML sitemap no-data coverage needs a deterministic product hook or fixture path. The current web automation stack cannot induce that state without faking product behavior.';

const SECTION_PATHS = {
	matchups: '/html-sitemap/matchups',
	metros: '/html-sitemap/metros',
	performers: '/html-sitemap/performers',
	venues: '/html-sitemap/venues',
} as const;

type SectionName = keyof typeof SECTION_PATHS;
type Selectors = typeof SITEMAP_SELECTORS_WEB;

function isSectionName(value: string): value is SectionName {
	return value in SECTION_PATHS;
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class SitemapPage {
	#driver: DriverAdapter;
	#selectors: Selectors;
	#lastMoreTicketsHref: string | null = null;

	constructor(driver: DriverAdapter, selectors: Selectors) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async openHtmlSitemapIndex(): Promise<void> {
		await this.#gotoPath('/html-sitemap');
	}

	async openHtmlSitemapPage(section: string): Promise<void> {
		await this.#gotoPath(this.#sectionPath(section));
	}

	async openCategorySitemap(section: string, category: string): Promise<void> {
		await this.#gotoPath(`${this.#sectionPath(section)}/${category}`);
	}

	async openUnknownHtmlSitemapRoute(): Promise<void> {
		await this.#gotoPath('/html-sitemap/unknown-route');
	}

	openHtmlSitemapIndexWithNoData(): Promise<void> {
		return Promise.reject(new Error(NO_DATA_BLOCKER));
	}

	simulateNoSitemapDataResponse(): Promise<void> {
		return Promise.reject(new Error(NO_DATA_BLOCKER));
	}

	async waitForSitemapIndexToLoad(): Promise<void> {
		await this.#waitForSitemapPage();
	}

	async waitForSitemapSectionToLoad(): Promise<void> {
		await this.#waitForSitemapPage();
	}

	async waitForCategorySitemapToLoad(): Promise<void> {
		await this.#waitForSitemapPage();
	}

	async waitForPageToLoad(): Promise<void> {
		await this.#waitForSitemapPage();
	}

	async assertHeadingVisible(heading: string): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.page.heading(heading))
			.toBeVisible({
				timeout: DEFAULT_TIMEOUT_MS,
			});
	}

	async assertPerformerCategorySectionsVisible(): Promise<void> {
		const count = await this.#driver.countElements(
			this.#selectors.index.performerCategorySections,
		);
		this.#driver.expect().toBeGreaterThan(count, 0);
	}

	async assertSectionVisible(sectionHeading: string): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.page.section(sectionHeading))
			.toBeVisible({
				timeout: DEFAULT_TIMEOUT_MS,
			});
	}

	async assertSitemapLinksForCoreSections(): Promise<void> {
		const hrefs = await this.#collectHrefs(this.#selectors.index.sitemapLinks);
		for (const path of Object.values(SECTION_PATHS)) {
			assert.ok(
				hrefs.some((href) => this.#toPathname(href) === path),
				`Expected HTML sitemap index to include link for "${path}", found: ${hrefs.join(', ')}`,
			);
		}
	}

	async assertSitemapUrlsNavigationVisible(): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.urlNavigation.container)
			.toBeVisible({
				timeout: DEFAULT_TIMEOUT_MS,
			});
		const count = await this.#driver.countElements(
			this.#selectors.urlNavigation.links,
		);
		this.#driver.expect().toBeGreaterThan(count, 0);
	}

	async assertEachSitemapUrlPointsToInternalAppRoute(): Promise<void> {
		const hrefs = await this.#collectHrefs(this.#selectors.urlNavigation.links);
		for (const href of hrefs) {
			assert.ok(
				this.#isInternalAppRoute(href),
				`Expected sitemap URL to point to an internal the app route, got "${href}"`,
			);
		}
	}

	async assertEachSitemapUrlBelongsToCategory(category: string): Promise<void> {
		const hrefs = await this.#collectHrefs(this.#selectors.urlNavigation.links);
		const normalizedCategory = category.trim().toLowerCase();
		for (const href of hrefs) {
			assert.ok(
				href.toLowerCase().includes(normalizedCategory),
				`Expected sitemap URL to belong to category "${category}", got "${href}"`,
			);
		}
	}

	async ensurePerformerCategoryWithMoreTicketsExists(): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.index.moreTicketsLinkForPerformerCategory)
			.toBeVisible({ timeout: DEFAULT_TIMEOUT_MS });
	}

	async followMoreTicketsLinkForPerformerCategory(): Promise<void> {
		this.#lastMoreTicketsHref = await this.#getRequiredHref(
			this.#selectors.index.moreTicketsLinkForPerformerCategory,
		);
		await this.#driver.click(
			this.#selectors.index.moreTicketsLinkForPerformerCategory,
		);
		await this.#waitForExpectedUrl(this.#lastMoreTicketsHref);
	}

	async assertMatchingPerformerCategorySitemapPageAppears(): Promise<void> {
		assert.ok(
			this.#lastMoreTicketsHref,
			'No performer category "More" link has been followed in this scenario.',
		);
		const currentUrl = this.#requireCurrentUrl();
		assert.ok(
			currentUrl.includes(this.#lastMoreTicketsHref),
			`Expected current URL "${currentUrl}" to include "${this.#lastMoreTicketsHref}"`,
		);
		await this.assertSitemapUrlsNavigationVisible();
	}

	async assertAdditionalPerformerLinksForCategory(): Promise<void> {
		const count = await this.#driver.countElements(
			this.#selectors.urlNavigation.links,
		);
		this.#driver.expect().toBeGreaterThan(count, 1);
	}

	async ensureVenueLinksExistOnIndex(): Promise<void> {
		const count = await this.#driver.countElements(
			this.#selectors.index.venueLinks,
		);
		this.#driver.expect().toBeGreaterThan(count, 0);
	}

	async followMoreVenuesLink(): Promise<void> {
		await this.#driver.click(this.#selectors.index.moreVenuesLink);
		await this.#waitForExpectedUrl(SECTION_PATHS.venues);
	}

	async assertVenueLinksInSitemapUrlsNavigation(): Promise<void> {
		await this.#assertNavigationContainsHrefFragment('/venues/');
	}

	async ensureCityLinksExistOnIndex(): Promise<void> {
		const count = await this.#driver.countElements(
			this.#selectors.index.cityLinks,
		);
		this.#driver.expect().toBeGreaterThan(count, 0);
	}

	async followMoreCitiesLink(): Promise<void> {
		await this.#driver.click(this.#selectors.index.moreCitiesLink);
		await this.#waitForExpectedUrl(SECTION_PATHS.metros);
	}

	async assertCityLinksInSitemapUrlsNavigation(): Promise<void> {
		await this.#assertNavigationContainsSomeHrefFragment([
			'/metros/',
			'/cities/',
		]);
	}

	async assertPageHidesUnavailableSections(): Promise<void> {
		const count = await this.#driver.countElements(
			this.#selectors.index.unavailableSections,
		);
		assert.equal(
			count,
			0,
			'Expected sitemap page to hide unavailable sections instead of rendering empty containers.',
		);
	}

	async assertPageRemainsReadableWithoutEmptyLists(): Promise<void> {
		const emptyListCount = await this.#driver.countElements(
			this.#selectors.index.emptyLists,
		);
		assert.equal(
			emptyListCount,
			0,
			'Expected sitemap page to avoid rendering empty sitemap lists.',
		);
	}

	async assertGlobalHeaderVisible(): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.globalHeader)
			.toBeVisible({
				timeout: DEFAULT_TIMEOUT_MS,
			});
	}

	async assertGlobalFooterVisible(): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.globalFooter)
			.toBeVisible({
				timeout: DEFAULT_TIMEOUT_MS,
			});
	}

	async assertAppDiscoveryRecoveryLinkVisible(): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.discoveryLink)
			.toBeVisible({
				timeout: DEFAULT_TIMEOUT_MS,
			});
	}

	async assertNotFoundHeadingAndRecoveryCta(
		heading: string,
		recoveryCta: string,
	): Promise<void> {
		await this.#driver
			.expect()
			.element(this.#selectors.notFound.heading(heading))
			.toBeVisible({
				timeout: DEFAULT_TIMEOUT_MS,
			});
		await this.#driver
			.expect()
			.element(this.#selectors.notFound.recoveryCta(recoveryCta))
			.toBeVisible({
				timeout: DEFAULT_TIMEOUT_MS,
			});
	}

	async assertPerformerLinksInSitemapUrlsNavigation(): Promise<void> {
		await this.#assertNavigationContainsSomeHrefFragment([
			'/performers/',
			'/teams/',
			'/artists/',
		]);
	}

	async assertMoreLinkNavigation(linkText: string): Promise<void> {
		const selector = this.#selectors.urlNavigation.linkByText(linkText);
		await this.#driver.expect().element(selector).toBeVisible({
			timeout: DEFAULT_TIMEOUT_MS,
		});
		const href = await this.#getRequiredHref(selector);
		await this.#driver.click(selector);
		await this.#waitForExpectedUrl(href);
	}

	async #gotoPath(path: string): Promise<void> {
		const domain = this.#baseUrl();
		if (!hasPropertyOfType(this.#driver, 'goto', 'function')) {
			throw new Error(
				`Driver must implement goto for web navigation. Cannot navigate to ${domain}${path}.`,
			);
		}

		await this.#driver.goto(`${domain}${path}`);
		await this.#waitForSitemapPage();
	}

	async #waitForSitemapPage(): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.page.mainHeading, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.waitForLoadState?.('domcontentloaded', {
			timeout: NAVIGATION_TIMEOUT_MS,
		});
	}

	async #waitForExpectedUrl(pathOrHref: string): Promise<void> {
		const pattern = pathOrHref.startsWith('http')
			? pathOrHref
			: `${this.#baseUrl()}${pathOrHref}`;
		if (hasPropertyOfType(this.#driver, 'waitForURL', 'function')) {
			await this.#driver.waitForURL(
				new RegExp(escapeRegExp(pattern)),
				NAVIGATION_TIMEOUT_MS,
			);
			return;
		}

		const currentUrl = this.#requireCurrentUrl();
		assert.ok(
			currentUrl.includes(pattern),
			`Expected current URL "${currentUrl}" to include "${pattern}"`,
		);
	}

	async #assertNavigationContainsHrefFragment(fragment: string): Promise<void> {
		await this.#assertNavigationContainsSomeHrefFragment([fragment]);
	}

	async #assertNavigationContainsSomeHrefFragment(
		fragments: readonly string[],
	): Promise<void> {
		const hrefs = await this.#collectHrefs(this.#selectors.urlNavigation.links);
		const matchingHref = hrefs.find((href) =>
			fragments.some((fragment) => href.includes(fragment)),
		);
		assert.ok(
			matchingHref,
			`Expected sitemap navigation to include href containing one of "${fragments.join(', ')}", found: ${hrefs.join(', ')}`,
		);
	}

	async #collectHrefs(selector: string): Promise<string[]> {
		const count = await this.#driver.countElements(selector);
		const hrefs: string[] = [];
		for (let index = 1; index <= count; index++) {
			const href = await this.#driver.getElementAttribute?.(
				`(${selector})[${index}]`,
				'href',
			);
			if (href) {
				hrefs.push(href);
			}
		}
		return hrefs;
	}

	async #getRequiredHref(selector: string): Promise<string> {
		const href = await this.#driver.getElementAttribute?.(selector, 'href');
		if (!href) {
			throw new Error(
				`Expected selector "${selector}" to expose an href attribute.`,
			);
		}
		return href;
	}

	#requireCurrentUrl(): string {
		if (!hasPropertyOfType(this.#driver, 'url', 'function')) {
			throw new Error(
				'Driver must implement url() for sitemap URL assertions.',
			);
		}
		return this.#driver.url();
	}

	#baseUrl(): string {
		return (RUNTIME.domain ?? 'https://www.junipersquare.com').replace(
			/\/$/,
			'',
		);
	}

	#sectionPath(section: string): string {
		if (!isSectionName(section)) {
			throw new Error(`Unsupported sitemap section "${section}"`);
		}
		return SECTION_PATHS[section];
	}

	#isInternalAppRoute(href: string): boolean {
		if (href.startsWith('/')) return true;
		return href.startsWith(`${this.#baseUrl()}/`);
	}

	#toPathname(href: string): string {
		try {
			return new URL(href, `${this.#baseUrl()}/`).pathname;
		} catch {
			return href;
		}
	}
}
// cspell:enable
