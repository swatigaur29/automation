/**
 * @see {@link features/web/search/header-search.feature}
 * @see {@link features/web/search/search-navigation.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebSearchPage } from '#pages/search/search.factories';
import type { World } from '#support/world';

type SearchWorld = World & {
	lastTeamName?: string;
	lastArtistName?: string;
	lastVenueName?: string;
	lastStateCountry?: string;
	lastEventCardsSection?: string;
	lastSearchQuery?: string;
};

const STEP_TIMEOUT = 60_000;

function rememberSearchQuery(world: World, query: string): void {
	const context = world as SearchWorld;
	context.lastSearchQuery = query;
}

function expectedSportsEmojiFor(query: string | undefined): string | undefined {
	const normalized = query?.toLowerCase() ?? '';
	if (
		/\b(wizards|lakers|celtics|bulls|warriors|nba|basketball)\b/.test(
			normalized,
		)
	) {
		return '🏀';
	}
	if (/\b(nfl|football|49ers|giants|jets|patriots|eagles)\b/.test(normalized)) {
		return '🏈';
	}
	if (/\b(mlb|baseball|yankees|giants|dodgers)\b/.test(normalized)) {
		return '⚾';
	}
	if (/\b(soccer|mls|fc|united)\b/.test(normalized)) {
		return '⚽';
	}
	if (/\b(nhl|hockey|rangers|islanders|devils)\b/.test(normalized)) {
		return '🏒';
	}
	if (/\b(tennis)\b/.test(normalized)) {
		return '🎾';
	}
	return undefined;
}

async function verifyCurrentPageEventCards(world: World): Promise<void> {
	const context = world as SearchWorld;
	const searchPage = world.getPage(world.platform, 'search');
	const failures: string[] = [];

	try {
		await searchPage.verifyTeamPageEventCards();
		return;
	} catch (error) {
		failures.push(`team page: ${String(error)}`);
	}

	try {
		await searchPage.verifyArtistPageEventCards(
			context.lastArtistName ?? '',
			context.lastStateCountry ?? '',
		);
		return;
	} catch (error) {
		failures.push(`artist page: ${String(error)}`);
	}

	try {
		await searchPage.verifyVenuePageEventCards(context.lastVenueName ?? '');
		return;
	} catch (error) {
		failures.push(`venue page: ${String(error)}`);
	}

	throw new Error(
		`Unable to verify event cards for current page context. ${failures.join(' | ')}`,
	);
}

Before(async function (this: World): Promise<void> {
	if (!this.adapter) await this.init();
	this.setPage('web', 'search', createWebSearchPage(this.adapter));
	this.setPage('web', 'home', createWebHomePage(this.adapter));
});

Given(
	'the user opens the the app application',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'home').visit();
	},
);

Given(
	'the user opens the the app web application',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'home').visit();
	},
);

When(
	/^the user is on the (?!checkout page$)(?!home page$)(?!event page$)(\w+) page$/,
	{ timeout: STEP_TIMEOUT },
	async function (this: World, page: string) {
		await this.getPage(this.platform, 'search').navigateToPage(page);
	},
);

Given(
	/^the user is on the "(?!Terms of Service")(?!Privacy Policy")(?!Site Maps")(?!Checkout")([^"]+)" page$/,
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string) {
		const context = this as SearchWorld;
		context.lastTeamName = name;
		context.lastArtistName = name;
		context.lastVenueName = name;
		await this.getPage(this.platform, 'search').navigateToEntityPage(name);
	},
);

When(
	'the user presses on the search bar',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').clickSearchBar();
	},
);

When(
	'the user enters {string} in the search bar',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, query: string) {
		rememberSearchQuery(this, query);
		await this.getPage(this.platform, 'search').enterSearchQuery(query);
	},
);

When(
	'the user types {string} in the search bar',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, query: string) {
		rememberSearchQuery(this, query);
		await this.getPage(this.platform, 'search').enterSearchQuery(query);
	},
);

When(
	'the user types {string} in the search bar again',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, query: string) {
		rememberSearchQuery(this, query);
		await this.getPage(this.platform, 'search').enterSearchQuery(query);
	},
);

When(
	'the user clears the search bar',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').clearSearchBar();
	},
);

Then(
	'the search bar labeled {string} is visible',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, label: string) {
		await this.getPage(this.platform, 'search').verifySearchBarVisible(label);
	},
);

Then(
	'the search bar is empty',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifySearchBarEmpty();
	},
);

Then(
	'search suggestions related to {string} are visible within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, query: string, timeoutMs: number) {
		await this.getPage(this.platform, 'search').waitForSuggestions(
			query,
			timeoutMs,
		);
	},
);

Then(
	'the user sees search suggestions appear within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'search').waitForAnySuggestions(
			timeoutMs,
		);
	},
);

Then(
	'the user sees search suggestions appear',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').waitForAnySuggestions();
	},
);

Then(
	'the user sees {string} in the search results within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string, timeoutMs: number) {
		await this.getPage(this.platform, 'search').verifyResultVisible(
			name,
			timeoutMs,
		);
	},
);

Then(
	'the user sees {string} in the search results',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string) {
		await this.getPage(this.platform, 'search').verifyResultVisible(name);
	},
);

Then(
	'the search suggestion section shows no results',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyNoResults();
	},
);

Then(
	'the user sees a message indicating no results found',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyNoResultsMessage();
	},
);

Then(
	'the user sees the "No Results" message',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyNoResultsMessage();
	},
);

Then(
	'the user sees no search suggestions appear within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'search').verifyNoSuggestionsAppear(
			timeoutMs,
		);
	},
);

Then(
	'the user chooses {string} from the search results',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string) {
		await this.getPage(this.platform, 'search').chooseSearchResult(name);
	},
);

Then(
	'the user presses on {string} in the search results',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string) {
		await this.getPage(this.platform, 'search').chooseSearchResult(name);
	},
);

Then(
	'the user sees {string} listed under teams',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string) {
		await this.getPage(this.platform, 'search').verifyResultListedUnder(
			name,
			'teams',
		);
	},
);

Then(
	'the user sees {string} listed under performers',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string) {
		await this.getPage(this.platform, 'search').verifyResultListedUnder(
			name,
			'performers',
		);
	},
);

Then(
	'the user sees {string} listed under venues',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string) {
		await this.getPage(this.platform, 'search').verifyResultListedUnder(
			name,
			'venues',
		);
	},
);

Then(
	'{string} appears under the {string} section',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, query: string, section: string) {
		await this.getPage(this.platform, 'search').verifyResultInSection(
			query,
			section,
		);
	},
);

Then(
	'the user is on the {string} schedule page within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string, timeoutMs: number) {
		await this.getPage(this.platform, 'search').verifyOnSchedulePage(
			name,
			timeoutMs,
		);
	},
);

Then(
	'the user is on the {string} page within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string, timeoutMs: number) {
		await this.getPage(this.platform, 'search').verifyOnPage(name, timeoutMs);
	},
);

Then(
	/^the user returns to the (?!checkout page$)(\w+) page$/,
	{ timeout: STEP_TIMEOUT },
	async function (this: World, page: string) {
		await this.getPage(this.platform, 'search').verifyOnPage(page);
	},
);

Then(
	'the event details page for {string} is visible',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, eventName: string) {
		await this.getPage(this.platform, 'search').verifyEventDetailsPageFor(
			eventName,
		);
	},
);

Then(
	'the event details page opens',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyEventDetailsPageOpened();
	},
);

Then(
	'the {string} section is visible',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string) {
		await this.getPage(this.platform, 'search').verifySectionVisible(name);
	},
);

Given(
	'the user entered the search query {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, query: string) {
		rememberSearchQuery(this, query);
		await this.getPage(this.platform, 'search').clickSearchBar();
		await this.getPage(this.platform, 'search').enterSearchQuery(query);
	},
);

Given(
	'the user sees search suggestions that contain the text {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, text: string) {
		await this.getPage(this.platform, 'search').waitForSuggestions(text);
	},
);

Given(
	'the user sees the search suggestions for {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, query: string) {
		await this.getPage(this.platform, 'search').waitForSuggestions(query);
	},
);

When(
	/^the user presses the "(Close)" button$/,
	{ timeout: STEP_TIMEOUT },
	async function (this: World, buttonName: string) {
		if (buttonName.toLowerCase() !== 'close') {
			throw new Error(`Unsupported search button "${buttonName}".`);
		}
		await this.getPage(this.platform, 'search').pressCloseButton();
	},
);

Then(
	'the {string} section shows the most recent events viewed by the user',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, section: string) {
		await this.getPage(this.platform, 'search').verifySectionVisible(section);
		await this.getPage(
			this.platform,
			'search',
		).verifyRecentlyViewedEventsContent();
	},
);

Given(
	'the user chooses the {string} metro city',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, city: string) {
		await this.getPage(this.platform, 'search').selectMetroCity(city);
	},
);

Then(
	'the {string} section lists teams relevant to {string} location',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, section: string, location: string) {
		await this.getPage(this.platform, 'search').verifyTeamsNearYouRelevant(
			section,
			location,
		);
	},
);

Then(
	'each team appears as a tag',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyTeamTagsVisible();
	},
);

Then(
	'the user presses on a team tag',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').clickTeamTag();
	},
);

Then(
	'search results related to that team are visible within {int} ms',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'search').waitForAnySuggestions(
			timeoutMs,
		);
	},
);

Then(
	'the {string} section lists trending local events for the chosen metro city',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, section: string) {
		await this.getPage(this.platform, 'search').verifySectionVisible(section);
		await this.getPage(this.platform, 'search').verifyPopularEventsSection();
	},
);

Then(
	'each card shows event name',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyEventCardField(
			'event name',
		);
	},
);

Then(
	'each card shows date',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyEventCardField('date');
	},
);

Then(
	'each card shows time',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyEventCardField('time');
	},
);

Then(
	'each card shows location',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyEventCardField(
			'location',
		);
	},
);

Then(
	'each card shows price',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyEventCardField('price');
	},
);

Then(
	'the user presses on an event card',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').clickEventCard();
	},
);

Then(
	'related events for {string} are visible in the events section',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, query: string) {
		await this.getPage(this.platform, 'search').verifyRelatedEventsVisible(
			query,
		);
	},
);

Then(
	'the user sees a large header section with the team name',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyTeamPageHeader();
	},
);

Then(
	'the user sees a section titled {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, title: string) {
		await this.getPage(this.platform, 'search').verifySectionHeading(title);
	},
);

Then(
	'the user sees information about {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, name: string) {
		await this.getPage(this.platform, 'search').verifyInformationSection(name);
	},
);

Then(
	'the user sees a location filter to change the city',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyLocationFilter();
	},
);

Then(
	'the user sees a section showing other related {word} events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, sport: string) {
		const context = this as SearchWorld;
		const teamName = context.lastTeamName ?? '';
		await this.getPage(this.platform, 'search').verifyTeamPageSections(
			teamName,
			sport,
		);
	},
);

Then(
	'the user sees the metro nearby events appear at the top under {string} section',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, sectionText: string) {
		await this.getPage(this.platform, 'search').verifyNearbyEventsSection(
			sectionText,
		);
	},
);

When(
	'the user looks at the event cards in the {string} section',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, section: string) {
		const context = this as SearchWorld;
		context.lastEventCardsSection = section;
		await this.getPage(this.platform, 'search').verifySectionVisible(section);
	},
);

Then(
	'the user sees each event card shows the date',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await verifyCurrentPageEventCards(this);
	},
);

Then(
	'the user sees each event card shows the date and the day',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyTeamPageEventCards();
	},
);

Then(
	'the user sees each event card shows the time',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await verifyCurrentPageEventCards(this);
	},
);

Then(
	'the user sees each event card shows which teams are playing',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyTeamPageEventCards();
	},
);

Then(
	'the user sees each event card shows the city',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await verifyCurrentPageEventCards(this);
	},
);

Then(
	'the user sees each event card shows the price starting from a dollar amount',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyTeamPageEventCards();
	},
);

Then(
	'the user sees a large header section with {string} as the main heading',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, heading: string) {
		await this.getPage(this.platform, 'search').verifyMainHeading(heading);
	},
);

Then(
	'the user sees a section about getting {string} tour tickets',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, artistName: string) {
		await this.getPage(this.platform, 'search').verifySectionHeading(
			`${artistName} tour tickets`,
		);
	},
);

Then(
	'the user sees an {string} section with details about the artist',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, _heading: string) {
		await this.getPage(this.platform, 'search').verifyInformationSection();
	},
);

Then(
	/^the user sees a "(?!Make My Purchase Reimbursable")([^"]+)" section$/,
	{ timeout: STEP_TIMEOUT },
	async function (this: World, heading: string) {
		await this.getPage(this.platform, 'search').verifySectionHeading(heading);
	},
);

Then(
	'the user sees a section showing other concert events',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifySectionHeading(
			'Other Concert',
		);
	},
);

Then(
	'the user sees each event card shows the day of the week',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		const context = this as SearchWorld;
		await this.getPage(this.platform, 'search').verifyArtistPageEventCards(
			context.lastArtistName ?? '',
			context.lastStateCountry ?? '',
		);
	},
);

Then(
	'the user sees each event card shows {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, artistName: string) {
		const context = this as SearchWorld;
		context.lastArtistName = artistName;
		await this.getPage(this.platform, 'search').verifyArtistPageEventCards(
			artistName,
			context.lastStateCountry ?? '',
		);
	},
);

Then(
	'the user sees each event card shows the venue name',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await verifyCurrentPageEventCards(this);
	},
);

Then(
	'the user sees each event card shows the "{string}"',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, stateOrCountry: string) {
		const context = this as SearchWorld;
		context.lastStateCountry = stateOrCountry;
		await this.getPage(this.platform, 'search').verifyArtistPageEventCards(
			context.lastArtistName ?? '',
			stateOrCountry,
		);
	},
);

Then(
	'the user sees each event card shows either the price with a dollar sign button, or a "Get Tickets" button',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		const context = this as SearchWorld;
		await this.getPage(this.platform, 'search').verifyArtistPageEventCards(
			context.lastArtistName ?? '',
			context.lastStateCountry ?? '',
		);
	},
);

Then(
	'the user sees information about the venue',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		const context = this as SearchWorld;
		await this.getPage(this.platform, 'search').verifyInformationSection(
			context.lastVenueName,
		);
	},
);

Then(
	'the user sees {string} as a section heading',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, heading: string) {
		await this.getPage(this.platform, 'search').verifySectionHeading(heading);
	},
);

Then(
	"the user doesn't see {string} as a section heading",
	{ timeout: STEP_TIMEOUT },
	async function (this: World, heading: string) {
		await this.getPage(this.platform, 'search').verifySectionHeadingNotVisible(
			heading,
		);
	},
);

Then(
	'the user sees a list of upcoming events at the venue',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		const context = this as SearchWorld;
		await this.getPage(this.platform, 'search').verifyVenuePageSections(
			context.lastVenueName ?? '',
		);
	},
);

Then(
	'the user sees the page title includes {string}',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, title: string) {
		await this.getPage(this.platform, 'search').verifyPageTitle(title);
	},
);

When(
	'the user looks at the event cards on the venue page',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyVenuePageEventCards(
			(this as SearchWorld).lastVenueName ?? '',
		);
	},
);

Then(
	'the user sees event cards show "Today" when the event is today',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyVenuePageEventCards(
			(this as SearchWorld).lastVenueName ?? '',
			{ requireTodayBadge: true },
		);
	},
);

Then(
	'the user sees each event card shows the event name or performer names',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyVenuePageEventCards(
			(this as SearchWorld).lastVenueName ?? '',
		);
	},
);

Then(
	'the user sees each event card shows the city and state',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyVenuePageEventCards(
			(this as SearchWorld).lastVenueName ?? '',
		);
	},
);

Then(
	'the user sees each event card shows the price',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyVenuePageEventCards(
			(this as SearchWorld).lastVenueName ?? '',
		);
	},
);

Then(
	'the user sees the {word} page result listed first',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, entityType: string) {
		await this.getPage(this.platform, 'search').verifyEntityResultFirst(
			entityType,
		);
	},
);

Then(
	'the user sees at least two event cards below it',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyEventCardsBelowEntity();
	},
);

Then(
	'the user sees team results show a sports icon',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(
			this.platform,
			'search',
		).verifyTeamResultsShowSportsIcon();
	},
);

Then(
	'the user sees the sports icon shows the appropriate sport emoji',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		const expectedEmoji = expectedSportsEmojiFor(
			(this as SearchWorld).lastSearchQuery,
		);
		if (!expectedEmoji) {
			throw new Error(
				`No expected sports emoji mapping for "${(this as SearchWorld).lastSearchQuery ?? ''}".`,
			);
		}
		await this.getPage(this.platform, 'search').verifyTeamResultsShowSportsIcon(
			expectedEmoji,
		);
	},
);

Then(
	'the user sees event results show the time in 12-hour format with hour and minutes',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(
			this.platform,
			'search',
		).verifyEventResultsShowTimeIn12HourFormat();
	},
);

Then(
	'the user sees event results show the venue name as visible text',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(
			this.platform,
			'search',
		).verifyEventResultsShowVenueName();
	},
);

Then(
	'the user sees event results show the location with city and state as visible text',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(
			this.platform,
			'search',
		).verifyEventResultsShowLocationWithCityState();
	},
);

Then(
	'the user sees artist results show a performer icon',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(
			this.platform,
			'search',
		).verifyArtistResultsShowPerformerIcon();
	},
);

Then(
	'the user sees venue results show a venue indicator',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(
			this.platform,
			'search',
		).verifyVenueResultsShowVenueIndicator();
	},
);

Given(
	'the user looks at the location filter',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyLocationFilter();
	},
);

Then(
	'the user sees the current location',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyLocationFilter();
	},
);

When(
	'the user presses on the location filter',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').pressLocationFilter();
		await this.getPage(this.platform, 'search').verifyLocationFilter();
	},
);

When(
	'the user presses on the {string} city',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, city: string) {
		await this.getPage(this.platform, 'search').changeLocationFilter(city);
	},
);

Then(
	'the user presses on a different city',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').changeLocationFilter(
			'Los Angeles',
		);
	},
);

Then(
	'the user sees the events list update to show events for the selected city',
	{ timeout: STEP_TIMEOUT },
	async function (this: World) {
		await this.getPage(this.platform, 'search').verifyEventsListUpdated();
	},
);

Then(
	'the user sees {string} followed by a location',
	{ timeout: STEP_TIMEOUT },
	async function (this: World, text: string) {
		await this.getPage(this.platform, 'search').verifyEventsNearText(text);
	},
);
