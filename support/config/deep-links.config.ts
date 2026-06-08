// cspell:words BNC
const PLACEHOLDER_VALUES: Record<string, string | undefined> = {
	code: process.env.DEEP_LINK_CODE,
	event_id: process.env.DEEP_LINK_EVENT_ID,
	listing_id: process.env.DEEP_LINK_LISTING_ID,
	metro_slug: process.env.DEEP_LINK_METRO_SLUG,
	order_id: process.env.DEEP_LINK_ORDER_ID,
	performer_id: process.env.DEEP_LINK_PERFORMER_ID,
	venue_id: process.env.DEEP_LINK_VENUE_ID,
};

function sourceKey(source: string): string {
	return source
		.trim()
		.toUpperCase()
		.replace(/[^A-Z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '');
}

export function resolveDeepLinkPlaceholders(link: string): string {
	return link.replace(/<([a-z_]+)>/g, (match, key: string) => {
		const value = PLACEHOLDER_VALUES[key];
		if (!value) {
			throw new Error(
				`Deep link placeholder "${match}" requires DEEP_LINK_${key.toUpperCase()} to be set.`,
			);
		}
		return value;
	});
}

export function getBncDeepLink(source: string): string {
	const key = `DEEP_LINK_BNC_${sourceKey(source)}`;
	const value = process.env[key];
	if (!value) {
		throw new Error(
			`BNC deep link source "${source}" requires ${key} to be set.`,
		);
	}
	return resolveDeepLinkPlaceholders(value);
}

export function getMagicLoginDeepLink(destination: string): string {
	const key = `DEEP_LINK_MAGIC_LOGIN_${sourceKey(destination)}`;
	const value = process.env[key];
	if (!value) {
		throw new Error(
			`Magic login destination "${destination}" requires ${key} to be set.`,
		);
	}
	return resolveDeepLinkPlaceholders(value);
}

export function getDeferredDeepLink(): string {
	const value = process.env.DEEP_LINK_DEFERRED_URL;
	if (!value) {
		throw new Error(
			'Deferred deep link setup requires DEEP_LINK_DEFERRED_URL.',
		);
	}
	return resolveDeepLinkPlaceholders(value);
}

export const DEEP_LINKS = Object.freeze({
	deferredDestination: process.env.DEEP_LINK_DEFERRED_DESTINATION ?? 'Discover',
});
