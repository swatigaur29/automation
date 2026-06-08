function xpathLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	if (!value.includes('"')) return `"${value}"`;
	return `concat('${value.split("'").join(`', "'", '`)}')`;
}

const SCREEN_LABELS: Record<string, readonly string[]> = {
	Account: ['Account', 'My Account'],
	Discover: ['Discover'],
	'Event Details': ['Event Details'],
	'Invite Friends': ['Invite Friends', 'Give $5, Get $5'],
	'Listing Details': ['Listing Details'],
	'My Tickets': ['My Tickets'],
	'Order Confirmation': ['Order Confirmation', 'Order Number', 'View Tickets'],
	'Payment Methods': ['Payment Methods', 'Add Credit or Debit Card'],
	'Performer Schedule': ['Performer Schedule'],
	'Redeem Code': ['Redeem Code', 'Special promo'],
	'Resale Dashboard': ['Resale Dashboard', 'Active Listings'],
	'Seat Map': ['Seat Map'],
	'Sell Tickets': ['Sell Tickets'],
	Settings: ['Settings'],
	'Venue Details': ['Venue Details'],
};

function labelsFor(name: string): readonly string[] {
	return SCREEN_LABELS[name] ?? [name];
}

function androidTextSelector(text: string): string {
	const lit = xpathLiteral(text);
	return `//*[contains(@text,${lit}) or contains(@content-desc,${lit})]`;
}

function iosTextSelector(text: string): string {
	const lit = xpathLiteral(text);
	return `//*[contains(@value,${lit}) or contains(@name,${lit}) or contains(@label,${lit})]`;
}

export const DEEP_LINK_SELECTORS_NATIVE_ANDROID = {
	content(text: string): string {
		return androidTextSelector(text);
	},
	screen(name: string): string {
		return labelsFor(name).map(androidTextSelector).join(' | ');
	},
} as const;

export const DEEP_LINK_SELECTORS_NATIVE_IOS = {
	content(text: string): string {
		return iosTextSelector(text);
	},
	screen(name: string): string {
		return labelsFor(name).map(iosTextSelector).join(' | ');
	},
} as const;
