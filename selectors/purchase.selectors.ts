import { xpathLiteral } from '#selectors/home.selectors';

// biome-ignore lint/security/noSecrets: XPath case-folding alphabet, not a secret
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
// biome-ignore lint/security/noSecrets: XPath case-folding alphabet, not a secret
const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function lowerTextContains(text: string): string {
	return `contains(translate(normalize-space(.),'${UPPERCASE}','${LOWERCASE}'), ${xpathLiteral(text.toLowerCase())})`;
}

function visibleText(text: string): string {
	return `//*[${lowerTextContains(text)}]`;
}

export const PURCHASE_SELECTORS_WEB = {
	button(label: string) {
		const lit = xpathLiteral(label);
		return `//button[normalize-space()=${lit} or contains(normalize-space(), ${lit})] | //a[normalize-space()=${lit} or contains(normalize-space(), ${lit})]`;
	},
	checkoutProtectedCopy: `(${visibleText('log in')})[1]`,
	contactCopy: `${visibleText('contact information')} | ${visibleText('phone number')} | ${visibleText('email')}`,
	continueAfterAuthentication: `//input[@type='email' or @name='email' or @autocomplete='email'] | //button[${lowerTextContains('continue')}] | //button[${lowerTextContains('log in')}]`,
	deliveryAddressCopy: `${visibleText('delivery address')} | ${visibleText('shipping address')} | ${visibleText('mail delivery')}`,
	discoverEventsLink: `//a[contains(@href,'/discover') or contains(@href,'/search') or ${lowerTextContains('discover events')} or ${lowerTextContains('browse events')}]`,
	eventSummary: (eventName: string) =>
		`//*[contains(normalize-space(), ${xpathLiteral(eventName)})]`,
	field(label: string) {
		const lit = xpathLiteral(label);
		const labelMatch = lowerTextContains(label);
		return `//input[@aria-label=${lit} or @placeholder=${lit} or contains(translate(@aria-label,'${UPPERCASE}','${LOWERCASE}'), ${xpathLiteral(label.toLowerCase())}) or contains(translate(@placeholder,'${UPPERCASE}','${LOWERCASE}'), ${xpathLiteral(label.toLowerCase())}) or @name=${lit} or @id=${lit}] | //label[${labelMatch}]/following::input[1]`;
	},
	handoffRoot: `//main//*[${lowerTextContains('secure purchase')} or ${lowerTextContains('contact information')} or ${lowerTextContains('delivery address')} or ${lowerTextContains('MLB Account Information')}]`,
	mlbAccountEmailInput: `//input[@type='email'][contains(@data-testid,'mlb') or contains(@name,'mlb') or contains(@id,'mlb') or ancestor::*[.//*[normalize-space()='MLB Account Information']]] | //*[normalize-space()='MLB Account Information']/following::input[@type='email'][1]`,
	mlbAccountInfoScreen: `//*[normalize-space()='MLB Account Information']`,
	mlbBallparkNote: `${visibleText('MLB Ballpark')} | ${visibleText('deliver your tickets from MLB')}`,
	relatedRecommendations: `${visibleText('recommended events')} | ${visibleText('you may also like')} | ${visibleText('more events like this')}`,
	securePurchaseLoading: `${visibleText('secure purchase')} | ${visibleText('loading')}`,
	submitButton: `//button[${lowerTextContains('continue')}] | //button[${lowerTextContains('submit')}]`,
	ticketSummary: (expected: string) => `//*[${lowerTextContains(expected)}]`,
	unavailableListingMessage: `${visibleText('unavailable')} | ${visibleText('not found')} | ${visibleText('could not find')} | ${visibleText('unable to find')}`,
	verifiedMlbBadge: `${visibleText('Verified MLB Tickets')} | ${visibleText('MLB Tickets')}`,
} as const;

export type PurchaseSelectorsWeb = typeof PURCHASE_SELECTORS_WEB;
