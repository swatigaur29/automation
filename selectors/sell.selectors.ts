// cspell:words XCUI

function androidText(value: string): string {
	return `//android.widget.TextView[@text="${value}"] | //android.widget.Button[@text="${value}"] | //*[@content-desc="${value}"]`;
}

function androidTextContains(value: string): string {
	return `//android.widget.TextView[contains(@text,"${value}")] | //android.widget.Button[contains(@text,"${value}")] | //*[contains(@content-desc,"${value}")]`;
}

function iosText(value: string): string {
	return `//XCUIElementTypeStaticText[@name="${value}"] | //XCUIElementTypeButton[@name="${value}"] | //*[@label="${value}"]`;
}

function iosTextContains(value: string): string {
	return `//XCUIElementTypeStaticText[contains(@name,"${value}")] | //XCUIElementTypeButton[contains(@name,"${value}")] | //*[contains(@label,"${value}")]`;
}

export const SELL_SELECTORS_NATIVE_ANDROID = {
	activeListingsTab: androidText('Active Listings'),
	activeListingTile:
		// biome-ignore lint/security/noSecrets: XPath selector for the first active listing card.
		'//*[contains(@resource-id,"ResaleActiveTileContainer") or @content-desc="ResaleActiveTileContainer"]',
	activeListingTileById: (listingId: string) =>
		`(//*[contains(@text,"${listingId}") or contains(@content-desc,"${listingId}")]/ancestor::*[contains(@resource-id,"ResaleActiveTileContainer") or @content-desc="ResaleActiveTileContainer"])[1]`,
	addTicketsButton: androidText('Add Tickets'),
	adjustPriceScreen: androidTextContains('Price Per Ticket'),
	editPriceButton:
		'//android.widget.Button[contains(@text,"Edit Price") or contains(@text,"Adjust Price")] | //*[contains(@content-desc,"Edit Price") or contains(@content-desc,"Adjust Price")]',
	eligibleTicketRow:
		// biome-ignore lint/security/noSecrets: XPath selector for eligible ticket rows
		'(//android.widget.TextView[contains(@text,"Section") or contains(@text,"Row")]/ancestor::*[@clickable="true"])[1]',
	eligibleTicketsSheet: androidTextContains('Eligible Tickets'),
	historyListingsTab: androidText('History'),
	listTicketsScreen: androidTextContains('Price Per Ticket'),
	// biome-ignore lint/security/noSecrets: XPath selector for React Native testID.
	minimumPriceGuidance: '//*[contains(@resource-id,"PriceGuidanceRangeLabel")]',
	priceGuidanceSection:
		// biome-ignore lint/security/noSecrets: XPath selector for React Native testID.
		'//*[contains(@resource-id,"PriceGuidanceContainer") or @content-desc="PriceGuidanceContainer"]',
	pricePerTicketInput:
		'//android.widget.EditText[contains(@resource-id,"EnterTicketPriceViewPriceInput") or @content-desc="EnterTicketPriceViewPriceInput" or contains(@text,"Price") or contains(@content-desc,"Price")]',
	priceSetButton:
		// biome-ignore lint/security/noSecrets: XPath selector for React Native testID.
		'//*[contains(@resource-id,"AdjustTicketPriceSubmitButton") or @content-desc="AdjustTicketPriceSubmitButton" or @content-desc="AdjustTicketPriceSubmitButtonGTButton"]',
	recommendedPriceGuidance:
		// biome-ignore lint/security/noSecrets: XPath selector for React Native testID.
		'//*[contains(@resource-id,"PriceGuidanceRecommendedLabel") or @content-desc="PriceGuidanceRecommendedLabel"]',
	sellFeedScreen: androidText('Active Listings'),
	sellScreen: androidText('Add Tickets'),
	successAlert: androidTextContains('Price update successful'),
	successAlertMessage: (message: string) => androidTextContains(message),
	ticketPayoutDetails:
		// biome-ignore lint/security/noSecrets: XPath selector for React Native testID.
		'//*[contains(@resource-id,"TicketPayoutDetailsContainer") or @content-desc="TicketPayoutDetailsContainer"]',
	ticketPayoutEstimate:
		// biome-ignore lint/security/noSecrets: XPath selector for React Native testID.
		'//*[contains(@resource-id,"TicketPayoutDetailsPayout") or @content-desc="TicketPayoutDetailsPayout"]',
} as const;

export const SELL_SELECTORS_NATIVE_IOS = {
	activeListingsTab: iosText('Active Listings'),
	activeListingTile: '~ResaleActiveTileContainer',
	activeListingTileById: (listingId: string) =>
		`(//*[contains(@label,"${listingId}") or contains(@name,"${listingId}")]/ancestor::*[@name="ResaleActiveTileContainer" or @label="ResaleActiveTileContainer"])[1]`,
	addTicketsButton: iosText('Add Tickets'),
	adjustPriceScreen: iosTextContains('Price Per Ticket'),
	editPriceButton:
		// biome-ignore lint/security/noSecrets: XPath selector for adjust-price entry points
		'//XCUIElementTypeButton[contains(@name,"Edit Price") or contains(@name,"Adjust Price") or contains(@label,"Edit Price") or contains(@label,"Adjust Price")]',
	eligibleTicketRow:
		// biome-ignore lint/security/noSecrets: XPath selector for eligible ticket rows
		'(//XCUIElementTypeStaticText[contains(@name,"Section") or contains(@name,"Row")]/ancestor::*[@enabled="true"])[1]',
	eligibleTicketsSheet: iosTextContains('Eligible Tickets'),
	historyListingsTab: iosText('History'),
	listTicketsScreen: iosTextContains('Price Per Ticket'),
	minimumPriceGuidance: '~PriceGuidanceRangeLabel',
	priceGuidanceSection: '~PriceGuidanceContainer',
	pricePerTicketInput: '~EnterTicketPriceViewPriceInput',
	// biome-ignore lint/security/noSecrets: accessibility id for React Native testID.
	priceSetButton: '~AdjustTicketPriceSubmitButtonGTButton',
	recommendedPriceGuidance: '~PriceGuidanceRecommendedLabel',
	sellFeedScreen: iosText('Active Listings'),
	sellScreen: iosText('Add Tickets'),
	successAlert: iosTextContains('Price update successful'),
	successAlertMessage: (message: string) => iosTextContains(message),
	// biome-ignore lint/security/noSecrets: accessibility id for React Native testID.
	ticketPayoutDetails: '~TicketPayoutDetailsContainer',
	ticketPayoutEstimate: '~TicketPayoutDetailsPayout',
} as const;

export type SellSelectorsNativeFlat =
	| typeof SELL_SELECTORS_NATIVE_ANDROID
	| typeof SELL_SELECTORS_NATIVE_IOS;
