import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	AUTH_SELECTORS_NATIVE_ANDROID,
	AUTH_SELECTORS_NATIVE_IOS,
	AUTH_SELECTORS_WEB,
} from '#selectors/auth.selectors';
import { getNativeSelectors } from '#support/page.factories.utils';
import { NativeAuthPage, WebAuthPage } from './auth.page';

export function createNativeAuthPage(adapter: DriverAdapter): NativeAuthPage {
	const selectors = getNativeSelectors(
		AUTH_SELECTORS_NATIVE_ANDROID,
		AUTH_SELECTORS_NATIVE_IOS,
		'auth page',
	);
	return new NativeAuthPage(adapter, selectors);
}

export function createWebAuthPage(adapter: DriverAdapter): WebAuthPage {
	return new WebAuthPage(adapter, AUTH_SELECTORS_WEB);
}
