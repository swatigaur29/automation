// cspell:words cutover

/** @see {@link features/web/checkout/payment-orchestrator-cutover.feature} */

import { Given, Then, When } from '@cucumber/cucumber';
import { CHECKOUT_FEATURE_FLAGS } from '#support/config/runtime.config';
import type { World } from '#support/world';

const CHECKOUT_PAGE_RENDER_TIMEOUT_MS = 10_000;

Given(
	'the payment-orchestrator Statsig gate is {word}',
	async function (this: World, gateState: string): Promise<void> {
		const flagKey = CHECKOUT_FEATURE_FLAGS.paymentOrchestrator;

		switch (gateState) {
			case 'on':
				await this.getPage(this.platform, 'checkout').setFeatureFlag(
					flagKey,
					true,
				);
				return;
			case 'off':
				await this.getPage(this.platform, 'checkout').setFeatureFlag(
					flagKey,
					false,
				);
				return;
			default:
				throw new Error(
					`Unsupported payment-orchestrator gate state: ${gateState}`,
				);
		}
	},
);

When(
	'the user submits the payment-orchestrator checkout order',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').pressPurchaseButton();
	},
);

Then(
	'the user stays on the payment-orchestrator checkout page',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			CHECKOUT_PAGE_RENDER_TIMEOUT_MS,
		);
	},
);

When(
	'the user opens payment editing from the payment-orchestrator checkout',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'checkout').pressEditPaymentMethodLink();
	},
);

Then(
	'the user sees the empty-card credit card call to action',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'checkout',
		).verifyPayWithCreditCardButtonVisible();
	},
);
