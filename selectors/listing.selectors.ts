// cspell:words XCUI
export const LISTING_SELECTORS_NATIVE_ANDROID = {
	event(listingNumber: number = 0) {
		return `(//android.widget.ImageView[@resource-id="ListingImageTestId"])[${listingNumber + 1}]`;
	},
	filters: {
		includeFees: '',
	},
	mapPin(_listingNumber: number = 0) {
		return '';
	},
	priceText(_listingNumber: number = 0) {
		return '';
	},
	seatDescription(_listingNumber: number = 0) {
		return '';
	},
	seatQuantityButton: '',
	seatQuantityOption(_index: number) {
		return '';
	},
	ticketQuantityOne: `//android.widget.Button[@content-desc="1 ticket, 1 ticket"]`,
} as const;

export const LISTING_SELECTORS_NATIVE_IOS = {
	event(listingNumber: number = 0) {
		return `(//XCUIElementTypeImage[@name="ListingImageTestId"])[${listingNumber + 1}]`;
	},
	filters: {
		includeFees: '',
	},
	mapPin(_listingNumber: number = 0) {
		return '';
	},
	seatDescription(_listingNumber: number = 0) {
		return '';
	},
	seatQuantityButton: '',
	seatQuantityOption(_index: number) {
		return '';
	},
	ticketQuantityOne: '',
} as const;

export type ListingSelectorsNativeFlat =
	| typeof LISTING_SELECTORS_NATIVE_ANDROID
	| typeof LISTING_SELECTORS_NATIVE_IOS;

export const LISTING_SELECTORS_WEB = {
	event(listingNumber: number = 0) {
		return `(//*[@data-testid='listing-card-${listingNumber}']//a)[1]`;
	},
	filters: {
		includeFees: `//div[@data-testid='all-in-pricing']`,
	},
	mapPin(listingNumber: number = 1) {
		const index = Math.max(1, Math.floor(listingNumber));
		return `//div[@data-testid='map-pin-container'][${index}]//a//span`;
	},
	priceText(listingNumber: number = 0) {
		return `//div/div[@data-testid='listing-card-${listingNumber}']//span[contains(normalize-space(),'$')]`;
	},
	seatDescription(listingNumber: number = 0) {
		return `//div/div[@data-testid='listing-card-${listingNumber}']/a/div[3]/div[1]//span`;
	},
	seatQuantityButton: `//main/div[2]/div[1]//section/div/div[2]`,
	seatQuantityOption(index: number) {
		return `//h2[text()='Ticket Quantity']/../../div[2]/div/div[${index}]/span`;
	},
} as const;
