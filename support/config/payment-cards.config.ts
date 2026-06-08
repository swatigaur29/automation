// biome-ignore-all lint/security/noSecrets: PSP sandbox test card numbers from official provider documentation.

export type PaymentProviderName = 'Braintree' | 'Stripe';
export type TestCardBrand =
	| 'American Express'
	| 'Discover'
	| 'Mastercard'
	| 'Visa';

type PaymentTestCard = {
	brand: TestCardBrand;
	cvv: string;
	expiry: string;
	last4: string;
	number: string;
	provider: PaymentProviderName;
};

const DEFAULT_EXPIRY = '12/34';
const EXPIRED_EXPIRY = '12/24';

export const PAYMENT_TEST_CARDS = {
	braintree: {
		americanExpress: {
			brand: 'American Express',
			cvv: '1234',
			expiry: DEFAULT_EXPIRY,
			last4: '0005',
			number: '378282246310005',
			provider: 'Braintree',
		},
		discover: {
			brand: 'Discover',
			cvv: '123',
			expiry: DEFAULT_EXPIRY,
			last4: '0009',
			number: '6011000991300009',
			provider: 'Braintree',
		},
		mastercard: {
			brand: 'Mastercard',
			cvv: '123',
			expiry: DEFAULT_EXPIRY,
			last4: '4444',
			number: '5555555555554444',
			provider: 'Braintree',
		},
		visa: {
			brand: 'Visa',
			cvv: '123',
			expiry: DEFAULT_EXPIRY,
			last4: '1111',
			number: '4111111111111111',
			provider: 'Braintree',
		},
	},
	stripe: {
		americanExpress: {
			brand: 'American Express',
			cvv: '1234',
			expiry: DEFAULT_EXPIRY,
			last4: '0005',
			number: '378282246310005',
			provider: 'Stripe',
		},
		discover: {
			brand: 'Discover',
			cvv: '123',
			expiry: DEFAULT_EXPIRY,
			last4: '1117',
			number: '6011111111111117',
			provider: 'Stripe',
		},
		mastercard: {
			brand: 'Mastercard',
			cvv: '123',
			expiry: DEFAULT_EXPIRY,
			last4: '4444',
			number: '5555555555554444',
			provider: 'Stripe',
		},
		visa: {
			brand: 'Visa',
			cvv: '123',
			expiry: DEFAULT_EXPIRY,
			last4: '4242',
			number: '4242424242424242',
			provider: 'Stripe',
		},
	},
} as const satisfies Record<string, Record<string, PaymentTestCard>>;

export const DEFAULT_BILLING_ADDRESS = {
	apartment: '',
	city: 'Glendale',
	country: 'United States',
	firstName: 'QA',
	lastName: 'Automation',
	state: 'CA',
	streetAddress: '154 Allen Ave',
	zipCode: '91201',
} as const;

function normalizeProvider(provider: string): keyof typeof PAYMENT_TEST_CARDS {
	const normalized = provider.trim().toLowerCase();
	if (normalized === 'braintree') return 'braintree';
	if (normalized === 'stripe' || normalized === 'gr4vy') return 'stripe';
	throw new Error(`Unknown payment provider: "${provider}"`);
}

function normalizeBrand(
	brand: string,
): keyof (typeof PAYMENT_TEST_CARDS)['stripe'] {
	const normalized = brand.trim().toLowerCase().replaceAll(/\s+/g, '');
	if (normalized === 'amex' || normalized === 'american' + 'express') {
		return 'americanExpress';
	}
	if (normalized === 'discover') return 'discover';
	if (normalized === 'mastercard') return 'mastercard';
	if (normalized === 'visa') return 'visa';
	throw new Error(`Unknown test card brand: "${brand}"`);
}

export function getPaymentTestCard(
	provider: string,
	brand: string,
): PaymentTestCard {
	const card =
		PAYMENT_TEST_CARDS[normalizeProvider(provider)][normalizeBrand(brand)];
	return { ...card };
}

export function getExpiredPaymentTestCard(
	provider = 'Braintree',
	brand = 'Visa',
): PaymentTestCard {
	return {
		...getPaymentTestCard(provider, brand),
		expiry: EXPIRED_EXPIRY,
	};
}

export function resolveConfiguredPaymentCard(
	entries: [string, string][],
	provider?: string,
): [string, string][] {
	const cardData = new Map(entries);
	const cardBrand = cardData.get('Card Brand');
	if (!cardBrand) return entries;

	const explicitCardFields = [
		'Card Number',
		'Expiry',
		'Card Verification Value (CVV)',
	].filter((field) => {
		const value = cardData.get(field);
		return value !== undefined && value.trim() !== '';
	});
	if (explicitCardFields.length > 0) {
		throw new Error(
			`Card Brand cannot be combined with explicit ${explicitCardFields.join(', ')} values.`,
		);
	}
	if (!provider) {
		throw new Error(
			'Card Brand requires a prior "the payment provider is" step.',
		);
	}

	const testCard = getPaymentTestCard(provider, cardBrand);
	cardData.delete('Card Brand');
	cardData.set('Card Number', testCard.number);
	cardData.set('Expiry', testCard.expiry);
	cardData.set('Card Verification Value (CVV)', testCard.cvv);

	return Array.from(cardData.entries());
}
