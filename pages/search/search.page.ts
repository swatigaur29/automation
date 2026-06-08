import { strict as assert } from 'node:assert';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { hasPropertyOfType } from '#drivers/ui/ui.utils';
import type {
	SEARCH_SELECTORS_NATIVE,
	SEARCH_SELECTORS_WEB,
} from '#selectors/search.selectors';
import { RUNTIME } from '#support/config/runtime.config';

const PAGE_LOAD_WAIT_TIME = 10_000;
const DEFAULT_SEARCH_TIMEOUT = 1_000;
const POLL_INTERVAL = 200;
const CONDITION_POLL_INTERVAL = 100;

// cspell:ignoreWords knicks,mlblad,mlbsfg,nbanyk,parkingsfg
const PAGE_URL_MAP: Record<string, string> = {
	about_company_page: '/company',
	company_blog_page: '/blog',
	company_careers_page: '/careers',
	company_press_page: '/press',
	company_promo_codes_page: '/promo-codes',
	company_support_page: '/support',
	company_why_myapp_page: '/why-myapp',
	home_page: '',
	listing_detail_page:
		// biome-ignore lint/security/noSecrets: Non-sensitive fixture URL used for test routing.
		'/nba-basketball/rockets-at-knicks-tickets/2-21-2026-new-york-ny-madison-square-garden/events/689e7dc7e62e1ebbe05f652f',
	listing_page:
		// biome-ignore lint/security/noSecrets: Non-sensitive fixture URL used for test routing.
		'/nba-basketball/rockets-at-knicks-tickets/2-21-2026-new-york-ny-madison-square-garden/events/689e7dc7e62e1ebbe05f652f',
	performer_category_page: '/concerts',
	performer_schedule_page: '/new-york-knicks-tickets/performers/nbanyk',
	policies_myapp_guarantee_page: '/myapp-guarantee',
	policies_price_guarantee_page: '/price-guarantee',
	policies_registered_brokers_page: '/registered-brokers',
	policies_share_codes_page: '/share-codes',
};

const PERFORMER_CATEGORY_URL_MAP: Record<string, string> = {
	concerts: '/concerts',
	music: '/concerts',
	sports: '/sports',
};

const MATCHUP_PERFORMER_PATH =
	'/dodgers-giants-tickets/performers/mlblad/mlbsfg';

type Selectors = typeof SEARCH_SELECTORS_NATIVE | typeof SEARCH_SELECTORS_WEB;

export class SearchPage {
	#driver: DriverAdapter;
	#selectors: Selectors;

	constructor(driver: DriverAdapter, selectors: Selectors) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async navigateToPage(pageName: string) {
		const path = PAGE_URL_MAP[pageName];
		if (path === undefined) {
			throw new Error(`Unknown page mapping for "${pageName}"`);
		}

		const baseUrl = this.#getBaseUrl();
		const target = `${baseUrl}${path}`;

		if (!hasPropertyOfType(this.#driver, 'goto', 'function')) {
			throw new Error('Driver must implement goto for web navigation.');
		}

		await this.#driver.goto(target);
		await this.#waitForVisible(
			this.#selectors.searchBar.input,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async navigateToEntityPage(entityName: string) {
		const baseUrl = this.#getBaseUrl();
		const target = `${baseUrl}/${this.#toSlug(entityName)}`;

		if (!hasPropertyOfType(this.#driver, 'goto', 'function')) {
			throw new Error('Driver must implement goto for web navigation.');
		}

		await this.#driver.goto(target);
		await this.#waitForVisible(
			this.#selectors.searchBar.input,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async navigateToPerformerCategoryPage(categoryName: string) {
		const path = PERFORMER_CATEGORY_URL_MAP[this.#toSlug(categoryName)];
		if (path === undefined) {
			throw new Error(`Unknown performer category "${categoryName}"`);
		}

		await this.navigateToPath(path);
	}

	async navigateToGenrePerformerPage(genreName: string) {
		await this.navigateToPerformerCategoryPage(genreName);
	}

	async navigateToPerformerPage(path: string) {
		await this.navigateToPath(path);
	}

	async navigateToMatchupPerformerPage() {
		await this.navigateToPath(MATCHUP_PERFORMER_PATH);
	}

	async mockPerformerEventsUnavailable() {
		const mockJsonResponse = this.#driver.mockJsonResponse?.bind(this.#driver);
		assert.ok(
			mockJsonResponse,
			'Performer no-inventory coverage requires a web adapter that can mock API responses.',
		);

		await mockJsonResponse(
			(url) => {
				const requestUrl = new URL(url);
				return (
					requestUrl.pathname.endsWith('/v1/events') &&
					requestUrl.searchParams.has('performer_slug')
				);
			},
			{ events: [], more: false, page: 1, per_page: 200 },
		);
	}

	async navigateToRoute(path: string) {
		await this.navigateToPath(path);
	}

	async navigateToPath(path: string) {
		const baseUrl = this.#getBaseUrl();
		const target = path.startsWith('http') ? path : `${baseUrl}${path}`;

		if (!hasPropertyOfType(this.#driver, 'goto', 'function')) {
			throw new Error('Driver must implement goto for web navigation.');
		}

		await this.#driver.goto(target);
		await this.#driver.waitForLoadState?.('domcontentloaded', {
			timeout: PAGE_LOAD_WAIT_TIME,
		});
		await this.#waitForVisible(
			this.#selectors.page.mainHeading,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyOnPage(
		pageName: string,
		timeoutMs: number = PAGE_LOAD_WAIT_TIME,
	) {
		const path = PAGE_URL_MAP[pageName];
		const baseUrl = this.#getBaseUrl();
		if (path !== undefined) {
			const expected = `${baseUrl}${path}`;
			await this.#waitForUrlContains(expected, timeoutMs);
			return;
		}

		const slug = this.#toSlug(pageName);
		await this.#waitForUrlContains(`/${slug}`, timeoutMs);
	}

	async verifyOnSchedulePage(
		teamName: string,
		timeoutMs: number = PAGE_LOAD_WAIT_TIME,
	) {
		const slug = this.#toSlug(teamName);
		await this.#waitForUrlContains(`/${slug}`, timeoutMs);
	}

	async verifySearchBarVisible(placeholderText?: string) {
		const selector = placeholderText
			? `//input[@placeholder="${placeholderText}"]`
			: this.#selectors.searchBar.input;

		await this.#waitForVisible(selector, PAGE_LOAD_WAIT_TIME);

		if (hasPropertyOfType(this.#driver, 'isVisibleSelector', 'function')) {
			const isVisible = await this.#driver.isVisibleSelector(selector);
			assert.ok(isVisible, 'Expected search bar to be visible.');
		}
	}

	async clickSearchBar() {
		await this.#driver.click(this.#selectors.searchBar.input);
	}

	async openFilters() {
		await this.#driver.click(this.#selectors.filters.filterButton);
		await this.#waitForVisible(
			this.#selectors.filters.overlay,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async chooseLocationFilter(location: string) {
		await this.#waitForVisible(
			this.#selectors.filters.locationOption(location),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#driver.click(this.#selectors.filters.locationOption(location));
	}

	async chooseDateRangeFilter(dateRange: string) {
		await this.#waitForVisible(
			this.#selectors.filters.dateRangeOption(dateRange),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#driver.click(
			this.#selectors.filters.dateRangeOption(dateRange),
		);
	}

	async applyFilters(buttonLabel: string = 'Apply') {
		await this.#waitForVisible(
			this.#selectors.filters.applyButton(buttonLabel),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#driver.click(this.#selectors.filters.applyButton(buttonLabel));
		await this.#waitForHidden(
			this.#selectors.filters.overlay,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async clearFilters() {
		await this.#driver.click(this.#selectors.filters.clearButton);
		await this.#waitForHidden(
			this.#selectors.filters.selectedTags,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyFiltersOverlayVisible() {
		await this.#waitForVisible(
			this.#selectors.filters.overlay,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyFilterTagVisible(tag: string) {
		await this.#waitForVisible(
			this.#selectors.filters.filterTag(tag),
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyNoFilterTags() {
		await this.#waitForHidden(
			this.#selectors.filters.selectedTags,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyResultsUnrestrictedByFilters() {
		await this.verifyNoFilterTags();
		await this.#waitForVisible(
			this.#selectors.popularEvents.section,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async enterSearchQuery(query: string) {
		if (hasPropertyOfType(this.#driver, 'enterCharsSequentially', 'function')) {
			await this.#driver.enterCharsSequentially(
				this.#selectors.searchBar.input,
				query,
				{ delay: 50 },
			);
			return;
		}

		await this.#driver.fill(this.#selectors.searchBar.input, query);
	}

	async typeInSearchBar(query: string) {
		await this.enterSearchQuery(query);
	}

	async clearSearchBar() {
		await this.#driver.fill(this.#selectors.searchBar.input, '');
	}

	async pressCloseButton() {
		await this.#driver.click(this.#selectors.searchBar.closeButton);
	}

	async verifySearchBarEmpty() {
		const value = await this.#driver.getInputValue(
			this.#selectors.searchBar.input,
		);
		assert.strictEqual(value, '');
	}

	async waitForSuggestions(
		query: string,
		timeoutMs: number = DEFAULT_SEARCH_TIMEOUT,
	) {
		await this.#waitForVisible(
			this.#selectors.suggestions.container,
			timeoutMs,
		);
		await this.#waitForVisible(
			this.#selectors.suggestions.resultByName(query),
			timeoutMs,
		);
	}

	async waitForAnySuggestions(timeoutMs: number = DEFAULT_SEARCH_TIMEOUT) {
		await this.#waitForVisible(
			this.#selectors.suggestions.container,
			timeoutMs,
		);
	}

	async verifySearchSuggestionsAppear(
		timeoutMs: number = DEFAULT_SEARCH_TIMEOUT,
	) {
		await this.waitForAnySuggestions(timeoutMs);
	}

	async verifyResultVisible(
		name: string,
		timeoutMs: number = DEFAULT_SEARCH_TIMEOUT,
	) {
		await this.#waitForVisible(
			this.#selectors.suggestions.resultByName(name),
			timeoutMs,
		);
	}

	async verifySearchResultInResults(
		name: string,
		timeoutMs: number = DEFAULT_SEARCH_TIMEOUT,
	) {
		await this.verifyResultVisible(name, timeoutMs);
	}

	async verifyNoResults() {
		await this.#waitForVisible(
			this.#selectors.suggestions.noResults,
			DEFAULT_SEARCH_TIMEOUT,
		);
	}

	async verifyNoResultsMessage(
		timeoutMs: number = DEFAULT_SEARCH_TIMEOUT,
		expectedMessage?: string,
	) {
		await this.#waitForVisible(
			this.#selectors.suggestions.noResultsMessage,
			timeoutMs,
		);
		const text = await this.#driver.textContent(
			this.#selectors.suggestions.noResultsMessage,
		);
		assert.ok(
			text?.toLowerCase().includes('no results'),
			'Expected "no results" message to be visible.',
		);
		if (expectedMessage) {
			assert.ok(
				this.#normalizeText(text).includes(
					this.#normalizeText(expectedMessage),
				),
				`Expected no-results message to include "${expectedMessage.trim()}" but got "${text ?? ''}".`,
			);
		}
	}

	async verifyNoSuggestionsAppear(timeoutMs: number = DEFAULT_SEARCH_TIMEOUT) {
		await this.#waitForHidden(this.#selectors.suggestions.container, timeoutMs);
	}

	async verifyNoSearchSuggestions(timeoutMs: number = DEFAULT_SEARCH_TIMEOUT) {
		await this.verifyNoSuggestionsAppear(timeoutMs);
	}

	async chooseSearchResult(resultName: string) {
		await this.#driver.click(
			this.#selectors.suggestions.resultByName(resultName),
		);
	}

	async clickSearchResult(resultName: string) {
		await this.chooseSearchResult(resultName);
	}

	async verifyResultPageHeading(
		heading: string,
		_timeoutMs: number = PAGE_LOAD_WAIT_TIME,
	) {
		await this.verifyMainHeading(heading);
	}

	async verifyResultInSection(query: string, sectionName: string) {
		const items = await this.#driver.getAllTextContents(
			this.#selectors.suggestions.resultItemsInSection(sectionName),
		);
		const normalizedQuery = query.trim().toLowerCase();
		const hasMatch = items.some((text) =>
			text.trim().toLowerCase().includes(normalizedQuery),
		);
		assert.ok(
			hasMatch,
			`Expected "${query}" to appear under section "${sectionName}".`,
		);
	}

	async verifyResultListedUnder(name: string, category: string) {
		const section = this.#toSectionLabel(category);
		await this.verifyResultInSection(name, section);
	}

	async verifyRelatedEventsVisible(query: string) {
		await this.#waitForVisible(
			this.#selectors.suggestions.resultByName(query),
			DEFAULT_SEARCH_TIMEOUT,
		);
		const count = await this.#driver.countElements(
			this.#selectors.suggestions.eventCards,
		);
		assert.ok(count > 0, 'Expected related event cards to be visible.');
	}

	async verifySectionVisible(sectionName: string) {
		await this.#waitForVisible(
			this.#selectors.suggestions.sectionByName(sectionName),
			DEFAULT_SEARCH_TIMEOUT,
		);
	}

	async verifyRecentlyViewedEventsContent() {
		const count = await this.#driver.countElements(
			this.#selectors.recentlyViewed.events,
		);
		assert.ok(count > 0, 'Expected recently viewed events to be present.');
	}

	async selectMetroCity(cityName: string) {
		await this.#driver.click(this.#selectors.teamPage.locationFilter);
		await this.#waitForVisible(
			this.#selectors.teamPage.locationFilterCityOption(cityName),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#driver.click(
			this.#selectors.teamPage.locationFilterCityOption(cityName),
		);
	}

	async verifyTeamsNearYouRelevant(sectionName: string, location: string) {
		await this.verifySectionVisible(sectionName);
		if (this.#selectors.teamPage.locationFilterCurrentCity) {
			const text = await this.#driver.textContent(
				this.#selectors.teamPage.locationFilterCurrentCity,
			);
			assert.ok(
				text?.includes(location),
				`Expected current location filter to include "${location}".`,
			);
		}
		await this.#waitForVisible(
			this.#selectors.teamsNearYou.section,
			DEFAULT_SEARCH_TIMEOUT,
		);
		const count = await this.#driver.countElements(
			this.#selectors.teamsNearYou.tags,
		);
		assert.ok(count > 0, 'Expected team tags to be present.');
	}

	async verifyTeamTagsVisible() {
		const count = await this.#driver.countElements(
			this.#selectors.teamsNearYou.tags,
		);
		assert.ok(count > 0, 'Expected team tags to be visible.');
	}

	async clickTeamTag() {
		if (hasPropertyOfType(this.#driver, 'clickFirstElement', 'function')) {
			await this.#driver.clickFirstElement(this.#selectors.teamsNearYou.tags);
			return;
		}

		await this.#driver.click(`(${this.#selectors.teamsNearYou.tags})[1]`);
	}

	async verifyPopularEventsSection(sectionName = 'Popular Events Near You') {
		await this.verifySectionVisible(sectionName);
		const count = await this.#driver.countElements(
			this.#selectors.popularEvents.cards,
		);
		assert.ok(count > 0, 'Expected popular event cards to be visible.');
	}

	async verifyPerformerCardsVisible() {
		await this.#waitForVisible(
			this.#selectors.performerPage.performerCards,
			PAGE_LOAD_WAIT_TIME,
		);
		const count = await this.#driver.countElements(
			this.#selectors.performerPage.performerCards,
		);
		assert.ok(count > 0, 'Expected performer cards to be visible.');
	}

	async verifyPerformerCardNamesVisible() {
		await this.#assertEventCardsContain(
			this.#selectors.performerPage.performerCards,
			this.#selectors.performerPage.performerCardName,
			'performer name',
		);
	}

	async verifyPerformerCardEventCountsVisible() {
		await this.#assertEventCardsContain(
			this.#selectors.performerPage.performerCards,
			this.#selectors.performerPage.performerCardEventCount,
			'event count',
		);
	}

	async verifyUpcomingEventsVisible() {
		await this.#waitForVisible(
			this.#selectors.performerPage.eventCards,
			PAGE_LOAD_WAIT_TIME,
		);
		const count = await this.#driver.countElements(
			this.#selectors.performerPage.eventCards,
		);
		assert.ok(count > 0, 'Expected upcoming events to be visible.');
	}

	async verifyMatchupEventsVisible() {
		await this.verifyUpcomingEventsVisible();
		await this.#assertEventCardsContain(
			this.#selectors.performerPage.eventCards,
			this.#selectors.performerPage.eventCardMatchup,
			'matchup',
		);
	}

	async verifyParkingEventsVisible() {
		await this.verifyUpcomingEventsVisible();
		await this.#assertEventCardsContainText(
			this.#selectors.performerPage.eventCards,
			undefined,
			'parking event',
			'Parking',
		);
	}

	async verifyPerformerEventDatesVisible() {
		await this.#assertEventCardsContain(
			this.#selectors.performerPage.eventCards,
			this.#selectors.performerPage.eventCardDate,
			'date',
		);
	}

	async verifyPerformerEventVenueNamesVisible() {
		await this.#assertEventCardsContain(
			this.#selectors.performerPage.eventCards,
			this.#selectors.performerPage.eventCardVenue,
			'venue',
		);
	}

	async verifyPerformerEventTicketPricesVisible() {
		await this.#assertEventCardsContain(
			this.#selectors.performerPage.eventCards,
			this.#selectors.performerPage.eventCardPrice,
			'ticket price',
		);
	}

	async verifyBothPerformerNamesVisible() {
		await this.#assertEventCardsContain(
			this.#selectors.performerPage.eventCards,
			this.#selectors.performerPage.eventCardMatchup,
			'both performer names',
		);
	}

	async pressFirstAvailablePerformerEvent() {
		if (hasPropertyOfType(this.#driver, 'clickFirstElement', 'function')) {
			await this.#driver.clickFirstElement(
				this.#selectors.performerPage.eventCards,
			);
		} else {
			await this.#driver.click(
				`(${this.#selectors.performerPage.eventCards})[1]`,
			);
		}

		await this.verifyEventDetailsPageOpened();
	}

	async verifyListingPageTitleIncludes(expectedTitle: string) {
		await this.verifyMainHeading(expectedTitle);
	}

	async verifyCanonicalLinkTag() {
		await this.#driver.waitForSelector?.(this.#selectors.page.canonicalLink, {
			state: 'attached',
			timeout: PAGE_LOAD_WAIT_TIME,
		});
		const count = await this.#driver.countElements(
			this.#selectors.page.canonicalLink,
		);
		assert.ok(count > 0, 'Expected canonical link tag to be present.');
		const href = await this.#driver.getElementAttribute?.(
			this.#selectors.page.canonicalLink,
			'href',
		);
		assert.ok(href, 'Expected canonical link tag to have an href.');
	}

	async verifyBreadcrumbNavigation() {
		await this.#driver.waitForSelector?.(
			this.#selectors.page.breadcrumbNavigation,
			{ state: 'attached', timeout: PAGE_LOAD_WAIT_TIME },
		);
		const count = await this.#driver.countElements(
			this.#selectors.page.breadcrumbNavigation,
		);
		assert.ok(count > 0, 'Expected breadcrumb navigation to be present.');
	}

	async verifyNoEventsMessage() {
		await this.#waitForVisible(
			this.#selectors.performerPage.noEventsMessage,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyRelatedPerformerRecommendations() {
		await this.#waitForVisible(
			this.#selectors.performerPage.relatedPerformerCards,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyDiscoverEventsLink() {
		await this.#waitForVisible(
			this.#selectors.performerPage.discoverEventsLink,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyEventCardField(field: string) {
		const fieldKey = field.trim().toLowerCase();
		let childSelector: string;

		switch (fieldKey) {
			case 'event name':
				childSelector = this.#selectors.popularEvents.cardEventName;
				break;
			case 'date':
				childSelector = this.#selectors.popularEvents.cardDate;
				break;
			case 'time':
				childSelector = this.#selectors.popularEvents.cardTime;
				break;
			case 'location':
				childSelector = this.#selectors.popularEvents.cardLocation;
				break;
			case 'price':
				childSelector = this.#selectors.popularEvents.cardPrice;
				break;
			default:
				throw new Error(`Unknown event card field "${field}"`);
		}

		const count = await this.#driver.countElements(
			this.#selectors.popularEvents.cards,
			childSelector,
		);
		assert.ok(count > 0, `Expected "${field}" to be visible on event cards.`);
	}

	async clickEventCard() {
		if (hasPropertyOfType(this.#driver, 'clickFirstElement', 'function')) {
			await this.#driver.clickFirstElement(this.#selectors.popularEvents.cards);
			return;
		}

		await this.#driver.click(`(${this.#selectors.popularEvents.cards})[1]`);
	}

	async chooseTopEventResult(): Promise<string> {
		await this.#waitForVisible(
			this.#selectors.searchResults.eventCardsBelow,
			PAGE_LOAD_WAIT_TIME,
		);
		const selector = `(${this.#selectors.searchResults.eventCardsBelow})[1]`;
		const rawText = (await this.#driver.textContent(selector))?.trim() ?? '';
		const lines = rawText
			.split('\n')
			.map((part) => part.trim())
			.filter(Boolean);
		const eventName =
			lines.find((line) => /[a-z]/i.test(line)) ?? lines[0] ?? '';
		if (!eventName) {
			throw new Error(
				'Top search event result did not expose readable title text.',
			);
		}
		await this.#driver.click(selector);
		return eventName;
	}

	async verifyEventDetailsPageOpened() {
		await this.#waitForUrlContains('/events/', PAGE_LOAD_WAIT_TIME);
	}

	async verifyEventDetailsPageFor(eventName: string) {
		await this.verifyEventDetailsPageOpened();
		if (eventName.trim() === '') return;

		await this.#waitForVisible(
			this.#selectors.page.mainHeading,
			PAGE_LOAD_WAIT_TIME,
		);
		const text = await this.#driver.textContent(
			this.#selectors.page.mainHeading,
		);
		assert.ok(
			text?.includes(eventName),
			`Expected event details page heading to include "${eventName}".`,
		);
	}

	async verifyTeamPageHeader() {
		await this.#waitForVisible(
			this.#selectors.teamPage.header,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyTeamPageSections(teamName: string, sport: string) {
		await this.#waitForVisible(
			this.#selectors.teamPage.scheduleSection(teamName),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.teamPage.aboutSection(teamName),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.teamPage.relatedSportEvents(sport),
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyTeamPageEventCards() {
		await this.#assertEventCardsContain(
			this.#selectors.teamPage.eventCards,
			this.#selectors.teamPage.eventCardDate,
			'date',
		);
		await this.#assertEventCardsContain(
			this.#selectors.teamPage.eventCards,
			this.#selectors.teamPage.eventCardDay,
			'day',
		);
		await this.#assertEventCardsContain(
			this.#selectors.teamPage.eventCards,
			this.#selectors.teamPage.eventCardTime,
			'time',
		);
		await this.#assertEventCardsContain(
			this.#selectors.teamPage.eventCards,
			this.#selectors.teamPage.eventCardTeams,
			'teams',
		);
		await this.#assertEventCardsContain(
			this.#selectors.teamPage.eventCards,
			this.#selectors.teamPage.eventCardVenue,
			'venue',
		);
		await this.#assertEventCardsContain(
			this.#selectors.teamPage.eventCards,
			this.#selectors.teamPage.eventCardCity,
			'city',
		);
		await this.#assertEventCardsContain(
			this.#selectors.teamPage.eventCards,
			this.#selectors.teamPage.eventCardPrice,
			'price',
		);
	}

	async verifyNearbyEventsSection(sectionText: string) {
		await this.#waitForVisible(
			this.#selectors.teamPage.nearbyEventsSection(sectionText),
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyArtistPageSections(artistName: string) {
		await this.#waitForVisible(
			this.#selectors.artistPage.header(artistName),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.artistPage.concertsSection(artistName),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.artistPage.aboutSection,
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.artistPage.tourTicketsSection(artistName),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.artistPage.faqSection,
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.artistPage.otherConcertsSection,
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.artistPage.locationFilter,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyArtistPageEventCards(artistName: string, stateOrCountry: string) {
		await this.#assertEventCardsContain(
			this.#selectors.artistPage.eventCards,
			this.#selectors.artistPage.eventCardDate,
			'date',
		);
		await this.#assertEventCardsContain(
			this.#selectors.artistPage.eventCards,
			this.#selectors.artistPage.eventCardDay,
			'day',
		);
		if (artistName) {
			await this.#assertEventCardsContainText(
				this.#selectors.artistPage.eventCards,
				undefined,
				'artist name',
				artistName,
			);
		}
		await this.#assertEventCardsContain(
			this.#selectors.artistPage.eventCards,
			this.#selectors.artistPage.eventCardTime,
			'time',
		);
		await this.#assertEventCardsContain(
			this.#selectors.artistPage.eventCards,
			this.#selectors.artistPage.eventCardVenue,
			'venue',
		);
		await this.#assertEventCardsContain(
			this.#selectors.artistPage.eventCards,
			this.#selectors.artistPage.eventCardCity,
			'city',
		);
		if (stateOrCountry) {
			await this.#assertEventCardsContainText(
				this.#selectors.artistPage.eventCards,
				this.#selectors.artistPage.eventCardStateCountry,
				'state or country',
				stateOrCountry,
			);
		}
		await this.#assertEventCardsContain(
			this.#selectors.artistPage.eventCards,
			this.#selectors.artistPage.eventCardPriceOrGetTickets,
			'price or get tickets',
		);
	}

	async verifyVenuePageSections(venueName: string) {
		await this.#waitForVisible(
			this.#selectors.venuePage.mainHeading(venueName),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.venuePage.aboutSection(venueName),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.venuePage.faqSection,
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.venuePage.upcomingEventsList,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyVenuePageTitle(venueName: string) {
		await this.#waitForVisible(
			this.#selectors.venuePage.mainHeading(venueName),
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyVenuePageTitleWithin(venueName: string, timeoutMs: number) {
		await this.#waitForVisible(
			this.#selectors.venuePage.mainHeading(venueName),
			timeoutMs,
		);
	}

	async mockVenueNoUpcomingEvents() {
		const mockJsonResponse = this.#driver.mockJsonResponse?.bind(this.#driver);
		assert.ok(
			mockJsonResponse,
			'Venue no-events coverage requires a web adapter that can mock API responses.',
		);

		await mockJsonResponse(
			(url) => {
				const requestUrl = new URL(url);
				return requestUrl.pathname.endsWith('/v1/events');
			},
			{
				events: [],
				more: false,
				page: 1,
				per_page: 200,
			},
		);
	}

	async forceNextVenueLoadError() {
		assert.ok(
			this.#driver.setOffline,
			'Venue retrieval error coverage requires a web adapter that can toggle network state.',
		);

		await this.#driver.setOffline(true);
	}

	async verifyVenuePageMetadata(venueName: string) {
		await this.#waitForVisible(
			this.#selectors.venuePage.aboutSection(venueName),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#waitForVisible(
			this.#selectors.venuePage.faqSection,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyVenueUpcomingEventsVisible() {
		await this.#waitForVisible(
			this.#selectors.venuePage.upcomingEventsList,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyVenuePageEventCards(
		venueName: string,
		options: { requireTodayBadge?: boolean } = {},
	) {
		await this.#assertEventCardsContain(
			this.#selectors.venuePage.eventCards,
			this.#selectors.venuePage.eventCardDate,
			'date',
		);
		if (options.requireTodayBadge) {
			await this.#assertEventCardsContain(
				this.#selectors.venuePage.eventCards,
				this.#selectors.venuePage.eventCardTodayIndicator,
				'today',
			);
		}
		await this.#assertEventCardsContain(
			this.#selectors.venuePage.eventCards,
			this.#selectors.venuePage.eventCardEventName,
			'event name',
		);
		await this.#assertEventCardsContain(
			this.#selectors.venuePage.eventCards,
			this.#selectors.venuePage.eventCardTime,
			'time',
		);
		if (venueName) {
			await this.#assertEventCardsContainText(
				this.#selectors.venuePage.eventCards,
				undefined,
				'venue name',
				venueName,
			);
		}
		await this.#assertEventCardsContain(
			this.#selectors.venuePage.eventCards,
			this.#selectors.venuePage.eventCardCityState,
			'city and state',
		);
		await this.#assertEventCardsContain(
			this.#selectors.venuePage.eventCards,
			this.#selectors.venuePage.eventCardPrice,
			'price',
		);
	}

	async verifyVenueEventCardField(field: string) {
		const childSelector = this.#venueEventCardFieldSelector(field);
		await this.#assertEventCardsContain(
			this.#selectors.venuePage.eventCards,
			childSelector,
			field,
		);
	}

	async verifyVenueEventCardCountAtLeast(minimumCount: number) {
		const count = await this.#driver.countElements(
			this.#selectors.venuePage.eventCards,
		);
		assert.ok(
			count >= minimumCount,
			`Expected at least ${minimumCount} venue event card(s), found ${count}.`,
		);
	}

	async verifyVenueEventCardCountAtLeastWithin(
		minimumCount: number,
		timeoutMs: number,
	) {
		await this.#waitForCondition(async () => {
			const count = await this.#driver.countElements(
				this.#selectors.venuePage.eventCards,
			);
			return count >= minimumCount;
		}, timeoutMs);
	}

	async chooseFirstVenueEventCard(): Promise<string> {
		const titles = await this.#driver.getAllTextContents(
			this.#selectors.venuePage.eventCards,
			this.#selectors.venuePage.eventCardEventName,
		);
		const title = titles.find((value) => value.trim())?.trim() ?? '';
		assert.ok(title, 'Expected first venue event card to have a title.');

		if (hasPropertyOfType(this.#driver, 'clickFirstElement', 'function')) {
			await this.#driver.clickFirstElement(
				this.#selectors.venuePage.eventCards,
			);
		} else {
			await this.#driver.click(`(${this.#selectors.venuePage.eventCards})[1]`);
		}

		return title;
	}

	async verifyEventListingPageAppears(timeoutMs: number) {
		if (hasPropertyOfType(this.#driver, 'waitForURL', 'function')) {
			await this.#driver.waitForURL(/\/events\//, timeoutMs);
			return;
		}

		await this.#waitForUrlContains('/events/', timeoutMs);
	}

	async verifyEventListingPageTitleMatches(expectedTitle: string) {
		await this.#waitForCondition(async () => {
			const title = await this.#driver.textContent(
				this.#selectors.page.mainHeading,
			);
			return Boolean(
				title?.toLowerCase().includes(expectedTitle.toLowerCase()),
			);
		}, PAGE_LOAD_WAIT_TIME);
	}

	async verifyVenueEventsChronological() {
		const dateTexts = await this.#driver.getAllTextContents(
			this.#selectors.venuePage.eventCards,
			this.#selectors.venuePage.eventCardDate,
		);
		const timestamps = dateTexts
			.map((text) => Date.parse(text))
			.filter((timestamp) => Number.isFinite(timestamp));

		assert.ok(
			timestamps.length >= 2,
			'Expected at least two venue event dates that can be parsed.',
		);
		assert.deepEqual(
			timestamps,
			[...timestamps].sort((left, right) => left - right),
			'Expected venue events to appear in chronological order.',
		);
	}

	async verifyEarliestVenueEventFirst() {
		await this.verifyVenueEventsChronological();
	}

	async verifyVenueTabSelected(tabName: string) {
		await this.#waitForVisible(
			this.#selectors.venuePage.selectedTab(tabName),
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async chooseVenueTab(tabName: string) {
		await this.#driver.click(this.#selectors.venuePage.tab(tabName));
		await this.verifyVenueTabSelected(tabName);
	}

	async verifyVenueEventCardsContainText(expectedText: string) {
		await this.#assertEventCardsContainText(
			this.#selectors.venuePage.eventCards,
			undefined,
			'event text',
			expectedText,
		);
	}

	async verifyVenueBreadcrumbNavigation() {
		await this.#waitForVisible(
			this.#selectors.venuePage.breadcrumbNavigation,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyVenueCityLink(cityName: string) {
		await this.#waitForVisible(
			this.#selectors.venuePage.cityLink(cityName),
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyRelatedVenueRecommendations() {
		await this.#waitForVisible(
			this.#selectors.venuePage.relatedVenueRecommendations,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyVenueNoEventsMessage() {
		await this.#waitForVisible(
			this.#selectors.venuePage.noEventsMessage,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyVenueDiscoverEventsLink() {
		await this.#waitForVisible(
			this.#selectors.venuePage.discoverEventsLink,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyVenueLoadErrorMessage() {
		await this.#waitForVisible(
			this.#selectors.venuePage.tryAgainButton,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async retryVenueLoad() {
		await this.#driver.setOffline?.(false);
		await this.#driver.click(this.#selectors.venuePage.tryAgainButton);
	}

	async verifyVenueLoadErrorMessageHidden(timeoutMs = PAGE_LOAD_WAIT_TIME) {
		if (this.#driver.waitForSelector) {
			await this.#driver.waitForSelector(
				this.#selectors.venuePage.tryAgainButton,
				{
					state: 'hidden',
					timeout: timeoutMs,
				},
			);

			return;
		}

		const isVisible = await this.#driver.isVisibleSelector?.(
			this.#selectors.venuePage.tryAgainButton,
		);
		assert.equal(isVisible, false, 'Expected venue load error to be hidden.');
	}

	async verifyPageTitle(expectedTitle: string) {
		const text = await this.#driver.textContent(this.#selectors.page.title);
		assert.ok(
			text?.includes(expectedTitle),
			`Expected page title to include "${expectedTitle}".`,
		);
	}

	async verifyMainHeading(heading: string) {
		await this.#waitForVisible(
			this.#selectors.page.mainHeading,
			PAGE_LOAD_WAIT_TIME,
		);
		const text = await this.#driver.textContent(
			this.#selectors.page.mainHeading,
		);
		assert.ok(
			text?.includes(heading),
			`Expected main heading to include "${heading}".`,
		);
	}

	async verifySectionHeading(heading: string) {
		await this.#waitForVisible(
			this.#selectors.page.sectionHeading(heading),
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifySectionHeadingNotVisible(heading: string) {
		if (hasPropertyOfType(this.#driver, 'isVisibleSelector', 'function')) {
			const isVisible = await this.#driver.isVisibleSelector(
				this.#selectors.page.sectionHeading(heading),
			);
			assert.ok(!isVisible, `Expected section "${heading}" to be hidden.`);
			return;
		}

		await this.#waitForHidden(
			this.#selectors.page.sectionHeading(heading),
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyInformationSection(entityName?: string) {
		const selector = entityName
			? `//h2[contains(normalize-space(), "About") and contains(normalize-space(), "${entityName}")] | //h3[contains(normalize-space(), "About") and contains(normalize-space(), "${entityName}")]`
			: '//h2[contains(normalize-space(), "About")] | //h3[contains(normalize-space(), "About")]';

		await this.#waitForVisible(selector, PAGE_LOAD_WAIT_TIME);
	}

	async verifyLocationFilter() {
		await this.#waitForVisible(
			this.#selectors.teamPage.locationFilter,
			PAGE_LOAD_WAIT_TIME,
		);
		if (this.#selectors.teamPage.locationFilterCurrentCity) {
			await this.#waitForVisible(
				this.#selectors.teamPage.locationFilterCurrentCity,
				PAGE_LOAD_WAIT_TIME,
			);
		}
	}

	async pressLocationFilter() {
		await this.#driver.click(this.#selectors.teamPage.locationFilter);
	}

	async changeLocationFilter(targetCity: string) {
		await this.pressLocationFilter();
		await this.#waitForVisible(
			this.#selectors.teamPage.locationFilterCityOption(targetCity),
			PAGE_LOAD_WAIT_TIME,
		);
		await this.#driver.click(
			this.#selectors.teamPage.locationFilterCityOption(targetCity),
		);
	}

	async verifyEventsListUpdated() {
		await this.#waitForVisible(
			this.#selectors.teamPage.eventCards,
			PAGE_LOAD_WAIT_TIME,
		);
		const count = await this.#driver.countElements(
			this.#selectors.teamPage.eventCards,
		);
		assert.ok(count > 0, 'Expected event cards to be visible after update.');
	}

	async verifyEventsNearText(prefix: string) {
		await this.#waitForVisible(
			`//*[contains(normalize-space(), "${prefix}")]`,
			PAGE_LOAD_WAIT_TIME,
		);
	}

	async verifyEntityResultFirst(entityType: string) {
		await this.#waitForVisible(
			this.#selectors.searchResults.entityResult(entityType),
			DEFAULT_SEARCH_TIMEOUT,
		);
	}

	async verifyEntityTypeResultListedFirst(entityType: string) {
		await this.verifyEntityResultFirst(entityType);
	}

	async verifyEventCardsBelowEntity() {
		const count = await this.#driver.countElements(
			this.#selectors.searchResults.eventCardsBelow,
		);
		assert.ok(count >= 2, 'Expected at least two event cards below.');
	}

	async getEventCardCountInSuggestions() {
		return await this.#driver.countElements(
			this.#selectors.searchResults.eventCardsBelow,
		);
	}

	async verifyTeamResultsShowSportsIcon(expectedEmoji?: string) {
		await this.#waitForVisible(
			this.#selectors.searchResults.teamIcon,
			DEFAULT_SEARCH_TIMEOUT,
		);
		if (!expectedEmoji) return;

		const text = await this.#driver.textContent(
			this.#selectors.searchResults.teamIcon,
		);
		assert.ok(
			text?.includes(expectedEmoji),
			`Expected team result sports icon to include "${expectedEmoji}".`,
		);
	}

	async verifyArtistResultsShowPerformerIcon() {
		await this.#waitForVisible(
			this.#selectors.searchResults.performerIcon,
			DEFAULT_SEARCH_TIMEOUT,
		);
	}

	async verifyVenueResultsShowVenueIndicator() {
		await this.#waitForVisible(
			this.#selectors.searchResults.venueIndicator,
			DEFAULT_SEARCH_TIMEOUT,
		);
	}

	async verifyEventResultsShowTime() {
		await this.#waitForVisible(
			this.#selectors.searchResults.eventTime,
			DEFAULT_SEARCH_TIMEOUT,
		);
	}

	async verifyEventResultsShowTimeIn12HourFormat() {
		await this.verifyEventResultsShowTime();
		const text = await this.#driver.textContent(
			this.#selectors.searchResults.eventTime,
		);
		assert.match(
			text ?? '',
			/\b(?:1[0-2]|0?[1-9]):[0-5][0-9]\s?(?:AM|PM)\b/i,
			'Expected event time to use 12-hour hour:minute format.',
		);
	}

	async verifyEventResultsShowVenueName() {
		await this.#waitForVisible(
			this.#selectors.searchResults.eventVenueName,
			DEFAULT_SEARCH_TIMEOUT,
		);
	}

	async verifyEventResultsShowLocation() {
		await this.#waitForVisible(
			this.#selectors.searchResults.eventLocation,
			DEFAULT_SEARCH_TIMEOUT,
		);
	}

	async verifyEventResultsShowLocationWithCityState() {
		await this.verifyEventResultsShowLocation();
		const text = await this.#driver.textContent(
			this.#selectors.searchResults.eventLocation,
		);
		assert.ok(
			text?.includes(','),
			'Expected event location to include city and state.',
		);
	}

	#toSlug(name: string): string {
		return name
			.trim()
			.toLowerCase()
			.replace(/&/g, 'and')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '');
	}

	#toSectionLabel(category: string): string {
		switch (category.toLowerCase()) {
			case 'teams':
			case 'team':
				return 'Teams';
			case 'performers':
			case 'performer':
			case 'artists':
			case 'artist':
				return 'Performers';
			case 'venues':
			case 'venue':
				return 'Venues';
			default:
				return category;
		}
	}

	#getBaseUrl(): string {
		if (!RUNTIME.domain) {
			throw new Error('DOMAIN environment variable is required');
		}

		return RUNTIME.domain;
	}

	async #waitForUrlContains(expected: string, timeoutMs: number) {
		if (!hasPropertyOfType(this.#driver, 'url', 'function')) {
			throw new Error('Driver must implement url for web navigation.');
		}

		const start = Date.now();
		while (Date.now() - start < timeoutMs) {
			const current = this.#driver.url();
			if (current?.includes(expected)) return;
			await this.#sleep(POLL_INTERVAL);
		}

		const current = this.#driver.url();
		throw new Error(
			`Expected URL to include "${expected}" but got "${current}"`,
		);
	}

	async #waitForVisible(selector: string, timeoutMs: number) {
		if (hasPropertyOfType(this.#driver, 'waitForSelector', 'function')) {
			await this.#driver.waitForSelector(selector, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return;
		}

		await this.#waitForCondition(async () => {
			if (hasPropertyOfType(this.#driver, 'isVisibleSelector', 'function')) {
				return this.#driver.isVisibleSelector(selector);
			}
			if (hasPropertyOfType(this.#driver, 'isVisible', 'function')) {
				return this.#driver.isVisible(selector);
			}
			const text = await this.#driver.textContent(selector);
			return Boolean(text);
		}, timeoutMs);
	}

	async #waitForHidden(selector: string, timeoutMs: number) {
		if (hasPropertyOfType(this.#driver, 'waitForSelector', 'function')) {
			await this.#driver.waitForSelector(selector, {
				state: 'hidden',
				timeout: timeoutMs,
			});
			return;
		}

		await this.#waitForCondition(async () => {
			if (hasPropertyOfType(this.#driver, 'isVisibleSelector', 'function')) {
				return !(await this.#driver.isVisibleSelector(selector));
			}
			if (hasPropertyOfType(this.#driver, 'isVisible', 'function')) {
				return !(await this.#driver.isVisible(selector));
			}
			return true;
		}, timeoutMs);
	}

	async #waitForCondition(
		condition: () => Promise<boolean> | boolean,
		timeoutMs: number,
	) {
		const start = Date.now();
		while (Date.now() - start < timeoutMs) {
			const result = await condition();
			if (result) return;
			await this.#sleep(CONDITION_POLL_INTERVAL);
		}
		assert.ok(false, 'Timeout waiting for condition to be met.');
	}

	async #sleep(durationMs: number) {
		await new Promise((resolve) => setTimeout(resolve, durationMs));
	}

	#normalizeText(value: string | null | undefined) {
		return value?.replace(/\s+/g, ' ').trim().toLowerCase() ?? '';
	}

	async #assertEventCardsContain(
		cardSelector: string,
		childSelector: string,
		label: string,
	) {
		const count = await this.#driver.countElements(cardSelector, childSelector);
		assert.ok(count > 0, `Expected event cards to include ${label}.`);
	}

	async #assertEventCardsContainText(
		cardSelector: string,
		childSelector: string | undefined,
		label: string,
		expectedText: string,
	) {
		const texts = await this.#driver.getAllTextContents(
			cardSelector,
			childSelector,
		);
		const normalizedExpected = expectedText.trim().toLowerCase();
		const hasMatch = texts.some((text) =>
			text.trim().toLowerCase().includes(normalizedExpected),
		);
		assert.ok(
			hasMatch,
			`Expected event cards to include ${label} "${expectedText}".`,
		);
	}

	#venueEventCardFieldSelector(field: string): string {
		switch (field) {
			case 'date':
				return this.#selectors.venuePage.eventCardDate;
			case 'event name':
			case 'name':
				return this.#selectors.venuePage.eventCardEventName;
			case 'price':
				return this.#selectors.venuePage.eventCardPrice;
			case 'time':
				return this.#selectors.venuePage.eventCardTime;
			case 'venue':
				return this.#selectors.venuePage.eventCardVenueName;
			default:
				throw new Error(`Unknown venue event card field "${field}"`);
		}
	}
}
