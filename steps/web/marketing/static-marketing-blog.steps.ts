/**
 * @see {@link features/web/marketing/static-marketing-blog.feature}
 */

import { type DataTable, Given, Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';

function marketingPage(world: World) {
	return world.getPage('web', 'marketing');
}

Given('static page content for {string} is unavailable', function (): never {
	throw new Error(
		'Blocked: unavailable static-content coverage requires a deterministic CMS/static-content API mock target.',
	);
});

When(
	'the user opens the first visible blog post card',
	async function (this: World): Promise<void> {
		await marketingPage(this).openFirstBlogPostCard();
	},
);

Then(
	'the user sees the {string} page heading',
	async function (this: World, heading: string): Promise<void> {
		await marketingPage(this).verifyStaticHeadingVisible(heading);
	},
);

Then(
	'the user sees the {string} section content',
	async function (this: World, sectionText: string): Promise<void> {
		await marketingPage(this).verifyStaticContentVisible(sectionText);
	},
);

Then(
	'the user sees the {string} value proposition',
	async function (this: World, valueText: string): Promise<void> {
		await marketingPage(this).verifyStaticContentVisible(valueText);
	},
);

Then(
	'the user sees the {string} call to action',
	async function (this: World, label: string): Promise<void> {
		await marketingPage(this).verifyStaticCallToActionVisible(label);
	},
);

Then(
	'the user sees the {string} link with a valid destination',
	async function (this: World, label: string): Promise<void> {
		await marketingPage(this).verifyStaticLinkHasValidDestination(label);
	},
);

Then(
	'the user sees at least one blog post card',
	async function (this: World): Promise<void> {
		await marketingPage(this).verifyBlogPostCardsVisible();
	},
);

Then(
	'each visible blog post card includes:',
	async function (this: World, table: DataTable): Promise<void> {
		await marketingPage(this).verifyVisibleBlogCardsInclude(table.raw().flat());
	},
);

Then(
	'the user sees the blog post detail heading',
	async function (this: World): Promise<void> {
		await marketingPage(this).verifyBlogPostDetailVisible();
	},
);

Then(
	'the user sees the blog post article body',
	async function (this: World): Promise<void> {
		await marketingPage(this).verifyBlogPostArticleBodyVisible();
	},
);

Then(
	'the current URL path starts with {string}',
	function (this: World, pathPrefix: string): void {
		marketingPage(this).verifyCurrentPathStartsWith(pathPrefix);
	},
);

Then(
	'the user sees the {string} link back to the blog index',
	async function (this: World, label: string): Promise<void> {
		await marketingPage(this).verifyStaticLinkHasValidDestination(label);
	},
);

Then(
	'the user sees the {string} guidance message',
	async function (this: World, message: string): Promise<void> {
		await marketingPage(this).verifyStaticContentVisible(message);
	},
);

Then(
	'the user sees the {string} link back to event discovery',
	async function (this: World, label: string): Promise<void> {
		await marketingPage(this).verifyStaticLinkHasValidDestination(label);
	},
);

Then(
	'the user sees static content stacked in one column',
	async function (this: World): Promise<void> {
		await marketingPage(this).verifyStaticContentSingleColumn();
	},
);

Then(
	'the user sees the primary call to action',
	async function (this: World): Promise<void> {
		await marketingPage(this).verifyStaticCallToActionVisible();
	},
);

Then('the page avoids horizontal scrolling', async function (this: World) {
	await marketingPage(this).verifyStaticPageAvoidsHorizontalScrolling();
});
