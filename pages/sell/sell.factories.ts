import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	SELL_SELECTORS_NATIVE_ANDROID,
	SELL_SELECTORS_NATIVE_IOS,
} from '#selectors/sell.selectors';
import { getNativeSelectors } from '#support/page.factories.utils';
import { SellPage } from './sell.page';

export function createNativeSellPage(adapter: DriverAdapter): SellPage {
	const selectors = getNativeSelectors(
		SELL_SELECTORS_NATIVE_ANDROID,
		SELL_SELECTORS_NATIVE_IOS,
		'sell page',
	);
	return new SellPage(adapter, selectors);
}
