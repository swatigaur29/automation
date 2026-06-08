import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	LISTING_DETAIL_SELECTORS_NATIVE_ANDROID,
	LISTING_DETAIL_SELECTORS_NATIVE_IOS,
	LISTING_DETAIL_SELECTORS_WEB,
} from '#selectors/listing-detail.selectors';
import { getNativeSelectors } from '#support/page.factories.utils';
import { ListingDetailPage } from '../listing-details/listing-detail.page';

export function createNativeListingDetailPage(
	adapter: DriverAdapter,
): ListingDetailPage {
	const selectors = getNativeSelectors(
		LISTING_DETAIL_SELECTORS_NATIVE_ANDROID,
		LISTING_DETAIL_SELECTORS_NATIVE_IOS,
		'listing detail page',
	);
	return new ListingDetailPage(adapter, selectors);
}

export function createWebListingDetailPage(
	adapter: DriverAdapter,
): ListingDetailPage {
	return new ListingDetailPage(adapter, LISTING_DETAIL_SELECTORS_WEB);
}
