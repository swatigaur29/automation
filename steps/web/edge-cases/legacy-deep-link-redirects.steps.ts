import { Given, Then, When } from '@cucumber/cucumber';
import { RUNTIME } from '#support/config/runtime.config';
import type { HttpResponseSnapshot, World } from '#support/world';

// cspell:words KHTML

const DEFAULT_REQUEST_TIMEOUT_MS = 10_000;
const DESKTOP_USER_AGENT =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';
const MOBILE_USER_AGENT =
	'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const VALID_EVENT_PATH = '/events/qa-legacy-deep-link';
const VALID_LISTING_PATH = '/listings/qa-legacy-listing';
const VALID_SHARE_CODE = 'QA-SHARE-CODE';
const INVALID_SHARE_CODE = 'invalid-share-code';
const VALID_TICKET_ID = 'qa-shared-ticket';
const VALID_ORIGINAL_TICKET_ID = 'qa-original-shared-ticket';
const UNKNOWN_ROUTE = '/qa-unknown-deep-link-target';

type RequestOptions = {
	headers?: Record<string, string>;
	redirect?: 'error' | 'follow' | 'manual';
};

function baseUrl(): string {
	if (!RUNTIME.domain)
		throw new Error('DOMAIN environment variable is required');
	return RUNTIME.domain.replace(/\/+$/, '');
}

function absoluteUrl(path: string): string {
	return `${baseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}

async function requestPath(
	path: string,
	options: RequestOptions = {},
): Promise<HttpResponseSnapshot> {
	const url = absoluteUrl(path);
	try {
		const response = await fetch(url, {
			headers: options.headers,
			redirect: options.redirect,
			signal: AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS),
		});
		const headers = Object.fromEntries(response.headers.entries());
		return {
			body: await response.text(),
			headers,
			status: response.status,
			url: response.url,
		};
	} catch (error) {
		throw new Error(
			`Request failed for ${url}: ${error instanceof Error ? error.message : String(error)}`,
			{ cause: error },
		);
	}
}

function legacyRedirectRoute(world: World): string {
	if (!world.legacyRedirectRoute) {
		throw new Error('legacyRedirectRoute was not set by a Given step.');
	}
	return world.legacyRedirectRoute;
}

async function requestLegacyRedirectWithoutFollowingRedirects(
	world: World,
	options: RequestOptions = {},
): Promise<void> {
	world.lastHttpResponse = await requestPath(legacyRedirectRoute(world), {
		...options,
		redirect: 'manual',
	});
}

function redirectLocation(world: World): string {
	const location = world.lastHttpResponse?.headers.location;
	if (!location) {
		throw new Error('Expected redirect response to include a Location header.');
	}
	return location;
}

function assertMobileAppHandoffKeepsTarget(world: World): void {
	const location = redirectLocation(world);
	const expectedPath = world.expectedRedirectValue;
	if (!expectedPath) {
		throw new Error('expectedRedirectValue was not set by a Given step.');
	}
	if (
		!/(myapp(app)?:\/\/|app\.link|bnc\.lt|itunes\.apple\.com|play\.google\.com)/i.test(
			location,
		)
	) {
		throw new Error(`Expected mobile app handoff link, got "${location}".`);
	}
	const normalizedExpectedPath = expectedPath.replace(/^\//, '');
	if (
		!location.includes(normalizedExpectedPath) &&
		!decodeURIComponent(location).includes(normalizedExpectedPath)
	) {
		throw new Error(
			`Expected mobile app handoff link to keep target path "${expectedPath}", got "${location}".`,
		);
	}
}

Given(
	/^the legacy (dl|ldl) route targets a valid (event|listing)$/,
	function (this: World, routeType: 'dl' | 'ldl', targetType: string): void {
		const targetPath =
			targetType === 'event' ? VALID_EVENT_PATH : VALID_LISTING_PATH;
		this.expectedRedirectValue = targetPath;
		this.legacyRedirectRoute = `/${routeType}${targetPath}?utm_source=qa`;
	},
);

Given(
	'the request user agent identifies a desktop browser',
	function (this: World): void {
		this.requestUserAgent = DESKTOP_USER_AGENT;
	},
);

Given(
	'the request user agent identifies a mobile browser',
	function (this: World): void {
		this.requestUserAgent = MOBILE_USER_AGENT;
	},
);

Given('a valid share code exists', function (this: World): void {
	this.expectedRedirectValue = VALID_SHARE_CODE;
	this.legacyRedirectRoute = `/s/${VALID_SHARE_CODE}`;
});

Given('a valid shared ticket ID exists', function (this: World): void {
	this.expectedRedirectValue = VALID_TICKET_ID;
	this.legacyRedirectRoute = `/ticket/${VALID_TICKET_ID}`;
});

Given('a valid original shared ticket ID exists', function (this: World): void {
	this.expectedRedirectValue = VALID_ORIGINAL_TICKET_ID;
	this.legacyRedirectRoute = `/ticket/original/${VALID_ORIGINAL_TICKET_ID}`;
});

Given(
	'the share code route uses an invalid token',
	function (this: World): void {
		this.expectedRedirectValue = INVALID_SHARE_CODE;
		this.legacyRedirectRoute = `/s/${INVALID_SHARE_CODE}`;
	},
);

Given(
	'a web route targets an unknown destination',
	function (this: World): void {
		this.legacyRedirectRoute = UNKNOWN_ROUTE;
	},
);

Given(
	/^the (iOS|Android|Branch) app link targets a valid (event|listing)$/,
	function (
		this: World,
		linkType: 'iOS' | 'Android' | 'Branch',
		targetType: 'event' | 'listing',
	): void {
		const targetPath =
			targetType === 'event' ? VALID_EVENT_PATH : VALID_LISTING_PATH;
		this.expectedRedirectValue = targetPath;
		this.legacyRedirectRoute =
			linkType === 'iOS'
				? `/dl${targetPath}?utm_source=qa`
				: `/ldl${targetPath}?utm_source=qa`;
		this.requestUserAgent = MOBILE_USER_AGENT;
	},
);

When(
	/^the user requests the legacy (dl|ldl) route without following redirects$/,
	async function (this: World): Promise<void> {
		await requestLegacyRedirectWithoutFollowingRedirects(this, {
			headers: this.requestUserAgent
				? { 'user-agent': this.requestUserAgent }
				: undefined,
		});
	},
);

When(
	'the user requests the share code route without following redirects',
	async function (this: World): Promise<void> {
		await requestLegacyRedirectWithoutFollowingRedirects(this);
	},
);

When(
	'the user requests the ticket redirect route without following redirects',
	async function (this: World): Promise<void> {
		await requestLegacyRedirectWithoutFollowingRedirects(this);
	},
);

When(
	'the user requests the original ticket redirect route without following redirects',
	async function (this: World): Promise<void> {
		await requestLegacyRedirectWithoutFollowingRedirects(this);
	},
);

When(
	'the user requests the unknown web route',
	async function (this: World): Promise<void> {
		this.lastHttpResponse = await requestPath(legacyRedirectRoute(this));
	},
);

When(
	/^the mobile web user opens the (iOS|Android|Branch) app link$/,
	async function (this: World): Promise<void> {
		await requestLegacyRedirectWithoutFollowingRedirects(this, {
			headers: { 'user-agent': MOBILE_USER_AGENT },
		});
	},
);

Then(
	'the mobile handoff link preserves the {word} target',
	function (this: World): void {
		assertMobileAppHandoffKeepsTarget(this);
	},
);

Then(
	'the response redirects with status {int}',
	function (this: World, status: number): void {
		if (this.lastHttpResponse?.status !== status) {
			throw new Error(
				`Expected response status ${status}, got ${String(this.lastHttpResponse?.status)}.`,
			);
		}
		if (!redirectLocation(this)) {
			throw new Error('Expected redirect location.');
		}
	},
);

Then(
	'the redirect location uses the native deep link scheme',
	function (this: World): void {
		const location = redirectLocation(this);
		if (!/^myapp(app)?:\/\//i.test(location)) {
			throw new Error(`Expected native deep link redirect, got "${location}".`);
		}
	},
);

Then(
	'the redirect location keeps the event path and query',
	function (this: World): void {
		const expectedPath = this.expectedRedirectValue;
		if (!expectedPath) {
			throw new Error('expectedRedirectValue was not set by a Given step.');
		}
		const location = redirectLocation(this);
		if (!location.includes(expectedPath.replace(/^\//, ''))) {
			throw new Error(
				`Expected redirect location to keep target path, got "${location}".`,
			);
		}
		if (!location.includes('utm_source=qa')) {
			throw new Error(
				`Expected redirect location to keep query, got "${location}".`,
			);
		}
	},
);

Then(
	'the redirect location is {string}',
	function (this: World, expectedPath: string): void {
		const location = redirectLocation(this);
		if (location !== expectedPath && location !== absoluteUrl(expectedPath)) {
			throw new Error(
				`Expected redirect location "${expectedPath}", got "${location}".`,
			);
		}
	},
);

Then(
	'the redirect location points to a mobile app handoff link',
	function (this: World): void {
		assertMobileAppHandoffKeepsTarget(this);
	},
);

Then(
	'the redirect location points to the profile redeem route',
	function (this: World): void {
		const location = redirectLocation(this);
		if (!location.includes('/profile/redeem/')) {
			throw new Error(`Expected profile redeem redirect, got "${location}".`);
		}
	},
);

Then(
	'the redirect location keeps the share code',
	function (this: World): void {
		const location = redirectLocation(this);
		if (!location.includes(VALID_SHARE_CODE)) {
			throw new Error(
				`Expected redirect location to keep share code, got "${location}".`,
			);
		}
	},
);

Then(
	'the redirect location points to the shared ticket host',
	function (this: World): void {
		const location = redirectLocation(this);
		if (!location.includes('shared-tickets.myapp.co')) {
			throw new Error(
				`Expected shared ticket host redirect, got "${location}".`,
			);
		}
	},
);

Then('the redirect location keeps the ticket ID', function (this: World): void {
	const expected = this.expectedRedirectValue;
	const location = redirectLocation(this);
	if (!expected || !location.includes(expected)) {
		throw new Error(
			`Expected redirect location to keep ticket ID, got "${location}".`,
		);
	}
});

Then(
	'the response status is {int}',
	function (this: World, status: number): void {
		if (this.lastHttpResponse?.status !== status) {
			throw new Error(
				`Expected response status ${status}, got ${String(this.lastHttpResponse?.status)}.`,
			);
		}
	},
);

Then(
	'the not found response shows heading {string} and recovery CTA {string}',
	function (this: World, heading: string, cta: string): void {
		const response = this.lastHttpResponse;
		if (!response) {
			throw new Error('lastHttpResponse was not set by a When step.');
		}
		const body = response.body.toLowerCase();
		if (!body.includes(heading.toLowerCase())) {
			throw new Error(
				`Expected not found heading "${heading}" in response body.`,
			);
		}
		if (!body.includes(cta.toLowerCase())) {
			throw new Error(`Expected recovery CTA "${cta}" in response body.`);
		}
	},
);
