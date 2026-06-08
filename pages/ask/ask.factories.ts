import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	ASK_SELECTORS_NATIVE_ANDROID,
	ASK_SELECTORS_NATIVE_IOS,
} from '#selectors/ask.selectors';
import { getNativeSelectors } from '#support/page.factories.utils';
import { AskPage } from './ask.page';

export function createNativeAskPage(adapter: DriverAdapter): AskPage {
	const selectors = getNativeSelectors(
		ASK_SELECTORS_NATIVE_ANDROID,
		ASK_SELECTORS_NATIVE_IOS,
		'ask page',
	);
	return new AskPage(adapter, selectors);
}
