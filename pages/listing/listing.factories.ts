import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	LISTING_SELECTORS_NATIVE_ANDROID,
	LISTING_SELECTORS_NATIVE_IOS,
	LISTING_SELECTORS_WEB,
} from '#selectors/listing.selectors';
import { getNativeSelectors } from '#support/page.factories.utils';
import { ListingPage } from './listing.page';

export function createNativeListingPage(adapter: DriverAdapter): ListingPage {
	const selectors = getNativeSelectors(
		LISTING_SELECTORS_NATIVE_ANDROID,
		LISTING_SELECTORS_NATIVE_IOS,
		'listing page',
	);
	return new ListingPage(adapter, selectors);
}

export function createWebListingPage(adapter: DriverAdapter): ListingPage {
	return new ListingPage(adapter, LISTING_SELECTORS_WEB);
}
