/**
 * @see {@link features/native/checkout/ticket-types.feature}
 */

import { Then } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native checkout ticket type errors';

Then(
	'the native checkout inline error reads {string} within {int} ms',
	async function (
		this: World,
		expectedErrorMessage: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'checkout').verifyInlineErrorMessage(
			expectedErrorMessage,
			timeoutMs,
		);
	},
);
