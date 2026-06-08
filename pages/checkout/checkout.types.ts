// Type definition for card form data
export interface CardFormData {
	billingAddressCity: string;
	billingAddressCountry: string;
	billingAddressPostalCode: string;
	billingAddressState: string;
	billingAddressStreetAddress: string;
	cvv: string;
	expiry: string;
	firstName: string;
	lastName: string;
	number: string;
	save: boolean;
}

// Type for billing address fields only
export type BillingAddressData = Omit<
	CardFormData,
	'cvv' | 'expiry' | 'number' | 'save'
>;

// Field mapping table for CardFormData properties
export const CARD_FORM_FIELD_MAPPING: readonly [string, string][] = [
	['billingAddressCity', 'City'],
	['billingAddressCountry', 'Country'],
	['billingAddressPostalCode', 'Postal Code'],
	['billingAddressState', 'State'],
	['billingAddressStreetAddress', 'Street Address'],
	['cvv', 'CVV'],
	['expiry', 'Expiry'],
	['firstName', 'First Name'],
	['lastName', 'Last Name'],
	['number', 'Card Number'],
];

export interface BillingAddressFieldResult {
	fieldName: string;
	isPopulated: boolean;
	value: string;
}

export interface StateDropdownValidationResult {
	isValid: boolean;
	missingStates: string[];
	optionCount: number;
	optionTexts: string[];
	expectedCount: number;
}

export type PaymentProvider = 'gr4vy' | 'braintree';
