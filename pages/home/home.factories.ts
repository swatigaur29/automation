import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	HOME_SELECTORS_NATIVE_ANDROID,
	HOME_SELECTORS_NATIVE_IOS,
	HOME_SELECTORS_WEB,
} from '#selectors/home.selectors';
import { getNativeSelectors } from '#support/page.factories.utils';
import { HomePage, NativeHomePage } from '../home/home.page';

export function createNativeHomePage(adapter: DriverAdapter): NativeHomePage {
	const selectors = getNativeSelectors(
		HOME_SELECTORS_NATIVE_ANDROID,
		HOME_SELECTORS_NATIVE_IOS,
		'home page',
	);
	return new NativeHomePage(adapter, selectors);
}

export function createWebHomePage(adapter: DriverAdapter): HomePage {
	return new HomePage(adapter, HOME_SELECTORS_WEB);
}
