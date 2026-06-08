/**
 * Step definitions for native **Android** auth state (authenticated / unauthenticated).
 * Use with `@android` (or Android-only) native features; fails fast on iOS via {@link ensureNativeDevice}.
 *
 * Driver init and native page registration live in `support/hooks.ts` (`Before`).
 */

import { Given } from '@cucumber/cucumber';
import { ensureNativeDevice } from '#support/native.utils';
import type { World } from '#support/world';

const AUTH_CONTEXT = 'Android auth state steps';

Given('the user is {string}', async function (this: World, authState: string) {
	ensureNativeDevice.call(this, 'Android', AUTH_CONTEXT);
	const state = authState.toLowerCase();
	switch (state) {
		case 'unauthenticated': {
			await this.getPage('native', 'home').profileTab();
			await this.getPage('native', 'home').buyTab();
			return;
		}
		case 'authenticated': {
			await this.getPage('native', 'home').profileTab();
			await this.getPage('native', 'auth').loginButton();
			await this.getPage('native', 'auth').loginAsNewUser('qa@example.com');
			await this.getPage('native', 'home').buyTab();
			return;
		}
		default:
			throw new Error(
				`Unknown auth_state: ${authState}. Use "authenticated" or "unauthenticated".`,
			);
	}
});
