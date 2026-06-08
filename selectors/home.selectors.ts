// cspell:words XCUI

function nativeTextSelector(text: string): string {
	const lit = xpathLiteral(text);
	return `//*[contains(@content-desc,${lit}) or contains(@name,${lit}) or contains(@label,${lit}) or contains(@text,${lit})]`;
}

function nativeAnyTextSelector(texts: string[]): string {
	return texts.map(nativeTextSelector).join(' | ');
}

function nativeSectionHeading(sectionName: string): string {
	const canonical =
		sectionName === 'Other Categories' ? 'Categories' : sectionName;
	const alternates: string[] = [];
	if (sectionName === 'Recently viewed') {
		alternates.push('Recently Viewed');
	}
	if (sectionName === 'Events Under $50') {
		alternates.push('Events under $50');
	}
	return [canonical, ...alternates].map(nativeTextSelector).join(' | ');
}

const NATIVE_DISCOVERY_TILE =
	// biome-ignore lint/security/noSecrets: XPath selector for native discovery event tiles.
	'//*[contains(@content-desc,"DiscoveryTileTouchable") or contains(@name,"DiscoveryTileTouchable") or contains(@label,"DiscoveryTileTouchable") or contains(@resource-id,"DiscoveryTileTouchable")]';

const ANDROID_FAVORITE_PREDICATES = [
	'contains(@content-desc,"Favorite")',
	'contains(@resource-id,"Favorite")',
	'contains(@text,"Favorite")',
	'contains(@content-desc,"favorite")',
	'contains(@resource-id,"favorite")',
	'contains(@text,"favorite")',
	'contains(@content-desc,"Heart")',
	'contains(@resource-id,"Heart")',
].join(' or ');
const IOS_FAVORITE_PREDICATES = [
	'contains(@label,"Favorite")',
	'contains(@name,"Favorite")',
	'contains(@value,"Favorite")',
	'contains(@label,"favorite")',
	'contains(@name,"favorite")',
	'contains(@value,"favorite")',
	'contains(@label,"Heart")',
	'contains(@name,"Heart")',
].join(' or ');
const DISCOVERY_TILE_TEST_ID = ['Discovery', 'Tile', 'Touchable'].join('');
const ANDROID_DISCOVERY_CARD_PREDICATES = [
	`@content-desc="${DISCOVERY_TILE_TEST_ID}"`,
	`contains(@resource-id,"${DISCOVERY_TILE_TEST_ID}")`,
].join(' or ');
const IOS_DISCOVERY_CARD_PREDICATES = [
	`@label="${DISCOVERY_TILE_TEST_ID}"`,
	`@name="${DISCOVERY_TILE_TEST_ID}"`,
].join(' or ');

function androidDiscoveryCardFavoriteIcon(cardIndex: number): string {
	return `((//*[${ANDROID_DISCOVERY_CARD_PREDICATES}])[${cardIndex}]//*[${ANDROID_FAVORITE_PREDICATES}])[1]`;
}

function iosDiscoveryCardFavoriteIcon(cardIndex: number): string {
	return `((//*[${IOS_DISCOVERY_CARD_PREDICATES}])[${cardIndex}]//*[${IOS_FAVORITE_PREDICATES}])[1]`;
}

function androidDetailFavoriteIcon(): string {
	return `(//*[${ANDROID_FAVORITE_PREDICATES} and not(ancestor::*[${ANDROID_DISCOVERY_CARD_PREDICATES}])])[1]`;
}

function iosDetailFavoriteIcon(): string {
	return `(//*[${IOS_FAVORITE_PREDICATES} and not(ancestor::*[${IOS_DISCOVERY_CARD_PREDICATES}])])[1]`;
}

const HOME_SELECTORS_NATIVE_DISCOVER = {
	appStoreLink(_label: string) {
		return '';
	},
	artistCard: NATIVE_DISCOVERY_TILE,
	artistCardName: nativeTextSelector('events'),
	carouselNextButton: '',
	carouselPrevButton: '',
	categoriesSection: nativeSectionHeading('Other Categories'),
	categoryLink(_name: string) {
		return nativeTextSelector(_name);
	},
	copyrightText: '',
	eventCard: NATIVE_DISCOVERY_TILE,
	eventCardDate: nativeTextSelector(','),
	eventCardFavoriteIcon: '',
	eventCardPrice: nativeTextSelector('$'),
	eventCardTitle: NATIVE_DISCOVERY_TILE,
	eventCardVenue: NATIVE_DISCOVERY_TILE,
	favoriteIcon: '',
	featureCard(_name: string) {
		return nativeTextSelector(_name);
	},
	footer: '',
	footerSectionLinks(_name: string) {
		return '';
	},
	guaranteeIcon: nativeTextSelector('Guarantee'),
	hamburgerMenuButton: '',
	loginButton: '',
	mainNavMenu: '',
	marketingEmailCapture: {
		dismissNoThanksButton: '',
	},
	navItem(_label: string) {
		return '';
	},
	navSubMenu(_label: string) {
		return '';
	},
	performerCardFavoriteIcon: '',
	phoneInput: '',
	popularEventsMetroButton: '',
	scheduleEventCard: '',
	scheduleEventDateText: '',
	scheduleEventLocationText: '',
	scheduleEventNameText: '',
	scheduleEventPriceText: '',
	scheduleEventTimeText: '',
	scheduleGreenPriceText: '',
	scheduleHeaderImage: '',
	scheduleSelectedTab(_label: string) {
		return '';
	},
	scheduleTab(_label: string) {
		return '';
	},
	scheduleText(_text: string) {
		return '';
	},
	searchBox: '',
	teamCard: NATIVE_DISCOVERY_TILE,
	teamCardName: nativeTextSelector('events'),
	testimonialCard: '',
} as const;

export const HOME_SELECTORS_NATIVE_ANDROID = {
	...HOME_SELECTORS_NATIVE_DISCOVER,
	buyTab: '~Discover, tab, 1 of 5',
	event: {
		desktopPopularEvent(_eventNumber: number) {
			return '';
		},
		mobilePopularEvent(_eventNumber: number) {
			return '';
		},
		popular(eventNumber: number) {
			return `(//android.widget.ImageView[@resource-id="OptimizedBackgroundImage"])[${eventNumber}]`;
		},
	},
	eventCardFavoriteIcon: androidDiscoveryCardFavoriteIcon(1),
	favoriteIcon: androidDetailFavoriteIcon(),
	// biome-ignore lint/security/noSecrets: accessibility id for automation
	firstListingCard: '~DiscoveryTileTouchable',
	metro: {
		closeButton: nativeAnyTextSelector(['CANCEL', 'Cancel', 'X']),
		desktopList(_metroName: string) {
			return '';
		},
		desktopSelector: '',
		desktopTitle: '',
		dropdownContentRoot: nativeAnyTextSelector([
			'Where?',
			'Use Current Location',
			'Use My Location',
		]),
		dropdownPanel: nativeAnyTextSelector([
			'Where?',
			'Use Current Location',
			'Use My Location',
		]),
		mobileDropdownContentRoot: nativeAnyTextSelector([
			'Where?',
			'Use Current Location',
			'Use My Location',
		]),
		mobileDropdownListRoot: nativeAnyTextSelector([
			'Where?',
			'Use Current Location',
			'Use My Location',
		]),
		mobileList(metroName: string) {
			return nativeTextSelector(metroName);
		},
		mobileMetroDisplayFallback: '',
		mobileSelector: nativeAnyTextSelector([
			'Albuquerque',
			'Atlanta',
			'Austin',
			'Knoxville',
			'Nashville',
			'Seattle',
			'Popular Events',
		]),
		mobileTitle: nativeTextSelector('Where?'),
		myappLogo: '',
		popularEventsHeading: nativeTextSelector('Popular Events'),
	},
	/** the app All-in Pricing modal (web QA); unused on native. */
	myappAllInPricing: {
		closeButton: '',
	},
	notificationPrompt: '//android.widget.Button[@text="Allow"]',
	performerCardFavoriteIcon: androidDiscoveryCardFavoriteIcon(2),
	profileTab: '~Profile, tab, 5 of 5',
	scheduleEventCard:
		// biome-ignore lint/security/noSecrets: XPath selector for native schedule event cards.
		'//*[@resource-id="EventCard" or @content-desc="EventCard"]',
	scheduleEventDateText:
		'.//*[contains(@content-desc,"date") or contains(@content-desc,"Date") or contains(@resource-id,"Date") or contains(@resource-id,"date") or contains(@text,"Jan") or contains(@text,"Feb") or contains(@text,"Mar") or contains(@text,"Apr") or contains(@text,"May") or contains(@text,"Jun") or contains(@text,"Jul") or contains(@text,"Aug") or contains(@text,"Sep") or contains(@text,"Oct") or contains(@text,"Nov") or contains(@text,"Dec")]',
	scheduleEventLocationText:
		'.//*[contains(@content-desc,"venue") or contains(@content-desc,"Venue") or contains(@content-desc,"location") or contains(@content-desc,"Location") or contains(@resource-id,"Venue") or contains(@resource-id,"venue") or contains(@resource-id,"Location") or contains(@resource-id,"location")]',
	scheduleEventNameText:
		'.//*[contains(@content-desc,"name") or contains(@content-desc,"Name") or contains(@content-desc,"title") or contains(@content-desc,"Title") or contains(@resource-id,"Name") or contains(@resource-id,"name") or contains(@resource-id,"Title") or contains(@resource-id,"title")]',
	scheduleEventPriceText:
		'.//*[contains(@content-desc,"$") or contains(@text,"$") or contains(@resource-id,"Price") or contains(@resource-id,"price")]',
	scheduleEventTimeText:
		'.//*[contains(@content-desc,"time") or contains(@content-desc,"Time") or contains(@resource-id,"Time") or contains(@resource-id,"time") or contains(@text,"PM") or contains(@text,"AM")]',
	scheduleGreenPriceText:
		'.//*[contains(@resource-id,"PriceGreen") or contains(@resource-id,"price-green") or contains(@content-desc,"price-green") or contains(@content-desc,"green-price")]',
	scheduleHeaderImage:
		'//*[contains(@content-desc,"logo") or contains(@content-desc,"Logo") or contains(@resource-id,"Image")]',
	scheduleSelectedTab(label: string) {
		const lit = xpathLiteral(label);
		return `//*[(self::android.widget.Button or self::android.widget.TextView or self::android.view.ViewGroup) and (@selected="true" or @checked="true" or (@content-desc=concat(${lit}, ", selected"))) and not(contains(@content-desc,"not selected")) and (@text=${lit} or @content-desc=${lit} or @content-desc=concat(${lit}, ", selected"))]`;
	},
	scheduleTab(label: string) {
		const lit = xpathLiteral(label);
		return `//*[contains(@content-desc,${lit}) or @text=${lit} or contains(@text,${lit})]`;
	},
	scheduleText(text: string) {
		const lit = xpathLiteral(text);
		return `//*[contains(@content-desc,${lit}) or @text=${lit} or contains(@text,${lit})]`;
	},
	sectionFirstEventLink(_sectionName: string) {
		return NATIVE_DISCOVERY_TILE;
	},
	sectionHeading(_sectionName: string) {
		return nativeSectionHeading(_sectionName);
	},
	seeAllHeaderAction:
		// biome-ignore lint/security/noSecrets: XPath for automation (See all header)
		'(//android.widget.TextView[@resource-id="HeaderActionText"])[1]',
	tabBar: {
		buy: '~Discover, tab, 1 of 5',
		profile: '~Profile, tab, 5 of 5',
		sell: '~Sell, tab, 3 of 5',
		tickets: '~Tickets, tab, 4 of 5',
	},
} as const;

export const HOME_SELECTORS_NATIVE_IOS = {
	...HOME_SELECTORS_NATIVE_DISCOVER,
	buyTab: '~Discover, tab, 1 of 5',
	event: {
		desktopPopularEvent(_eventNumber: number) {
			return '';
		},
		mobilePopularEvent(_eventNumber: number) {
			return '';
		},
		popular(eventNumber: number) {
			return `(//XCUIElementTypeImage[@name="OptimizedBackgroundImage"])[${eventNumber}]`;
		},
	},
	eventCardFavoriteIcon: iosDiscoveryCardFavoriteIcon(1),
	favoriteIcon: iosDetailFavoriteIcon(),
	// biome-ignore lint/security/noSecrets: accessibility id for automation
	firstListingCard: '~DiscoveryTileTouchable',
	metro: {
		closeButton: nativeAnyTextSelector(['CANCEL', 'Cancel', 'X']),
		desktopList(_metroName: string) {
			return '';
		},
		desktopSelector: '',
		desktopTitle: '',
		dropdownContentRoot: nativeAnyTextSelector([
			'Where?',
			'Use Current Location',
			'Use My Location',
		]),
		dropdownPanel: nativeAnyTextSelector([
			'Where?',
			'Use Current Location',
			'Use My Location',
		]),
		mobileDropdownContentRoot: nativeAnyTextSelector([
			'Where?',
			'Use Current Location',
			'Use My Location',
		]),
		mobileDropdownListRoot: nativeAnyTextSelector([
			'Where?',
			'Use Current Location',
			'Use My Location',
		]),
		mobileList(metroName: string) {
			return nativeTextSelector(metroName);
		},
		mobileMetroDisplayFallback: '',
		mobileSelector: nativeAnyTextSelector([
			'Albuquerque',
			'Atlanta',
			'Austin',
			'Knoxville',
			'Nashville',
			'Seattle',
			'Popular Events',
		]),
		mobileTitle: nativeTextSelector('Where?'),
		myappLogo: '',
		popularEventsHeading: nativeTextSelector('Popular Events'),
	},
	notificationPrompt: '~Allow',
	performerCardFavoriteIcon: iosDiscoveryCardFavoriteIcon(2),
	profileTab: '~Profile, tab, 5 of 5',
	scheduleEventCard:
		// biome-ignore lint/security/noSecrets: XPath selector for native schedule event cards.
		'//*[@name="EventCard" or @label="EventCard"]',
	scheduleEventDateText:
		'.//*[contains(@name,"date") or contains(@name,"Date") or contains(@label,"date") or contains(@label,"Date") or contains(@label,"Jan") or contains(@label,"Feb") or contains(@label,"Mar") or contains(@label,"Apr") or contains(@label,"May") or contains(@label,"Jun") or contains(@label,"Jul") or contains(@label,"Aug") or contains(@label,"Sep") or contains(@label,"Oct") or contains(@label,"Nov") or contains(@label,"Dec")]',
	scheduleEventLocationText:
		'.//*[contains(@name,"venue") or contains(@name,"Venue") or contains(@name,"location") or contains(@name,"Location") or contains(@label,"venue") or contains(@label,"Venue") or contains(@label,"location") or contains(@label,"Location")]',
	scheduleEventNameText:
		'.//*[contains(@name,"name") or contains(@name,"Name") or contains(@name,"title") or contains(@name,"Title") or contains(@label,"name") or contains(@label,"Name") or contains(@label,"title") or contains(@label,"Title")]',
	scheduleEventPriceText:
		'.//*[contains(@name,"$") or contains(@label,"$") or contains(@name,"price") or contains(@name,"Price") or contains(@label,"price") or contains(@label,"Price")]',
	scheduleEventTimeText:
		'.//*[contains(@name,"time") or contains(@name,"Time") or contains(@label,"time") or contains(@label,"Time") or contains(@label,"PM") or contains(@label,"AM")]',
	scheduleGreenPriceText:
		'.//*[contains(@name,"PriceGreen") or contains(@name,"price-green") or contains(@label,"PriceGreen") or contains(@label,"price-green") or contains(@label,"green-price") or contains(@name,"green-price")]',
	scheduleHeaderImage:
		'//*[contains(@name,"logo") or contains(@name,"Logo") or contains(@label,"logo") or contains(@label,"Logo") or contains(@type,"Image")]',
	scheduleSelectedTab(label: string) {
		const lit = xpathLiteral(label);
		return `//*[(self::XCUIElementTypeButton or self::XCUIElementTypeStaticText or self::XCUIElementTypeOther) and (@selected="true" or @value="1" or @name=concat(${lit}, ", selected") or @label=concat(${lit}, ", selected")) and not(contains(@name,"not selected")) and not(contains(@label,"not selected")) and (@name=${lit} or @label=${lit} or @name=concat(${lit}, ", selected") or @label=concat(${lit}, ", selected"))]`;
	},
	scheduleTab(label: string) {
		const lit = xpathLiteral(label);
		return `//*[contains(@name,${lit}) or contains(@label,${lit})]`;
	},
	scheduleText(text: string) {
		const lit = xpathLiteral(text);
		return `//*[contains(@name,${lit}) or contains(@label,${lit})]`;
	},
	sectionFirstEventLink(_sectionName: string) {
		return NATIVE_DISCOVERY_TILE;
	},
	sectionHeading(_sectionName: string) {
		return nativeSectionHeading(_sectionName);
	},
	seeAllHeaderAction: '',
	tabBar: {
		buy: '~Discover, tab, 1 of 5',
		profile: '~Profile, tab, 5 of 5',
		sell: '~Sell, tab, 3 of 5',
		tickets: '~Tickets, tab, 4 of 5',
	},
} as const;

export type HomeSelectorsNativeFlat =
	| typeof HOME_SELECTORS_NATIVE_ANDROID
	| typeof HOME_SELECTORS_NATIVE_IOS;

const METRO_BTN = "//button[@aria-label='Select metro area']";
const METRO_BOX = "//div[@data-testid='metro-picker-container']";

/** Returns an XPath string literal safe for interpolation (handles apostrophes in text e.g. "Can't Miss"). */
export function xpathLiteral(s: string): string {
	if (!s.includes("'")) return `'${s}'`;
	const parts = s
		.split("'")
		.map((seg) => `'${seg}'`)
		.join(', "\'", ');
	return `concat(${parts})`;
}
export const HOME_SELECTORS_WEB = {
	// Discover / home page additions
	appStoreLink(label: string) {
		// Use href-based fallbacks scoped to the platform: Apple App Store vs Google Play.
		// A combined fallback would match all app links regardless of which label is requested.
		const isApple = label.toLowerCase().includes('apple');
		const hrefFallback = isApple
			? `//a[contains(@href,'apps.apple.com')]`
			: `//a[contains(@href,'play.google.com')]`;
		return `//a[@aria-label=${xpathLiteral(label)}] | ${hrefFallback}`;
	},
	artistCard: `//ul[@data-testid='list-carousel']//li[.//a[contains(@href,'/performers/')]]`,
	artistCardName: `(//ul[@data-testid='list-carousel']//li//a)[1]//*[contains(@class,'name') or contains(@class,'title')]`,
	carouselNextButton: `//button[@aria-label='Next items'] | //button[contains(@aria-label,'Next')]`,
	carouselPrevButton: `//button[@aria-label='Previous items'] | //button[contains(@aria-label,'Previous')]`,
	categoriesSection: `//h2[normalize-space()='Categories']/ancestor::section[1] | //h1[normalize-space()='Categories']/ancestor::section[1]`,
	categoryFeedEventCard(name: string) {
		const lit = xpathLiteral(name);
		const heading = `//*[self::h1 or self::h2 or @role='heading'][contains(normalize-space(),${lit})]`;
		return `(${heading}/ancestor::section[.//ul[@data-testid='list-carousel']][1]//ul[@data-testid='list-carousel']//li//a)[1]`;
	},
	categoryLink(name: string) {
		const lit = xpathLiteral(name);
		const categoriesSection = `//*[self::h1 or self::h2][normalize-space()='Categories']/ancestor::section[1]`;
		return `${categoriesSection}//a[normalize-space()=${lit}] | ${categoriesSection}//*[@data-testid='category-link'][normalize-space()=${lit}] | ${categoriesSection}//a[contains(@href,'/') and normalize-space()=${lit}]`;
	},
	categoryRail: `//*[not(self::header or self::footer or self::nav)][not(ancestor::header or ancestor::footer or ancestor::nav)][.//*[self::a or self::button][normalize-space()='Sports']][.//*[self::a or self::button][normalize-space()='Music']][.//*[self::a or self::button][normalize-space()='Shows']]`,
	categoryTab(name: string) {
		const lit = xpathLiteral(name);
		return `(${HOME_SELECTORS_WEB.categoryRail})[last()]//*[self::a or self::button][normalize-space()=${lit}][not(ancestor::*[@aria-hidden='true'])]`;
	},
	copyrightText: `//footer//*[contains(.,'©') or contains(.,'the app')]`,
	event: {
		desktopPopularEvent(eventNumber: number) {
			return `${METRO_BTN}/ancestor::section[1]//ul[@data-testid='list-carousel']//li[${eventNumber}]//a`;
		},
		mobilePopularEvent(eventNumber: number) {
			return `(//ul[@data-testid='list-carousel'])[1]//li[${eventNumber}]//a`;
		},
	},
	eventCard: `//ul[@data-testid='list-carousel']//li//a`,
	eventCardDate: `(//ul[@data-testid='list-carousel']//li//a)[1]//*[contains(@class,'date')] | (//ul[@data-testid='list-carousel']//li//a)[1]//time`,
	eventCardPrice: `(//ul[@data-testid='list-carousel']//li//a)[1]//*[contains(@class,'price')]`,
	eventCardTitle: `(//ul[@data-testid='list-carousel']//li//a)[1]//*[contains(@class,'title')] | (//ul[@data-testid='list-carousel']//li//a)[1]//h3 | (//ul[@data-testid='list-carousel']//li//a)[1]//*[contains(@class,'event-name')]`,
	eventCardVenue: `(//ul[@data-testid='list-carousel']//li//a)[1]//*[contains(@class,'venue')]`,
	featureCard(name: string) {
		return `//*[normalize-space()=${xpathLiteral(name)}]/ancestor::*[contains(@class,'feature') or contains(@class,'card') or contains(@class,'item')][1] | //h3[normalize-space()=${xpathLiteral(name)}] | //h4[normalize-space()=${xpathLiteral(name)}]`;
	},
	footer: `//footer`,
	footerSectionLinks(name: string) {
		const lit = xpathLiteral(name);
		// Require the matched container to have descendant anchors — prevents the section
		// heading itself from satisfying the check when the link list is missing.
		return `//footer//*[normalize-space()=${lit}]/following-sibling::ul[.//a] | //footer//*[normalize-space()=${lit}]/following-sibling::div[.//a]`;
	},
	guaranteeIcon: `//*[@data-testid='myapp-guarantee'] | //*[contains(@class,'guarantee-icon')] | //*[contains(@aria-label,'Guarantee')] | //*[contains(normalize-space(),'the app Guarantee')] | //*[contains(normalize-space(),'All-In Pricing')]`,
	hamburgerMenuButton: `//button[@aria-label='Open navigation menu'] | //button[@aria-label='Open menu'] | //button[@aria-label='Menu'] | //*[@data-testid='hamburger-menu'] | //button[contains(@aria-label,'navigation menu')]`,
	loginButton: `header button:has-text("Log In"):visible, header a:has-text("Log In"):visible, header [data-testid='header-login-button']:visible`,
	mainNavMenu: `//*[@role='navigation'] | //nav[not(@aria-hidden='true')]`,
	/** First-order / email capture overlay (web QA). */
	marketingEmailCapture: {
		// Match both the "No thanks, I'll pay full price" link AND the corner X
		// close button so a dialog with either control gets dismissed.
		dismissNoThanksButton: `//dialog//*[self::button or self::a][contains(normalize-space(.), 'No thanks')] | //div[@role='dialog']//*[self::button or self::a][contains(normalize-space(.), 'No thanks')] | //dialog//button[@aria-label='Close' or @aria-label='Close dialog' or @aria-label='close' or @data-testid='dialog-button-close' or @data-testid='dialog-close' or @data-testid='close'] | //div[@role='dialog']//button[@aria-label='Close' or @aria-label='Close dialog' or @aria-label='close' or @data-testid='dialog-button-close' or @data-testid='dialog-close' or @data-testid='close']`,
	},
	metro: {
		closeButton: `${METRO_BOX}//*[@data-testid='close-line-icon'] | ${METRO_BOX}//button[@aria-label='Close'] | ${METRO_BOX}//button[contains(@class,'close')] | //h2[contains(.,'Location')]/following::*[@data-testid='close-line-icon'][1] | //h2[contains(.,'Location')]/following::button[@aria-label='Close'][1]`,
		desktopList(metroName: string) {
			const lit = xpathLiteral(metroName);
			return `//*[@role='listbox']//*[normalize-space()=${lit}] | ${METRO_BOX}//*[normalize-space()=${lit}] | ${METRO_BTN}//*[normalize-space()=${lit}]`;
		},
		desktopSelector: METRO_BTN,
		dropdownContentRoot: METRO_BTN,
		dropdownPanel: `${METRO_BTN}//*[normalize-space()='Use My Location'] | ${METRO_BOX}//*[normalize-space()='Use My Location'] | //*[@role='listbox']//*[normalize-space()='Use My Location'] | //*[normalize-space()='Use My Location']`,
		mobileDropdownContentRoot: METRO_BOX,
		mobileDropdownListRoot: `//*[@role='listbox'] | //*[normalize-space()='Use My Location']/parent::*`,
		mobileList(metroName: string) {
			const lit = xpathLiteral(metroName);
			return `//*[@role='listbox']//*[normalize-space()=${lit}] | ${METRO_BOX}//*[normalize-space()=${lit}] | //a[contains(@href,'cities')]/span[normalize-space()=${lit}]`;
		},
		/** Metro trigger when container may be hidden (e.g. after back on mobile). */
		mobileMetroDisplayFallback: `//button[contains(@aria-label,'metro') or contains(@aria-label,'Location')] | //*[@aria-label='Select metro area']`,
		mobileSelector: `${METRO_BOX}//button | ${METRO_BOX}//a | ${METRO_BOX}`,
		myappLogo: `//header//a[.//img or .//svg][contains(@href,'/')] | //header//a[contains(@href,'/') or contains(@href,'myapp')] | //*[@role='banner']//a[contains(@href,'/') or contains(@href,'myapp')] | (//header//a)[1] | //*[contains(@class,'header')]//a[.//img or .//svg or contains(@href,'/') or contains(@href,'myapp')]`,
		/** Heading that shows "Popular Events in {metro}" on mobile (used to assert metro when trigger is not visible). */
		popularEventsHeading: `//h2[contains(.,'Popular Events')] | //h1[contains(.,'Popular Events')]`,
	},
	/** the app All-in Pricing — dismiss with X (web-qa home / discover). */
	myappAllInPricing: {
		closeButton: `//dialog[.//*[contains(normalize-space(.),'the app All-in Pricing') or contains(normalize-space(.),'All-in Pricing')]]//button[@data-testid='dialog-button-close'] | //div[@role='dialog'][.//*[contains(.,'the app All-in Pricing') or contains(.,'All-in Pricing')]]//button[@data-testid='dialog-button-close'] | //dialog[.//*[contains(.,'the app All-in Pricing') or contains(.,'All-in Pricing')]]//button[@aria-label='Close' or @aria-label='Close dialog'] | //div[@role='dialog'][.//*[contains(.,'the app All-in Pricing') or contains(.,'All-in Pricing')]]//button[@aria-label='Close' or @aria-label='Close dialog']`,
	},
	navItem(label: string) {
		return `//nav//button[normalize-space()=${xpathLiteral(label)}] | //nav//a[normalize-space()=${xpathLiteral(label)}] | //*[@role='navigation']//button[normalize-space()=${xpathLiteral(label)}]`;
	},
	navSubMenu(label: string) {
		return `//*[@role='menu'][.//*[normalize-space()=${xpathLiteral(label)}]] | //*[contains(@class,'submenu') or contains(@class,'sub-menu') or contains(@class,'dropdown')][.//*[normalize-space()=${xpathLiteral(label)}]] | //*[@aria-label=${xpathLiteral(label)}]/following::*[@role='menu'][1]`;
	},
	phoneInput: `//input[@type='tel'] | //input[contains(@placeholder,'phone') or contains(@placeholder,'Phone') or contains(@placeholder,'number')]`,
	popularEventsMetroButton: `//h2[contains(.,'Popular Events')]//button | //h1[contains(.,'Popular Events')]//button | //h2[contains(.,'Popular Events')]/following::button[1] | //h1[contains(.,'Popular Events')]/following::button[1] | ${METRO_BTN} | //*[@data-testid='metro-picker-container']`,
	searchBox: `input[placeholder*="Search team"]:visible, button[aria-label*="Search team"]:visible, [data-testid="search-input"]:visible, [data-testid="search-trigger"]:visible`,
	/** First event link in the carousel for this section. For Popular Events, mobile uses h2 "Popular Events in [metro]"; carousel often in following section. */
	sectionFirstEventLink(sectionName: string) {
		const lit = xpathLiteral(sectionName);
		const ancestor = `//*[self::h1 or self::h2][contains(.,${lit})]/ancestor::section[1]//ul[@data-testid='list-carousel']//li[1]//a`;
		if (sectionName.toLowerCase().includes('popular events')) {
			// h2 first (mobile: <h2>Popular Events in Albuquerque</h2>); then h1 (desktop).
			const afterHeading = `//h2[contains(.,'Popular Events')]/following::ul[@data-testid='list-carousel'][1]//li[1]//a | //h1[contains(.,'Popular Events')]/following::ul[@data-testid='list-carousel'][1]//li[1]//a`;
			return `${ancestor} | ${afterHeading}`;
		}
		if (sectionName.trim().toLowerCase() === 'events under $50') {
			// DOM: h2 → parent div → parent div → following-sibling ul → li → a
			// (no ancestor section or list-carousel testid in this layout)
			const underFifty = `//h2[contains(.,'Events Under $50') or contains(.,'Events under $50')]/parent::*/parent::*/following-sibling::ul[1]//li[1]//a`;
			return `${ancestor} | ${underFifty}`;
		}
		return ancestor;
	},
	sectionHeading(sectionName: string) {
		// web-qa may show "Events under $50" (lowercase u)
		const lit = xpathLiteral(sectionName);
		const alt =
			sectionName === 'Events Under $50'
				? " or contains(.,'Events under $50')"
				: '';
		return `//h1[contains(.,${lit})${alt}] | //h2[contains(.,${lit})${alt}]`;
	},
	seeAllHeaderAction: '',
	teamCard: `//*[@data-testid='team-card'] | //ul[@data-testid='list-carousel']//li//a[contains(@href,'/performers/')]`,
	teamCardName: `(//ul[@data-testid='list-carousel']//li//a)[1]//*[contains(@class,'name')] | (//ul[@data-testid='list-carousel']//li//a)[1]//span | (//ul[@data-testid='list-carousel']//li//a)[1]//p`,
	testimonialCard: `//*[@data-testid='testimonial'] | //*[contains(@class,'testimonial')] | //*[contains(@class,'review')]`,
} as const;
