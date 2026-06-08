/**
 * @see {@link features/native/checkout/ticket-types.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native checkout ticket type automation-pending';

function failPendingStep(this: World): never {
	ensureNative.call(this, CONTEXT);
	throw new Error(
		'This scenario is tagged @automation-pending and must not run in automated suites.',
	);
}

Given(
	/^the native manual tester opens checkout for (?:a|an) .+ ticket$/,
	failPendingStep,
);

Given(
	/^the native manual tester completed a purchase for (?:a|an) .+ ticket$/,
	failPendingStep,
);

When(
	/^the native manual tester chooses .+ as the payment method$/,
	failPendingStep,
);

When(
	'the native manual tester authorizes the provider payment',
	failPendingStep,
);

When(
	'the native manual tester completes any ticket type verification',
	failPendingStep,
);

When(
	'the native manual tester follows the external claim instructions',
	failPendingStep,
);

When(
	'the native manual tester reviews the order before the event',
	failPendingStep,
);

Then(
	/^the native manual tester sees the ".+" page within \d+ ms$/,
	failPendingStep,
);

Then(
	/^the native manual tester reaches the .+ claim experience$/,
	failPendingStep,
);

Then('the native manual tester accepts the ticket transfer', failPendingStep);

Then(
	'the native manual tester sees the transfer accepted state outside the app',
	failPendingStep,
);

Then(
	'the native manual tester sees mail delivery instructions',
	failPendingStep,
);

Then(
	'the native manual tester verifies shipment through the delivery provider',
	failPendingStep,
);
