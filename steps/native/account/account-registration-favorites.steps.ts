import { Given, Then, When } from '@cucumber/cucumber';
import { RUNTIME } from '#support/config/runtime.config';
import type { World } from '#support/world';

// cspell:words musicpoptswift nbabos

const ENTITY_PATHS: Record<string, string> = {
	'Beyoncé event': '/beyonce-tickets',
	'Boston Celtics performer': '/boston-celtics-tickets/performers/nbabos',
	'Jets @ Rangers event': '/new-york-rangers-tickets',
	'Madison Square Garden venue': '/madison-square-garden-tickets/venues/msg',
	'Taylor Swift performer': '/taylor-swift-tickets/performers/musicpoptswift',
	'TD Garden venue': '/td-garden-tickets/venues/td-garden',
};

function assertDomain(): string {
	const domain = RUNTIME.domain?.replace(/\/$/, '');
	if (!domain) throw new Error('DOMAIN environment variable is required');
	return domain;
}

function assertKnownPath(pageName: string, pageType: string): string {
	const path = ENTITY_PATHS[`${pageName} ${pageType}`];
	if (!path) {
		throw new Error(
			`No native navigation path configured for ${pageName} ${pageType}`,
		);
	}
	return path;
}

Given(
	/^the native user is on the (.+) (performer|venue|event) page$/,
	{ timeout: 30_000 },
	async function (
		this: World,
		pageName: string,
		pageType: string,
	): Promise<void> {
		await this.getPage('native', 'auth').navigateToUrl(
			`${assertDomain()}${assertKnownPath(pageName, pageType)}`,
		);
	},
);

When(
	'the user presses the heart icon on an event card',
	{ timeout: 15_000 },
	async function (this: World): Promise<void> {
		const result = await this.getPage('native', 'home').pressFavoriteIcon(
			'event',
		);
		if (!result.success) throw new Error(result.error);
	},
);

When(
	'the user presses the heart icon on a performer card',
	{ timeout: 15_000 },
	async function (this: World): Promise<void> {
		const result = await this.getPage('native', 'home').pressFavoriteIcon(
			'performer',
		);
		if (!result.success) throw new Error(result.error);
	},
);

When(
	'the user presses the heart icon',
	{ timeout: 15_000 },
	async function (this: World): Promise<void> {
		const result = await this.getPage('native', 'home').pressFavoriteIcon(
			'page',
		);
		if (!result.success) throw new Error(result.error);
	},
);

When(
	'the {string} bottom sheet becomes visible within {int} ms',
	async function (this: World, title: string, timeout: number): Promise<void> {
		await this.getPage('native', 'auth').waitForBottomSheet(title, timeout);
	},
);

When(
	'the user presses the {string} button in the favoriting sheet',
	async function (this: World, buttonName: string): Promise<void> {
		if (buttonName.toLowerCase() !== 'continue with email') {
			throw new Error(`Unsupported favoriting sheet button "${buttonName}"`);
		}
		await this.getPage('native', 'auth').clickSubmit();
	},
);

Then(
	'the {string} toast becomes visible within {int} ms',
	async function (
		this: World,
		toastText: string,
		timeout: number,
	): Promise<void> {
		await this.getPage('native', 'auth').waitForToast(toastText, timeout);
	},
);

Then(
	'the user becomes authenticated within {int} ms',
	async function (this: World, timeout: number): Promise<void> {
		await this.getPage('native', 'auth').waitForEmailFormHidden(timeout);
	},
);
