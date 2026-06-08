import { strict as assert } from 'node:assert';
import { Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';

function ensureWebPlatform(this: World): void {
	if (this.platform === 'web') return;

	throw new Error('These steps require the web browser driver.');
}

When('the user opens the the app homepage', async function (this: World) {
	ensureWebPlatform.call(this);

	if (typeof this.adapter.goto !== 'function') {
		throw new Error('Current driver does not support navigating to URLs.');
	}

	await this.adapter.goto('https://www.junipersquare.com');
});

Then('the the app homepage content is visible', async function (this: World) {
	ensureWebPlatform.call(this);

	const selector = 'body';
	const isVisible = await this.adapter.isVisible?.(selector);

	if (typeof isVisible === 'boolean') {
		assert.ok(isVisible, 'Expected the app homepage body to be visible.');
		return;
	}

	const text = await this.adapter.textContent(selector);

	assert.ok(
		text?.toLowerCase().includes('myapp'),
		'Expected the app branding to appear on the homepage.',
	);
});
