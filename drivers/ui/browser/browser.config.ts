export const BROWSER_CONFIG = Object.freeze({
	addressSuggestionsTimeout: 10_000, // Google Maps API latency
	billingFieldsPopulateTimeout: 5_000, // Braintree/third-party field population
	elementWaitTimeout: 10_000,
	inlineErrorTimeout: 5_000, // Braintree validation latency
	/** Initial navigation (e.g. home) can exceed 30s on slow networks / pre-prod cold load. */
	navigationTimeout: 60_000,
	pageLoadTimeout: 5_000,
	paypalIframeTimeout: 60_000, // PayPal iframe content can be slow to load
	savedCardAppearTimeout: 5_000, // Network-dependent card save operation
	selectorTimeout: 12_000,
});
