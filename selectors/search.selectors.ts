// cspell:words itemtype
const SEARCH_INPUT = '//input[@placeholder="Search team, artist or venue"]';
const SEARCH_ROOT = `${SEARCH_INPUT}/ancestor::div[2]`;
const SUGGESTIONS_ROOT = `${SEARCH_ROOT}//div[.//text()[contains(., "Teams Near You") or contains(., "Popular Events Near You") or contains(., "Top Result") or contains(., "Performers") or contains(., "Events") or contains(., "No Results")]]`;

function escapeXPathString(value: string): string {
	if (!value.includes('"')) return `"${value}"`;
	if (!value.includes("'")) return `'${value}'`;

	const parts = value.split('"').map((part) => `"${part}"`);
	return `concat(${parts.join(", '\"', ")})`;
}

function nativeTextSelector(value: string): string {
	const text = escapeXPathString(value);
	return `//*[contains(@content-desc, ${text}) or contains(@name, ${text}) or contains(@label, ${text}) or contains(@text, ${text})]`;
}

function nativeAnyTextSelector(values: string[]): string {
	return values.map(nativeTextSelector).join(' | ');
}

const NATIVE_SEARCH_INPUT =
	// biome-ignore lint/security/noSecrets: XPath selector for native search field automation.
	'//XCUIElementTypeSearchField | //XCUIElementTypeTextField[contains(@name,"Search") or contains(@label,"Search")] | //android.widget.EditText[contains(@text,"Search") or contains(@content-desc,"Search")] | //*[@content-desc="Search"]';
const NATIVE_SEARCH_CHIP_CONTEXT = `(${NATIVE_SEARCH_INPUT})/ancestor::*[self::XCUIElementTypeOther or self::android.view.ViewGroup or self::android.widget.FrameLayout][1]`;

const NATIVE_SEARCH_RESULTS = nativeAnyTextSelector([
	'Top Result',
	'Performers',
	'Venues',
	'Events',
	'Teams Near You',
	'Popular Events Near You',
	'Recently Viewed Events',
	'There were no results',
]);

export const SEARCH_SELECTORS_NATIVE = {
	artistPage: {
		aboutSection: '',
		concertsSection(_artistName: string) {
			return '';
		},
		eventCardArtistName: '',
		eventCardCity: '',
		eventCardDate: '',
		eventCardDay: '',
		eventCardPriceOrGetTickets: '',
		eventCardStateCountry: '',
		eventCards: '',
		eventCardTime: '',
		eventCardVenue: '',
		faqSection: '',
		header(_artistName: string) {
			return '';
		},
		locationFilter: '',
		locationFilterText: '',
		otherConcertsSection: '',
		tourTicketsSection(_artistName: string) {
			return '';
		},
	},
	filters: {
		applyButton(buttonLabel: string) {
			return nativeTextSelector(buttonLabel);
		},
		clearButton: nativeAnyTextSelector(['Clear', 'Reset']),
		dateRangeOption(dateRange: string) {
			return nativeTextSelector(dateRange);
		},
		filterButton: nativeAnyTextSelector(['Filter', 'Filters']),
		filterTag(tag: string) {
			const text = escapeXPathString(tag);
			return `${NATIVE_SEARCH_CHIP_CONTEXT}//*[contains(@name,${text}) or contains(@label,${text}) or contains(@content-desc,${text}) or contains(@text,${text})]`;
		},
		locationOption(location: string) {
			return nativeTextSelector(location);
		},
		overlay: nativeAnyTextSelector(['Filters', 'Location', 'Date']),
		selectedTags: `${NATIVE_SEARCH_CHIP_CONTEXT}//*[contains(@name,"Baltimore") or contains(@label,"Baltimore") or contains(@content-desc,"Baltimore") or contains(@text,"Baltimore") or contains(@name,"New York") or contains(@label,"New York") or contains(@content-desc,"New York") or contains(@text,"New York") or contains(@name,"Los Angeles") or contains(@label,"Los Angeles") or contains(@content-desc,"Los Angeles") or contains(@text,"Los Angeles") or contains(@name,"Today") or contains(@label,"Today") or contains(@content-desc,"Today") or contains(@text,"Today") or contains(@name,"This week") or contains(@label,"This week") or contains(@content-desc,"This week") or contains(@text,"This week") or contains(@name,"This month") or contains(@label,"This month") or contains(@content-desc,"This month") or contains(@text,"This month")]`,
	},
	page: {
		breadcrumbNavigation: '',
		canonicalLink: '',
		mainHeading: nativeAnyTextSelector([
			'Tickets',
			'Events',
			'Schedule',
			'Performers',
			'Venues',
		]),
		sectionHeading(_heading: string) {
			return nativeTextSelector(_heading);
		},
		title: '',
	},
	performerPage: {
		discoverEventsLink: '',
		eventCardDate: '',
		eventCardMatchup: '',
		eventCardName: '',
		eventCardPrice: '',
		eventCards: '',
		eventCardVenue: '',
		noEventsMessage: '',
		performerCardEventCount: '',
		performerCardName: '',
		performerCards: '',
		relatedPerformerCards: '',
	},
	popularEvents: {
		cardDate: nativeAnyTextSelector([',', 'Today', 'Tomorrow']),
		cardEventName: nativeTextSelector('Tickets'),
		cardLocation: nativeTextSelector(','),
		cardPrice: nativeTextSelector('$'),
		cards: nativeAnyTextSelector(['Tickets', '$']),
		cardTime: nativeAnyTextSelector(['AM', 'PM']),
		section: nativeTextSelector('Popular Events Near You'),
	},
	recentlyViewed: {
		events: nativeAnyTextSelector(['Tickets', '$']),
		section: nativeTextSelector('Recently Viewed Events'),
	},
	searchBar: {
		clearButton: nativeAnyTextSelector(['Clear text', 'Clear']),
		closeButton: nativeAnyTextSelector(['Cancel', 'Close', 'Back']),
		icon: nativeTextSelector('Search'),
		input: NATIVE_SEARCH_INPUT,
	},
	searchResults: {
		entityResult(entityType: string) {
			return nativeTextSelector(entityType);
		},
		eventCardsBelow: nativeAnyTextSelector(['Tickets', '$']),
		eventLocation: nativeTextSelector(','),
		eventsSection: nativeTextSelector('Events'),
		eventTime: nativeAnyTextSelector(['AM', 'PM']),
		eventVenueName: nativeAnyTextSelector(['Arena', 'Stadium', 'Center']),
		performerIcon: nativeTextSelector('Performer'),
		performersSection: nativeTextSelector('Performers'),
		seeMoreResults: nativeTextSelector('See more'),
		teamIcon: nativeTextSelector('Team'),
		topResult: nativeTextSelector('Top Result'),
		venueIndicator: nativeTextSelector('Venue'),
	},
	suggestions: {
		container: NATIVE_SEARCH_RESULTS,
		eventCards: nativeAnyTextSelector(['Tickets', '$']),
		noResults: nativeTextSelector('no results'),
		noResultsMessage: nativeTextSelector('no results'),
		resultByName(name: string) {
			return nativeTextSelector(name);
		},
		resultItemsInSection(sectionName: string) {
			return nativeTextSelector(sectionName);
		},
		sectionByName(name: string) {
			return nativeTextSelector(name);
		},
	},
	teamPage: {
		aboutSection(_teamName: string) {
			return '';
		},
		eventCardCity: '',
		eventCardDate: '',
		eventCardDay: '',
		eventCardPrice: '',
		eventCards: '',
		eventCardTeams: '',
		eventCardTime: '',
		eventCardVenue: '',
		header: nativeAnyTextSelector(['Tickets', 'Schedule', 'Games']),
		locationFilter: '',
		locationFilterCityOption(_cityName: string) {
			return '';
		},
		locationFilterCurrentCity: '',
		nearbyEventsSection(_city: string) {
			return '';
		},
		relatedSportEvents(_sport: string) {
			return '';
		},
		scheduleSection(_teamName: string) {
			return '';
		},
	},
	teamsNearYou: {
		section: nativeTextSelector('Teams Near You'),
		tags: nativeAnyTextSelector(['Tickets', 'Team']),
	},
	venuePage: {
		aboutSection(_venueName: string) {
			return '';
		},
		breadcrumbNavigation: '',
		cityLink(_cityName: string) {
			return '';
		},
		discoverEventsLink: '',
		eventCardCityState: '',
		eventCardDate: '',
		eventCardEventName: '',
		eventCardPrice: '',
		eventCards: '',
		eventCardTime: '',
		eventCardTodayIndicator: '',
		eventCardVenueName: '',
		faqSection: '',
		mainHeading(_venueName: string) {
			return '';
		},
		noEventsMessage: '',
		relatedVenueRecommendations: '',
		selectedTab(_tabName: string) {
			return '';
		},
		tab(_tabName: string) {
			return '';
		},
		tryAgainButton: '',
		upcomingEventsList: '',
	},
} as const;

export const SEARCH_SELECTORS_WEB = {
	artistPage: {
		aboutSection:
			'//h2[contains(normalize-space(), "About")] | //h3[contains(normalize-space(), "About")]',
		concertsSection(artistName: string) {
			const title = escapeXPathString(`All ${artistName} Concerts`);
			return `//h2[contains(normalize-space(), ${title})] | //h3[contains(normalize-space(), ${title})]`;
		},
		eventCardArtistName:
			'.//*[contains(normalize-space(), "Tickets") or contains(normalize-space(), "Tour")]',
		eventCardCity: './/*[contains(normalize-space(), ",")][1]',
		eventCardDate:
			'.//*[self::time or self::span][contains(normalize-space(), ",") or contains(normalize-space(), "/") or contains(normalize-space(), "-")]',
		eventCardDay:
			// biome-ignore lint/security/noSecrets: XPath selector text, not a secret.
			'.//*[self::span or self::div][contains(normalize-space(), "Mon") or contains(normalize-space(), "Tue") or contains(normalize-space(), "Wed") or contains(normalize-space(), "Thu") or contains(normalize-space(), "Fri") or contains(normalize-space(), "Sat") or contains(normalize-space(), "Sun")]',
		eventCardPriceOrGetTickets:
			'.//*[contains(normalize-space(), "$") or contains(normalize-space(), "Get Tickets")]',
		eventCardStateCountry: './/*[contains(normalize-space(), ",")][1]',
		eventCards:
			'//a[contains(@href, "/events/") or contains(@href, "/tickets/")]',
		eventCardTime:
			'.//*[contains(normalize-space(), "AM") or contains(normalize-space(), "PM") or contains(normalize-space(), ":")]',
		eventCardVenue:
			'.//*[contains(normalize-space(), "Arena") or contains(normalize-space(), "Stadium") or contains(normalize-space(), "Center") or contains(normalize-space(), "Theatre") or contains(normalize-space(), "Theater")]',
		faqSection:
			'//h2[contains(normalize-space(), "Frequently Asked Questions")] | //h3[contains(normalize-space(), "Frequently Asked Questions")]',
		header(artistName: string) {
			const heading = escapeXPathString(`${artistName} Tickets`);
			return `//h1[contains(normalize-space(), ${heading})]`;
		},
		locationFilter:
			'//button[contains(., "Events near") or contains(., "Location")]',
		locationFilterText:
			'//button[contains(., "Events near") or contains(., "Location")]//span',
		otherConcertsSection:
			'//h2[contains(normalize-space(), "other concert")] | //h3[contains(normalize-space(), "other concert")]',
		tourTicketsSection(artistName: string) {
			const name = escapeXPathString(artistName);
			return `//h2[contains(normalize-space(), ${name}) and contains(normalize-space(), "tour tickets")] | //h3[contains(normalize-space(), ${name}) and contains(normalize-space(), "tour tickets")]`;
		},
	},
	filters: {
		applyButton(buttonLabel: string) {
			const text = escapeXPathString(buttonLabel);
			return `//button[normalize-space()=${text}]`;
		},
		clearButton:
			// biome-ignore lint/security/noSecrets: XPath selector for web filter reset controls.
			'//button[normalize-space()="Clear" or normalize-space()="Reset"]',
		dateRangeOption(dateRange: string) {
			const text = escapeXPathString(dateRange);
			return `//*[self::button or @role="option"][normalize-space()=${text}]`;
		},
		filterButton:
			'//button[contains(@aria-label, "Filter") or contains(normalize-space(), "Filter")]',
		filterTag(tag: string) {
			const text = escapeXPathString(tag);
			return `${SEARCH_ROOT}//*[contains(@data-testid, "filter") or contains(@class, "filter")][contains(normalize-space(), ${text})]`;
		},
		locationOption(location: string) {
			const text = escapeXPathString(location);
			return `//*[self::button or @role="option"][normalize-space()=${text}]`;
		},
		overlay:
			'//*[@role="dialog" and .//*[contains(normalize-space(), "Filter")]]',
		selectedTags: `${SEARCH_ROOT}//*[contains(@data-testid, "filter") or contains(@class, "filter")]`,
	},
	page: {
		// biome-ignore lint/security/noSecrets: CSS selector text, not a secret.
		breadcrumbNavigation: '[itemtype*="BreadcrumbList"]',
		canonicalLink: 'link[rel=canonical]',
		mainHeading: '//h1',
		sectionHeading(heading: string) {
			const text = escapeXPathString(heading);
			return `//h2[contains(text(), ${text})] | //h3[contains(text(), ${text})]`;
		},
		title: '//title',
	},
	performerPage: {
		discoverEventsLink:
			'//a[contains(normalize-space(), "Discover") or contains(normalize-space(), "Find events") or contains(normalize-space(), "Explore events")]',
		eventCardDate:
			'.//*[self::time or self::span][contains(normalize-space(), ",") or contains(normalize-space(), "/") or contains(normalize-space(), "-")]',
		eventCardMatchup:
			'.//*[contains(normalize-space(), " @ ") or contains(normalize-space(), " vs ")]',
		eventCardName: './/*[self::h2 or self::h3 or self::h4 or self::span][1]',
		eventCardPrice:
			'.//*[contains(normalize-space(), "$") or contains(normalize-space(), "Get Tickets")]',
		eventCards:
			'//a[contains(@href, "/events/") or contains(@href, "/tickets/")]',
		eventCardVenue:
			'.//*[contains(normalize-space(), "Arena") or contains(normalize-space(), "Stadium") or contains(normalize-space(), "Center") or contains(normalize-space(), "Park") or contains(normalize-space(), "Theatre") or contains(normalize-space(), "Theater")]',
		noEventsMessage:
			'//*[contains(normalize-space(.), "no events") or contains(normalize-space(.), "No events") or contains(normalize-space(.), "no tickets") or contains(normalize-space(.), "No tickets")]',
		performerCardEventCount:
			'.//*[contains(normalize-space(.), "event") or contains(normalize-space(.), "Event")]',
		performerCardName:
			'.//*[self::h2 or self::h3 or self::h4 or self::span or self::p][normalize-space()][1]',
		performerCards:
			'//a[contains(@href, "/performers/") and not(contains(@href, "/events/"))]',
		relatedPerformerCards: '//a[contains(@href, "/performers/")]',
	},
	popularEvents: {
		cardDate:
			'.//*[self::time or self::span][contains(normalize-space(), ",") or contains(normalize-space(), "/") or contains(normalize-space(), "-")]',
		cardEventName: './/*[self::h3 or self::h4 or self::span][1]',
		cardLocation:
			'.//*[contains(normalize-space(), ",") and contains(normalize-space(), " ")][1]',
		cardPrice: './/*[contains(normalize-space(), "$")]',
		cards: `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][normalize-space()="Popular Events Near You"]/following-sibling::*//a[contains(@href, "/events/") or contains(@href, "/tickets/")]`,
		cardTime:
			'.//*[contains(normalize-space(), "AM") or contains(normalize-space(), "PM") or contains(normalize-space(), ":")]',
		section: `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][normalize-space()="Popular Events Near You"]`,
	},
	recentlyViewed: {
		events: `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][normalize-space()="Recently Viewed Events"]/following-sibling::*//a`,
		section: `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][normalize-space()="Recently Viewed Events"]`,
	},
	searchBar: {
		clearButton: `${SEARCH_INPUT}/following-sibling::button`,
		closeButton: `${SEARCH_INPUT}/ancestor::div[3]//button[last()]`,
		icon: '//*[@data-testid="search-icon"]',
		input: SEARCH_INPUT,
	},
	searchResults: {
		entityResult(entityType: string) {
			const type = escapeXPathString(entityType.toLowerCase());
			return `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][contains(normalize-space(), "Top Result")]/following-sibling::*//a[contains(translate(normalize-space(.), "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"), ${type})][1]`;
		},
		eventCardsBelow: `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][contains(normalize-space(), "Top Result")]/following-sibling::*//a[contains(@href, "/events/") or contains(@href, "/tickets/")]`,
		eventLocation: `${SUGGESTIONS_ROOT}//a//*[contains(normalize-space(), ",") and contains(normalize-space(), " ")][1]`,
		eventsSection: `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][normalize-space()="Events"]`,
		eventTime: `${SUGGESTIONS_ROOT}//a//*[contains(normalize-space(), "AM") or contains(normalize-space(), "PM") or contains(normalize-space(), ":")]`,
		eventVenueName: `${SUGGESTIONS_ROOT}//a//*[contains(normalize-space(), "Arena") or contains(normalize-space(), "Stadium") or contains(normalize-space(), "Center") or contains(normalize-space(), "Theatre") or contains(normalize-space(), "Theater")]`,
		performerIcon: `${SUGGESTIONS_ROOT}//a//*[contains(text(), "🎤") or contains(text(), "🎵") or contains(text(), "🎸") or contains(text(), "🎭")]`,
		performersSection: `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][normalize-space()="Performers"]`,
		seeMoreResults: `${SUGGESTIONS_ROOT}//a[contains(normalize-space(), "See more results")]`,
		teamIcon: `${SUGGESTIONS_ROOT}//a//*[contains(text(), "🏀") or contains(text(), "🏈") or contains(text(), "⚾") or contains(text(), "⚽") or contains(text(), "🏒") or contains(text(), "🎾")]`,
		topResult: `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][contains(normalize-space(), "Top Result")]`,
		venueIndicator: `${SUGGESTIONS_ROOT}//a//*[contains(translate(normalize-space(.), "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"), "venue")]`,
	},
	suggestions: {
		container: SUGGESTIONS_ROOT,
		eventCards: `${SUGGESTIONS_ROOT}//a[contains(@href, "/events/") or contains(@href, "/tickets/")]`,
		noResults: `${SUGGESTIONS_ROOT}//*[contains(translate(normalize-space(.), "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"), "no results")]`,
		noResultsMessage: `${SUGGESTIONS_ROOT}//*[contains(translate(normalize-space(.), "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"), "no results")]`,
		resultByName(name: string) {
			return `${SUGGESTIONS_ROOT}//a[contains(normalize-space(.), ${escapeXPathString(name)})]`;
		},
		resultItemsInSection(sectionName: string) {
			const section = escapeXPathString(sectionName);
			return `(${SUGGESTIONS_ROOT}//*[self::h2 or self::h3 or self::p or self::span][contains(normalize-space(), ${section})]/following-sibling::*//a | ${SUGGESTIONS_ROOT}//*[self::h2 or self::h3 or self::p or self::span][contains(normalize-space(), ${section})]/parent::*//a)`;
		},
		sectionByName(name: string) {
			return `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3 or self::p or self::span][contains(normalize-space(), ${escapeXPathString(name)})]`;
		},
	},
	teamPage: {
		aboutSection(teamName: string) {
			const name = escapeXPathString(teamName);
			return `//h2[contains(normalize-space(), "About") and contains(normalize-space(), ${name})] | //h3[contains(normalize-space(), "About") and contains(normalize-space(), ${name})]`;
		},
		eventCardCity: './/*[contains(normalize-space(), ",")][1]',
		eventCardDate:
			'.//*[self::time or self::span][contains(normalize-space(), ",") or contains(normalize-space(), "/") or contains(normalize-space(), "-")]',
		eventCardDay:
			// biome-ignore lint/security/noSecrets: XPath selector text, not a secret.
			'.//*[self::span or self::div][contains(normalize-space(), "Mon") or contains(normalize-space(), "Tue") or contains(normalize-space(), "Wed") or contains(normalize-space(), "Thu") or contains(normalize-space(), "Fri") or contains(normalize-space(), "Sat") or contains(normalize-space(), "Sun")]',
		eventCardPrice: './/*[contains(normalize-space(), "$")]',
		eventCards:
			'//a[contains(@href, "/events/") or contains(@href, "/tickets/")]',
		eventCardTeams:
			'.//*[contains(normalize-space(), " @ ") or contains(normalize-space(), " vs ")]',
		eventCardTime:
			'.//*[contains(normalize-space(), "AM") or contains(normalize-space(), "PM") or contains(normalize-space(), ":")]',
		eventCardVenue:
			'.//*[contains(normalize-space(), "Arena") or contains(normalize-space(), "Stadium") or contains(normalize-space(), "Center") or contains(normalize-space(), "Theatre") or contains(normalize-space(), "Theater")]',
		header: '//h1',
		locationFilter:
			'//button[contains(., "Events near") or contains(., "Location")]',
		locationFilterCityOption(cityName: string) {
			const city = escapeXPathString(cityName);
			return `//button[contains(., "Events near") or contains(., "Location")]/following::button[normalize-space()=${city}][1] | //li//button[normalize-space()=${city}]`;
		},
		locationFilterCurrentCity:
			'//button[contains(., "Events near") or contains(., "Location")]//span',
		nearbyEventsSection(city: string) {
			const heading = escapeXPathString(`Events near ${city}`);
			return `//h2[contains(normalize-space(), ${heading})] | //h3[contains(normalize-space(), ${heading})]`;
		},
		relatedSportEvents(sport: string) {
			const name = escapeXPathString(sport);
			return `//h2[contains(normalize-space(), ${name}) and contains(normalize-space(), "Events")] | //h3[contains(normalize-space(), ${name}) and contains(normalize-space(), "Events")]`;
		},
		scheduleSection(teamName: string) {
			const heading = escapeXPathString(`All ${teamName} Games`);
			return `//h2[contains(normalize-space(), ${heading})] | //h3[contains(normalize-space(), ${heading})]`;
		},
	},
	teamsNearYou: {
		section: `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][normalize-space()="Teams Near You"]`,
		tags: `${SUGGESTIONS_ROOT}//*[self::h2 or self::h3][normalize-space()="Teams Near You"]/following-sibling::*//a`,
	},
	venuePage: {
		aboutSection(venueName: string) {
			const name = escapeXPathString(venueName);
			return `//h2[contains(normalize-space(), "About") and contains(normalize-space(), ${name})] | //h3[contains(normalize-space(), "About") and contains(normalize-space(), ${name})]`;
		},
		breadcrumbNavigation:
			'//nav[contains(@aria-label, "Breadcrumb") or contains(@aria-label, "breadcrumb")] | //a[contains(@href, "/venues/")]/ancestor::nav',
		cityLink(cityName: string) {
			const city = escapeXPathString(cityName);
			return `//a[contains(normalize-space(), ${city}) and (contains(@href, "/chicago") or contains(@href, "/city") or contains(@href, "/metros") or contains(@href, "/region"))]`;
		},
		discoverEventsLink:
			'//a[contains(normalize-space(), "Discover") or contains(normalize-space(), "events")]',
		eventCardCityState: './/*[contains(normalize-space(), ",")][1]',
		eventCardDate:
			'.//*[self::time or self::span][contains(normalize-space(), ",") or contains(normalize-space(), "/") or contains(normalize-space(), "-")]',
		eventCardEventName: './/*[self::h3 or self::h4 or self::span][1]',
		eventCardPrice: './/*[contains(normalize-space(), "$")]',
		eventCards:
			'//a[contains(@href, "/events/") or contains(@href, "/tickets/")]',
		eventCardTime:
			'.//*[contains(normalize-space(), "AM") or contains(normalize-space(), "PM") or contains(normalize-space(), ":")]',
		eventCardTodayIndicator: './/*[contains(normalize-space(), "Today")]',
		eventCardVenueName:
			'.//*[contains(normalize-space(), "Arena") or contains(normalize-space(), "Stadium") or contains(normalize-space(), "Center") or contains(normalize-space(), "Theatre") or contains(normalize-space(), "Theater")]',
		faqSection:
			'//h2[contains(normalize-space(), "Frequently Asked Questions")] | //h3[contains(normalize-space(), "Frequently Asked Questions")]',
		mainHeading(venueName: string) {
			return `//h1[contains(normalize-space(), ${escapeXPathString(`${venueName} Events`)})]`;
		},
		noEventsMessage:
			'//*[contains(normalize-space(), "No upcoming events") or contains(normalize-space(), "no upcoming events")]',
		relatedVenueRecommendations:
			'//h2[contains(normalize-space(), "Related") or contains(normalize-space(), "Venues")] | //h3[contains(normalize-space(), "Related") or contains(normalize-space(), "Venues")]',
		selectedTab(tabName: string) {
			const label = escapeXPathString(tabName);
			return `//*[@role="tab" and normalize-space()=${label} and (@aria-selected="true" or contains(@class, "active") or contains(@class, "selected"))] | //button[normalize-space()=${label} and (@aria-selected="true" or contains(@class, "active") or contains(@class, "selected"))]`;
		},
		tab(tabName: string) {
			const label = escapeXPathString(tabName);
			return `//*[@role="tab" and normalize-space()=${label}] | //button[normalize-space()=${label}] | //a[normalize-space()=${label}]`;
		},
		tryAgainButton:
			'//button[contains(normalize-space(), "Try Again")] | //button[contains(normalize-space(), "Retry")]',
		upcomingEventsList:
			'//h2[contains(normalize-space(), "Upcoming")] | //h3[contains(normalize-space(), "Upcoming")]',
	},
} as const;
