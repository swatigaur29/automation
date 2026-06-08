import { parseDocStringToEntries } from '#support/gherkin.utils';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CHECKOUT_READY_WAIT_MS = 15_000;
const LISTING_DETAIL_WAIT_MS = 20_000;

const EMPTY_PROFILE_CARD_DETAILS = `
Card Number: 4111111111111111
Expiration: 12/30
CVV: 111
First Name: QA
Last Name: Profile
Street Address: 123 Test St
City: San Francisco
State: CA
Zip Code: 94103
Country: United States
`;

export function emptyProfileCardEntries(): [string, string][] {
	return parseDocStringToEntries(EMPTY_PROFILE_CARD_DETAILS);
}

export async function createEmptyProfileFromNativeCheckout(
	world: World,
): Promise<void> {
	ensureNative.call(world, 'Native profile settings steps');
	await world.getPage('native', 'home').buyTab();
	await world
		.getPage('native', 'listing')
		.selectTicketsForNativeCheckout(world.getPage('native', 'home'));
	await world
		.getPage('native', 'listingDetail')
		.waitForPageLoad(LISTING_DETAIL_WAIT_MS);
	await world.getPage('native', 'listingDetail').navigateToCheckoutScreen();
	await world
		.getPage('native', 'checkout')
		.waitForPageLoad(CHECKOUT_READY_WAIT_MS);
	await world.getPage('native', 'checkout').clickPaymentMethodSection();
	await world.getPage('native', 'checkout').pressAddNewCardOption();
	await world
		.getPage('native', 'checkout')
		.addCardFromKeyValueMap(emptyProfileCardEntries(), true, true);
	await world.getPage('native', 'home').profileTab();
}
