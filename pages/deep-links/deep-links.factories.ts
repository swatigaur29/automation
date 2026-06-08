import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	DEEP_LINK_SELECTORS_NATIVE_ANDROID,
	DEEP_LINK_SELECTORS_NATIVE_IOS,
} from '#selectors/deep-links.selectors';
import { getNativeSelectors } from '#support/page.factories.utils';
import { DeepLinksPage } from './deep-links.page';

export function createNativeDeepLinksPage(
	adapter: DriverAdapter,
): DeepLinksPage {
	const selectors = getNativeSelectors(
		DEEP_LINK_SELECTORS_NATIVE_ANDROID,
		DEEP_LINK_SELECTORS_NATIVE_IOS,
		'deep links page',
	);
	return new DeepLinksPage(adapter, selectors);
}
