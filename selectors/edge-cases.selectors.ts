import { LISTING_SELECTORS_WEB } from './listing.selectors';

export const EDGE_CASES_SELECTORS_WEB = {
	discoverEventFeed: `//main//ul[@data-testid='list-carousel']//li//a | //h1[contains(.,'Popular Events')] | //h2[contains(.,'Popular Events')]`,
	discoverLink: `//a[contains(@href,'/')][contains(normalize-space(.),'Discover') or contains(normalize-space(.),'the app') or contains(normalize-space(.),'Home')] | //main//a[@href='/' or @href='/']`,
	firstEventLink: `(//main//ul[@data-testid='list-carousel']//li[.//a[contains(@href,'/events/')]][1]//a[contains(@href,'/events/')])[1]`,
	firstListing: LISTING_SELECTORS_WEB.event(0),
	mobileNavigation: `//nav | //*[@role='navigation'] | //button[contains(@aria-label,'navigation') or contains(@aria-label,'menu') or contains(@aria-label,'Menu')]`,
	notFoundHeading: `//h1[contains(.,'Not Found') or contains(.,'404')] | //h2[contains(.,'Not Found') or contains(.,'404')]`,
	unavailableHeading: `//h1[contains(.,'Unavailable') or contains(.,'unavailable')] | //h2[contains(.,'Unavailable') or contains(.,'unavailable')]`,
	unavailableRecoveryCopy: `//main//*[contains(.,'unavailable') or contains(.,'try again') or contains(.,'the app') or contains(.,'Discover')]`,
} as const;
