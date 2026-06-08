// cspell:words avorite favorited haspopup unsemantic

const MY_TICKETS_MENU_TRIGGER = `(//button[normalize-space()='My Tickets' and @aria-haspopup='menu'] | //button[normalize-space()='My Tickets'])[last()]`;

/** Safely escape a string for use inside an XPath single-quoted literal.
 *  When the value contains a single quote, uses XPath concat() to avoid broken XPath. */
function xpathLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	const parts = value.split("'").map((p) => `'${p}'`);
	return `concat(${parts.join(`, "'", `)})`;
}

function favoriteHref(kind: 'event' | 'performer' | 'venue'): string {
	if (kind === 'event') return '/events/';
	if (kind === 'performer') return '/performers/';
	return '/venues/';
}
/**
 * Selectors for the native account screen (Profile/Account tab).
 * Payment-related selectors (Payment Methods, add card, etc.) live in checkout.selectors.ts.
 */
export const ACCOUNT_SELECTORS_NATIVE_ANDROID = {
	accountScreen:
		'//android.widget.TextView[@text="Account"] | //android.widget.TextView[@text="Profile"] | //*[contains(@content-desc,"Account") or contains(@content-desc,"Profile")]',
	appStoreLink: '',
	buttonByLabel(label: string): string {
		const lit = xpathLiteral(label);
		return `//*[@text=${lit} or @content-desc=${lit}]`;
	},
	deletionModal:
		'//*[contains(@text,"Confirm Your Request") or contains(@content-desc,"Confirm Your Request") or contains(@resource-id,"AccountDeletion")]',
	deletionModalCancelButton:
		// biome-ignore lint/security/noSecrets: Native XPath selector.
		'//*[@text="Cancel" or @content-desc="Cancel" or @resource-id="CancelButton"]',
	deletionModalConfirmButton:
		'//*[(self::android.widget.Button or @clickable="true") and (contains(@text,"Confirm") or contains(@text,"Submit") or contains(@text,"Delete") or contains(@content-desc,"Confirm") or contains(@content-desc,"Submit") or contains(@content-desc,"Delete"))]',
	deletionModalTitle:
		'//*[@text="Confirm Your Request" or @content-desc="Confirm Your Request"]',
	dialogButton(label: string): string {
		const lit = xpathLiteral(label);
		return `//*[self::android.widget.Button or self::android.widget.TextView][@text=${lit} or @content-desc=${lit}]`;
	},
	dialogText(text: string): string {
		const lit = xpathLiteral(text);
		return `//*[contains(@text,${lit}) or contains(@content-desc,${lit})]`;
	},
	disabledButtonByLabel(label: string): string {
		const lit = xpathLiteral(label);
		return `//*[@enabled='false' and (@text=${lit} or @content-desc=${lit})]`;
	},
	discoverEventsCTA:
		'//*[@content-desc="Discover Events"] | //android.widget.TextView[@text="Discover Events"] | //android.widget.Button[@text="Discover Events"]',
	discoverPage:
		'//*[@content-desc="Discover, tab, 1 of 5"] | //android.widget.TextView[contains(@text,"Discover")]',
	emailInput:
		// biome-ignore lint/security/noSecrets: XPath selector for native profile email input.
		'(//*[@text="Email" or @content-desc="Email"]/following::android.widget.EditText[1] | //android.widget.EditText[@resource-id="EmailInput" or @content-desc="EmailInput" or contains(@resource-id,"ProfileEmail") or contains(@content-desc,"ProfileEmail")])[1]',
	emptyStateMessage(message: string) {
		const lit = xpathLiteral(message);
		return `//android.widget.TextView[@text=${lit} or contains(@text,${lit})] | //*[@content-desc=${lit} or contains(@content-desc,${lit})]`;
	},
	faqEntry:
		'//*[contains(@text,"?") or contains(@content-desc,"?") or contains(@resource-id,"faq")]',
	faqSearchInput:
		'//android.widget.EditText[contains(@text,"Search") or contains(@content-desc,"Search")] | //*[@content-desc="Search"]',
	firstTicketCard:
		// biome-ignore lint/security/noSecrets: XPath selector for native ticket UI automation.
		'(//*[contains(@content-desc,"ticket") or contains(@content-desc,"Ticket") or contains(@resource-id,"TicketCard") or contains(@resource-id,"ticketCard")])[1]',
	getAppInPageButton: '',
	getAppMenuItem: '',
	getAppModalCloseButton: '',
	getAppModalContainer: '',
	googlePlayLink: '',
	headerMenuTrigger: '',
	inlineError:
		'//*[contains(@text,"Whoops") or contains(@text,"Something went wrong") or contains(@content-desc,"Whoops") or contains(@content-desc,"Something went wrong")]',
	loginButton:
		'//*[contains(@text,"Log in") or contains(@text,"Log In") or contains(@content-desc,"Log in") or contains(@content-desc,"Log In")]',
	logoutButton:
		'//*[@content-desc="Log Out"] | //*[@content-desc="Log out"] | //android.widget.TextView[@text="Log Out" or @text="Log out"]',
	myAccountHeading: '',
	myAccountMenuItem: '',
	myTicketsDropdown: '',
	myTicketsPageTitle:
		'//*[@content-desc="My Tickets"] | //android.widget.TextView[@text="My Tickets"]',
	nativeDeviceSettingsScreen:
		'//*[contains(@content-desc,"Settings") or contains(@text,"Settings") or contains(@resource-id,"settings")]',
	notificationPreferenceDisabledState:
		// biome-ignore lint/security/noSecrets: XPath selector for native notification switch state.
		'//android.widget.Switch[@checked="false"] | //*[contains(@content-desc,"Notifications") and (contains(@content-desc,"Off") or contains(@content-desc,"Disabled"))]',
	notificationPreferenceEnabledState:
		'//android.widget.Switch[@checked="true"] | //*[contains(@content-desc,"Notifications") and (contains(@content-desc,"On") or contains(@content-desc,"Enabled"))]',
	notificationPreferenceMenuItem:
		'//*[@content-desc="Notifications"] | //android.widget.TextView[@text="Notifications"]',
	notificationPreferenceScreen:
		'//*[@content-desc="Notifications"] | //android.widget.TextView[@text="Notifications"]',
	notificationPreferenceToggle:
		'//*[@content-desc="Notifications" or contains(@content-desc,"notification")] | //android.widget.Switch[contains(@text,"Notification") or @checked]',
	notificationSoftPrompt: '',
	notificationSystemPrompt: '',
	notificationSystemPromptAllowButton: '',
	notificationSystemPromptDenyButton: '',
	notificationTargetScreen:
		'//*[contains(@content-desc,"Notifications") or contains(@text,"Notifications") or contains(@content-desc,"Order") or contains(@text,"Order") or contains(@content-desc,"Account") or contains(@text,"Account")]',
	orderConfirmationPage:
		'//*[@content-desc="Order Confirmation"] | //android.widget.TextView[@text="Order Confirmation"]',
	phoneInput: '',
	phoneValidationError: '',
	profileField(label: string): string {
		const lit = xpathLiteral(label);
		return `//*[@text=${lit} or @content-desc=${lit}]`;
	},
	profileNameInput:
		// biome-ignore lint/security/noSecrets: XPath selector for native profile name input.
		'(//*[@text="Name" or @content-desc="Name"]/following::android.widget.EditText[1] | //android.widget.EditText[@resource-id="NameInput" or @content-desc="NameInput" or contains(@resource-id,"ProfileName") or contains(@content-desc,"ProfileName")])[1]',
	profilePhoneInput:
		// biome-ignore lint/security/noSecrets: XPath selector for native profile phone input.
		'(//*[@text="Phone" or @content-desc="Phone"]/following::android.widget.EditText[1] | //android.widget.EditText[@resource-id="PhoneInput" or @content-desc="PhoneInput" or contains(@resource-id,"ProfilePhone") or contains(@content-desc,"ProfilePhone")])[1]',
	profileScreen:
		'//android.widget.TextView[contains(@text,"Profile")] | //*[contains(@content-desc,"Profile")]',
	profileTab:
		'//*[@text="Profile" or @content-desc="Profile" or @content-desc="Profile, tab" or starts-with(@content-desc,"Profile, tab,")]',
	profileValue(value: string): string {
		const lit = xpathLiteral(value);
		return `//*[contains(@text,${lit}) or contains(@content-desc,${lit})]`;
	},
	questionInput:
		'//android.widget.EditText[contains(@text,"Ask") or contains(@text,"Message") or contains(@content-desc,"Ask") or contains(@content-desc,"Message")]',
	requestDeleteLink:
		// biome-ignore lint/security/noSecrets: Native XPath selector.
		'//*[contains(@text,"Request Account Deletion") or contains(@content-desc,"Request Account Deletion") or contains(@resource-id,"RequestAccountDeletion")]',
	resaleListingsContent:
		'//*[not(contains(@content-desc,", tab")) and (contains(@resource-id,"listing") or contains(@resource-id,"Listing") or contains(@text,"Active Listings") or contains(@text,"Sold Listings") or contains(@content-desc,"Active Listings") or contains(@content-desc,"Sold Listings"))]',
	sellTab:
		'//*[@text="Sell" or @content-desc="Sell" or @content-desc="Sell, tab" or starts-with(@content-desc,"Sell, tab,")]',
	sendLinkButton: '',
	sharedTicketCard:
		// biome-ignore lint/security/noSecrets: XPath selector for native shared-ticket UI automation.
		'(//*[contains(@content-desc,"Shared") or contains(@text,"Shared") or contains(@resource-id,"SharedTicket")])[1]',
	sharedTicketList:
		'//*[contains(@content-desc,"Shared") or contains(@text,"Shared")]',
	signOutOption:
		'//*[contains(@text,"Sign out") or contains(@text,"Sign Out") or contains(@content-desc,"Sign out") or contains(@content-desc,"Sign Out")]',
	tabButton(tabName: string) {
		const lit = xpathLiteral(tabName);
		return `//android.widget.TextView[@text=${lit}] | //*[@content-desc=${lit}]`;
	},
	ticketCard:
		// biome-ignore lint/security/noSecrets: XPath selector for native ticket UI automation.
		'(//*[contains(@content-desc,"ticket") or contains(@content-desc,"Ticket") or contains(@resource-id,"TicketCard") or contains(@resource-id,"ticketCard")])[1]',
	ticketCardElement(elementName: string) {
		const lit = xpathLiteral(elementName);
		return `//*[contains(@content-desc,${lit}) or contains(@text,${lit})]`;
	},
	ticketCardUnder(sectionName: string) {
		const lit = xpathLiteral(sectionName);
		return `(//*[contains(@text,${lit}) or contains(@content-desc,${lit})]/following::*[contains(@content-desc,"ticket") or contains(@content-desc,"Ticket") or contains(@resource-id,"TicketCard") or contains(@resource-id,"ticketCard")])[1]`;
	},
	ticketReceiptLineItemAmount(lineItem: string) {
		const lit = xpathLiteral(lineItem);
		return `//*[contains(@content-desc,${lit}) or contains(@text,${lit})]/ancestor::*[contains(@content-desc,"$") or contains(@text,"$") or .//*[contains(@content-desc,"$") or contains(@text,"$")]][1]`;
	},
	ticketsContent:
		'//*[not(contains(@content-desc,", tab")) and (contains(@resource-id,"ticket") or contains(@resource-id,"Ticket") or contains(@text,"Upcoming Events") or contains(@text,"Past Events") or contains(@content-desc,"Upcoming Events") or contains(@content-desc,"Past Events"))]',
	ticketsTab:
		'//*[@text="Tickets" or @content-desc="Tickets" or @content-desc="Tickets, tab" or starts-with(@content-desc,"Tickets, tab,")]',
	titleElement(text: string) {
		const lit = xpathLiteral(text);
		return `//*[@content-desc=${lit} or contains(@content-desc,${lit}) or @text=${lit} or contains(@text,${lit})]`;
	},
	transferTicketCard(transferType: string) {
		const lit = xpathLiteral(transferType);
		return `(//*[contains(@text,${lit}) or contains(@content-desc,${lit})])[1]`;
	},
	viewProfileButton:
		'//android.widget.TextView[@text="View Profile"] | //*[contains(@content-desc,"View Profile")]',
	viewProfileLink:
		'//*[contains(@text,"View Profile") or contains(@content-desc,"View Profile")]',
} as const;

export const ACCOUNT_SELECTORS_NATIVE_IOS = {
	accountScreen: '~Account',
	appStoreLink: '',
	buttonByLabel(label: string): string {
		const lit = xpathLiteral(label);
		return `//*[@name=${lit} or @label=${lit} or @value=${lit}]`;
	},
	deletionModal:
		'//*[contains(@name,"Confirm Your Request") or contains(@label,"Confirm Your Request")]',
	deletionModalCancelButton: '~Cancel',
	deletionModalConfirmButton:
		'//*[self::XCUIElementTypeButton and (contains(@name,"Confirm") or contains(@name,"Submit") or contains(@name,"Delete") or contains(@label,"Confirm") or contains(@label,"Submit") or contains(@label,"Delete"))]',
	deletionModalTitle: '~Confirm Your Request',
	dialogButton(label: string): string {
		const lit = xpathLiteral(label);
		return `//*[self::XCUIElementTypeButton or self::XCUIElementTypeStaticText][@name=${lit} or @label=${lit}]`;
	},
	dialogText(text: string): string {
		const lit = xpathLiteral(text);
		return `//*[contains(@name,${lit}) or contains(@label,${lit}) or contains(@value,${lit})]`;
	},
	disabledButtonByLabel(label: string): string {
		const lit = xpathLiteral(label);
		return `//*[@enabled='false' and (@name=${lit} or @label=${lit} or @value=${lit})]`;
	},
	discoverEventsCTA:
		'~Discover Events | //XCUIElementTypeButton[@name="Discover Events" or @label="Discover Events"] | //XCUIElementTypeStaticText[@name="Discover Events" or @label="Discover Events"]',
	discoverPage:
		// biome-ignore lint/security/noSecrets: XPath selector for native Discover screen detection.
		'~Discover, tab, 1 of 5 | //XCUIElementTypeStaticText[contains(@name,"Discover") or contains(@label,"Discover")]',
	emailInput:
		// biome-ignore lint/security/noSecrets: XPath selector for native profile email input.
		'(//*[@name="Email" or @label="Email"]/following::XCUIElementTypeTextField[1] | //XCUIElementTypeTextField[@name="EmailInput" or @label="EmailInput" or contains(@name,"ProfileEmail") or contains(@label,"ProfileEmail")])[1]',
	emptyStateMessage(message: string) {
		const lit = xpathLiteral(message);
		return `//XCUIElementTypeStaticText[@name=${lit} or @label=${lit} or contains(@name,${lit}) or contains(@label,${lit})]`;
	},
	faqEntry:
		'//*[contains(@name,"?") or contains(@label,"?") or contains(@name,"FAQ") or contains(@label,"FAQ")]',
	faqSearchInput:
		// biome-ignore lint/security/noSecrets: XPath selector for native FAQ search field automation.
		'//XCUIElementTypeSearchField | //XCUIElementTypeTextField[contains(@name,"Search") or contains(@label,"Search")]',
	firstTicketCard:
		// biome-ignore lint/security/noSecrets: XPath selector for native ticket UI automation.
		'(//*[contains(@name,"ticket") or contains(@name,"Ticket") or contains(@label,"ticket") or contains(@label,"Ticket")])[1]',
	getAppInPageButton: '',
	getAppMenuItem: '',
	getAppModalCloseButton: '',
	getAppModalContainer: '',
	googlePlayLink: '',
	headerMenuTrigger: '',
	inlineError:
		'//*[contains(@name,"Whoops") or contains(@name,"Something went wrong") or contains(@label,"Whoops") or contains(@label,"Something went wrong")]',
	loginButton:
		'//*[contains(@label,"Log in") or contains(@label,"Log In") or contains(@name,"Log in") or contains(@name,"Log In")]',
	logoutButton:
		'~Log Out | ~Log out | //XCUIElementTypeButton[@name="Log Out" or @label="Log Out" or @name="Log out" or @label="Log out"]',
	myAccountHeading: '',
	myAccountMenuItem: '',
	myTicketsDropdown: '',
	myTicketsPageTitle:
		'~My Tickets | //XCUIElementTypeStaticText[@name="My Tickets" or @label="My Tickets"]',
	nativeDeviceSettingsScreen:
		// biome-ignore lint/security/noSecrets: XPath selector for native Settings route.
		'//XCUIElementTypeNavigationBar[contains(@name,"Settings")] | //XCUIElementTypeStaticText[contains(@name,"Settings") or contains(@label,"Settings")]',
	notificationPreferenceDisabledState:
		// biome-ignore lint/security/noSecrets: XPath selector for native notification switch state.
		'//XCUIElementTypeSwitch[@value="0" and (contains(@name,"Notification") or contains(@label,"Notification"))] | //XCUIElementTypeCell[contains(@name,"Notifications") or contains(@label,"Notifications")]//XCUIElementTypeSwitch[@value="0"]',
	notificationPreferenceEnabledState:
		// biome-ignore lint/security/noSecrets: XPath selector for native notification switch state.
		'//XCUIElementTypeSwitch[@value="1" and (contains(@name,"Notification") or contains(@label,"Notification"))] | //XCUIElementTypeCell[contains(@name,"Notifications") or contains(@label,"Notifications")]//XCUIElementTypeSwitch[@value="1"]',
	notificationPreferenceMenuItem:
		// biome-ignore lint/security/noSecrets: XPath selector for native notification settings entry.
		'~Notifications | //XCUIElementTypeStaticText[@name="Notifications" or @label="Notifications"] | //XCUIElementTypeButton[@name="Notifications" or @label="Notifications"]',
	notificationPreferenceScreen:
		// biome-ignore lint/security/noSecrets: XPath selector for native notification settings screen.
		'~Notifications | //XCUIElementTypeNavigationBar[@name="Notifications"] | //XCUIElementTypeStaticText[@name="Notifications" or @label="Notifications"]',
	notificationPreferenceToggle:
		// biome-ignore lint/security/noSecrets: XPath selector for native notification switch control.
		'//XCUIElementTypeSwitch[contains(@name,"Notification") or contains(@label,"Notification")] | //XCUIElementTypeCell[contains(@name,"Notifications") or contains(@label,"Notifications")]//XCUIElementTypeSwitch',
	notificationSoftPrompt:
		// biome-ignore lint/security/noSecrets: XPath selector for native notification prompt text.
		'//*[not(self::XCUIElementTypeAlert) and not(ancestor::XCUIElementTypeAlert) and (contains(translate(@name,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"turn on notifications") or contains(translate(@label,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"turn on notifications") or contains(translate(@value,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"turn on notifications") or contains(translate(@name,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"enable notifications") or contains(translate(@label,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"enable notifications") or contains(translate(@value,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"enable notifications") or contains(translate(@name,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"not now") or contains(translate(@label,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"not now") or contains(translate(@value,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"not now"))]',
	notificationSystemPrompt:
		// biome-ignore lint/security/noSecrets: XPath selector for iOS system permission alert.
		'//XCUIElementTypeAlert[.//XCUIElementTypeButton[@name="Allow" or @label="Allow"] or .//*[contains(translate(@name,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"notification") or contains(translate(@label,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"notification")]]',
	notificationSystemPromptAllowButton:
		'//XCUIElementTypeAlert//XCUIElementTypeButton[@name="Allow" or @label="Allow"]',
	notificationSystemPromptDenyButton:
		// biome-ignore lint/security/noSecrets: XPath selector for iOS system permission alert.
		'//XCUIElementTypeAlert//XCUIElementTypeButton[@name="Don\u2019t Allow" or @label="Don\u2019t Allow" or @name="Don\'t Allow" or @label="Don\'t Allow"]',
	notificationTargetScreen:
		'//*[contains(@name,"Notifications") or contains(@label,"Notifications") or contains(@name,"Order") or contains(@label,"Order") or contains(@name,"Account") or contains(@label,"Account")]',
	orderConfirmationPage:
		'~Order Confirmation | //XCUIElementTypeStaticText[@name="Order Confirmation" or @label="Order Confirmation"]',
	phoneInput: '',
	phoneValidationError: '',
	profileField(label: string): string {
		const lit = xpathLiteral(label);
		return `//*[@name=${lit} or @label=${lit} or @value=${lit}]`;
	},
	profileNameInput:
		// biome-ignore lint/security/noSecrets: XPath selector for native profile name input.
		'(//*[@name="Name" or @label="Name"]/following::XCUIElementTypeTextField[1] | //XCUIElementTypeTextField[@name="NameInput" or @label="NameInput" or contains(@name,"ProfileName") or contains(@label,"ProfileName")])[1]',
	profilePhoneInput:
		// biome-ignore lint/security/noSecrets: XPath selector for native profile phone input.
		'(//*[@name="Phone" or @label="Phone"]/following::XCUIElementTypeTextField[1] | //XCUIElementTypeTextField[@name="PhoneInput" or @label="PhoneInput" or contains(@name,"ProfilePhone") or contains(@label,"ProfilePhone")])[1]',
	profileScreen: '//*[contains(@name,"Profile") or contains(@label,"Profile")]',
	profileTab:
		'//*[@label="Profile" or @name="Profile" or @label="Profile, tab" or @name="Profile, tab" or starts-with(@label,"Profile, tab,") or starts-with(@name,"Profile, tab,")]',
	profileValue(value: string): string {
		const lit = xpathLiteral(value);
		return `//*[contains(@name,${lit}) or contains(@label,${lit}) or contains(@value,${lit})]`;
	},
	questionInput:
		// biome-ignore lint/security/noSecrets: XPath selector for native chat input automation.
		'//XCUIElementTypeTextField[contains(@name,"Ask") or contains(@label,"Ask") or contains(@name,"Message") or contains(@label,"Message")]',
	requestDeleteLink:
		'//*[contains(@name,"Request Account Deletion") or contains(@label,"Request Account Deletion")]',
	resaleListingsContent:
		'//*[not(contains(@label,", tab")) and not(contains(@name,", tab")) and (contains(@label,"Active Listings") or contains(@label,"Sold Listings") or contains(@name,"Active Listings") or contains(@name,"Sold Listings"))]',
	sellTab:
		'//*[@label="Sell" or @name="Sell" or @label="Sell, tab" or @name="Sell, tab" or starts-with(@label,"Sell, tab,") or starts-with(@name,"Sell, tab,")]',
	sendLinkButton: '',
	sharedTicketCard:
		// biome-ignore lint/security/noSecrets: XPath selector for native shared-ticket UI automation.
		'(//*[contains(@name,"Shared") or contains(@label,"Shared")])[1]',
	sharedTicketList:
		'//*[contains(@name,"Shared") or contains(@label,"Shared")]',
	signOutOption:
		'//*[contains(@label,"Sign out") or contains(@label,"Sign Out") or contains(@name,"Sign out") or contains(@name,"Sign Out")]',
	tabButton(tabName: string) {
		const lit = xpathLiteral(tabName);
		return `//XCUIElementTypeStaticText[@name=${lit} or @label=${lit}] | //XCUIElementTypeButton[@name=${lit} or @label=${lit}]`;
	},
	ticketCard:
		// biome-ignore lint/security/noSecrets: XPath selector for native ticket UI automation.
		'(//*[contains(@name,"ticket") or contains(@name,"Ticket") or contains(@label,"ticket") or contains(@label,"Ticket")])[1]',
	ticketCardElement(elementName: string) {
		const lit = xpathLiteral(elementName);
		return `//*[contains(@name,${lit}) or contains(@label,${lit})]`;
	},
	ticketCardUnder(sectionName: string) {
		const lit = xpathLiteral(sectionName);
		return `(//*[contains(@name,${lit}) or contains(@label,${lit})]/following::*[contains(@name,"ticket") or contains(@name,"Ticket") or contains(@label,"ticket") or contains(@label,"Ticket")])[1]`;
	},
	ticketReceiptLineItemAmount(lineItem: string) {
		const lit = xpathLiteral(lineItem);
		return `//*[contains(@name,${lit}) or contains(@label,${lit})]/ancestor::*[contains(@name,"$") or contains(@label,"$") or .//*[contains(@name,"$") or contains(@label,"$")]][1]`;
	},
	ticketsContent:
		'//*[not(contains(@label,", tab")) and not(contains(@name,", tab")) and (contains(@label,"Upcoming Events") or contains(@label,"Past Events") or contains(@name,"Upcoming Events") or contains(@name,"Past Events"))]',
	ticketsTab:
		'//*[@label="Tickets" or @name="Tickets" or @label="Tickets, tab" or @name="Tickets, tab" or starts-with(@label,"Tickets, tab,") or starts-with(@name,"Tickets, tab,")]',
	titleElement(text: string) {
		const lit = xpathLiteral(text);
		return `//*[@name=${lit} or @label=${lit} or contains(@name,${lit}) or contains(@label,${lit})]`;
	},
	transferTicketCard(transferType: string) {
		const lit = xpathLiteral(transferType);
		return `(//*[contains(@name,${lit}) or contains(@label,${lit})])[1]`;
	},
	viewProfileButton:
		'//*[contains(@label,"View Profile") or contains(@name,"View Profile")]',
	viewProfileLink:
		'//*[contains(@name,"View Profile") or contains(@label,"View Profile")]',
} as const;

export type AccountSelectorsNativeFlat =
	| typeof ACCOUNT_SELECTORS_NATIVE_ANDROID
	| typeof ACCOUNT_SELECTORS_NATIVE_IOS;

export const ACCOUNT_SELECTORS_WEB = {
	/** Sentinel used to confirm the account dropdown is open: My Account only appears inside the open menu. */
	accountMenuOpen: `(//a[normalize-space()='My Account'] | //button[normalize-space()='My Account' and not(@aria-haspopup)])[last()]`,
	/** "My Tickets" button in the header — the account dropdown trigger (aria-haspopup="menu"). */
	accountMenuTrigger: MY_TICKETS_MENU_TRIGGER,

	// ---------------------------------------------------------------------------
	// Account deletion / My Account (from account-deletion PR)
	// ---------------------------------------------------------------------------
	accountScreen: '',

	/** Active (highlighted) navigation option in the account sidebar or tab bar.
	 *  Requires an observable active state instead of falling back to any visible item. */
	activeNavOption(label: string): string {
		const lit = xpathLiteral(label);
		const active = `contains(concat(' ', normalize-space(@class), ' '), ' active ') or contains(concat(' ', normalize-space(@class), ' '), ' selected ') or @aria-current='page' or @aria-current='true' or @aria-selected='true'`;
		const text = `contains(normalize-space(),${lit})`;
		return [
			`//li//a[${text} and (${active})]`,
			`//li//button[${text} and (${active})]`,
			`//a[${text} and (${active})]`,
			`//button[${text} and (${active}) and not(@aria-haspopup='menu')]`,
			`//*[@role='tab'][${text} and @aria-selected='true']`,
		].join(' | ');
	},
	activePromosList: `(//*[contains(@data-testid,'active-promos') or contains(@class,'active-promos')])[last()]`,
	activePromoTitle: `(//*[contains(@data-testid,'active-promos')]//*[contains(@class,'title') or contains(@class,'name') or contains(@class,'code')] | //h3[ancestor::*[contains(@class,'active-promo')]] | //*[@data-testid='promo-title'])[last()]`,
	addCreditOrDebitCardOption: '',
	appStoreLink: `//*[@role='dialog'][.//*[contains(normalize-space(),'Get the App')]]//a[contains(@href,'apps.apple.com')] | //dialog[.//*[contains(normalize-space(),'Get the App')]]//a[contains(@href,'apps.apple.com')]`,
	buttonByLabel(label: string): string {
		const lc = xpathLiteral(label.toLowerCase());
		return `(//button[translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')=${lc}])[last()]`;
	},
	deletionModal: `//dialog[.//*[normalize-space()='Confirm Your Request']] | //div[@role='dialog'][.//*[normalize-space()='Confirm Your Request']]`,
	deletionModalCancelButton: `(//dialog//button[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'cancel')] | //div[@role='dialog']//button[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'cancel')])[last()]`,
	deletionModalConfirmButton: `(//dialog//button[normalize-space() and not(contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'cancel')) and not(@aria-label='Close' or @aria-label='close' or @data-testid='dialog-button-close')] | //div[@role='dialog']//button[normalize-space() and not(contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'cancel')) and not(@aria-label='Close' or @aria-label='close' or @data-testid='dialog-button-close')])[last()]`,
	deletionModalTitle: `//dialog//*[normalize-space()='Confirm Your Request'] | //div[@role='dialog']//*[normalize-space()='Confirm Your Request']`,

	/** Close button for a blocking overlay/dialog — scoped to open dialogs to avoid closing the login modal. */
	dialogCloseButton: `(//dialog[@open]//button[@data-testid='dialog-button-close'] | //div[@role='dialog']//button[@data-testid='dialog-button-close'] | //dialog[@open]//button[@aria-label='Close' or @aria-label='Close dialog'])[1]`,
	discountDescription: `(//*[contains(@class,'discount') or contains(@class,'description') or @data-testid='promo-description'][ancestor::*[contains(@class,'promo')]])[last()]`,

	/** "Discover Events" call-to-action button/link on the My Tickets empty state.
	 *  Case-insensitive: CSS text-transform may uppercase the DOM text "Discover Events" to "DISCOVER EVENTS". */
	discoverEventsCTA: `(//button[translate(normalize-space(),'abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ')='DISCOVER EVENTS'] | //a[translate(normalize-space(),'abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ')='DISCOVER EVENTS'])[last()]`,

	/** The Discover / home page root. */
	discoverPage: `(//h1[contains(normalize-space(),'Find your next great experience')] | //h1[contains(normalize-space(),'Popular Events')] | //*[@data-testid='discover-page'])[last()]`,
	emailInput: `(//input[@type='email' or @name='email' or @name='emailAddress' or @id='email'])[last()]`,

	/** Empty-state icon (overlapping tickets illustration) on the My Tickets page.
	 *  Uses container-based fallback: the section/div that holds both the
	 *  "Discover Events" CTA and "you have no" text is the empty-state area. */
	emptyStateIcon: `//*[@data-testid='empty-state-icon'] | //*[contains(@class,'empty-state') or contains(@class,'EmptyState') or contains(@class,'emptyState')] | //section[.//*[normalize-space()='Discover Events']] | //article[.//*[normalize-space()='Discover Events']] | //div[.//*[normalize-space()='Discover Events'] and .//*[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'you have no')]]`,

	/** Empty-state message text — case-insensitive: app may lowercase the tab name
	 *  (e.g. "upcoming") even though the feature passes "Upcoming". */
	emptyStateMessage(message: string): string {
		const lc = message.toLowerCase();
		return `//*[translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')=${xpathLiteral(lc)}]`;
	},
	errorMessage(text: string): string {
		const lit = xpathLiteral(text);
		return `(//*[contains(@class,'error') or @role='alert'][contains(normalize-space(),${lit})] | //*[@data-testid='promo-error' and contains(normalize-space(),${lit})] | //span[normalize-space()=${lit}] | //p[normalize-space()=${lit}])[last()]`;
	},
	firstNameInput: `(//input[@name='firstName' or @name='first_name' or @id='firstName' or @placeholder='First Name'])[last()]`,

	/** First ticket card in the current tab (Upcoming or Past). */
	firstTicketCard: `(//a[contains(@href,'/order') and .//img] | //a[contains(@href,'/order')] | //*[contains(@class,'ticket-card') or contains(@class,'TicketCard') or @data-testid='ticket-card'] | //li[contains(@class,'ticket') or contains(@class,'Order')] | //article[contains(@class,'ticket')])[1]`,
	getAppInPageButton: `(//main//button[normalize-space()='Get the App'] | //main//a[normalize-space()='Get the App'] | //*[not(ancestor::header)][normalize-space()='Get the App'])[last()]`,
	getAppMenuItem: `header a:has-text("Get the App"):visible, header button:has-text("Get the App"):visible, [role='menu'] a:has-text("Get the App"):visible, [role='menu'] button:has-text("Get the App"):visible, [role='menuitem']:has-text("Get the App"):visible`,
	getAppModalCloseButton: `//*[@role='dialog'][.//*[contains(normalize-space(),'Get the App')]]//button[@data-testid='dialog-button-close' or @aria-label='Close' or @aria-label='Close dialog'] | //dialog[.//*[contains(normalize-space(),'Get the App')]]//button[@data-testid='dialog-button-close' or @aria-label='Close' or @aria-label='Close dialog']`,
	getAppModalContainer: `//*[@role='dialog'][.//*[contains(normalize-space(),'Get the App')]] | //dialog[@open and .//*[contains(normalize-space(),'Get the App')]]`,
	googlePlayLink: `//*[@role='dialog'][.//*[contains(normalize-space(),'Get the App')]]//a[contains(@href,'play.google.com')] | //dialog[.//*[contains(normalize-space(),'Get the App')]]//a[contains(@href,'play.google.com')]`,
	// cspell:disable-next-line
	headerMenuTrigger: MY_TICKETS_MENU_TRIGGER,
	heading(text: string): string {
		const lit = xpathLiteral(text);
		return `//*[self::h1 or self::h2 or self::h3][contains(normalize-space(),${lit})]`;
	},
	inlineError: `(//*[contains(@class,'error') and normalize-space()] | //*[@role='alert' and normalize-space()] | //*[contains(@data-testid,'error')])[last()]`,
	inlineErrorMessage(message: string): string {
		const lit = xpathLiteral(message);
		return `(//*[contains(@class,'error') or @role='alert'][contains(normalize-space(),${lit})] | //*[@data-testid='inline-error' and contains(normalize-space(),${lit})] | //span[normalize-space()=${lit}] | //p[normalize-space()=${lit}])[last()]`;
	},
	inputPrefilledField(label: string, value: string): string {
		const labelLit = xpathLiteral(label);
		const valueLit = xpathLiteral(value);
		return `(//input[@id=//label[normalize-space()=${labelLit}]/@for and @value=${valueLit}] | //label[normalize-space()=${labelLit}]//input[@value=${valueLit}] | //input[@placeholder=${labelLit} or @aria-label=${labelLit}][@value=${valueLit}])[last()]`;
	},
	inputWithAnyValue(label: string): string {
		const lit = xpathLiteral(label);
		return `(//input[@id=//label[normalize-space()=${lit}]/@for][string-length(@value) > 0] | //label[normalize-space()=${lit}]//input[string-length(@value) > 0] | //input[@placeholder=${lit} or @aria-label=${lit}][string-length(@value) > 0])[last()]`;
	},
	instructionText(fragment: string): string {
		const lit = xpathLiteral(fragment);
		return `(//p[contains(normalize-space(),${lit})] | //span[contains(normalize-space(),${lit})] | //div[contains(normalize-space(),${lit}) and not(.//*[self::button or self::a or self::h1 or self::h2 or self::h3])])[1]`;
	},
	labelElement(text: string): string {
		const lit = xpathLiteral(text);
		return `(//label[normalize-space()=${lit}] | //*[@data-testid='label' and normalize-space()=${lit}])[last()]`;
	},
	lastNameInput: `(//input[@name='lastName' or @name='last_name' or @id='lastName' or @placeholder='Last Name'])[last()]`,
	linkOrButtonByLabel(label: string): string {
		const lc = xpathLiteral(label.toLowerCase());
		return `(//a[translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')=${lc}] | //button[translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')=${lc}])[last()]`;
	},

	/** A single option inside the open account dropdown menu by visible label.
	 *  Case-insensitive: feature table uses "Log out" but app may render "Log Out".
	 *  No ancestor::header exclusion — the dropdown itself may be rendered inside the
	 *  header element (not a portal), so the items are reachable via header ancestors.
	 *  Unscoped //a and //button branches removed — the first branch already covers all
	 *  descendants of a role='menu' container, including anchor and button elements. */
	menuOption(label: string): string {
		const lc = xpathLiteral(label.toLowerCase());
		return `(//*[@role='menu']//*[translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')=${lc}] | //*[@role='menuitem'][translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')=${lc}])[last()]`;
	},
	/** "My Tickets" item in the mobile nav drawer — uses [1] because the drawer button appears before a hidden desktop duplicate. */
	mobileMyTicketsItem: `(//a[normalize-space()='My Tickets'] | //button[normalize-space()='My Tickets'])[1]`,
	/** Mobile hamburger button — opens the slide-out nav drawer. */
	mobileNavToggle: `//button[@aria-label='Open navigation menu']`,
	myAccountHeading: `(//h1[normalize-space()='My Account'] | //*[@data-testid='my-account-heading'])[last()]`,
	// cspell:disable-next-line
	myAccountMenuItem: `(//button[normalize-space()='My Account' and not(@aria-haspopup)])[last()]`,
	myFavorites: {
		activeTab(label: string): string {
			const lit = xpathLiteral(label);
			return `//*[@role='tab' and contains(normalize-space(),${lit}) and @aria-selected='true'] | //button[contains(normalize-space(),${lit}) and (@aria-selected='true' or @aria-current='page' or contains(@class,'active') or contains(@class,'selected'))]`;
		},
		card(kind: 'event' | 'performer' | 'venue'): string {
			const href = favoriteHref(kind);
			return `(//main//a[contains(@href,'${href}')][.//img or .//*[normalize-space()]])[1]`;
		},
		cardDetail(text: string): string {
			const lit = xpathLiteral(text);
			return `//main//*[contains(normalize-space(),${lit})]`;
		},
		emptyStateCallToAction: `(//main//a[normalize-space()='Discover Events'] | //main//button[normalize-space()='Discover Events'] | //main//a[contains(normalize-space(),'Find events')] | //main//button[contains(normalize-space(),'Find events')])[last()]`,
		filledCardFavoriteButton(kind: 'event' | 'performer' | 'venue'): string {
			const href = favoriteHref(kind);
			return `(//main//a[contains(@href,'${href}')]/ancestor::*[self::article or self::li or self::div][1]//button[contains(@aria-label,'avorite') or contains(@data-testid,'favorite') or .//*[local-name()='svg']])[1]`;
		},
		page: `//main//*[self::h1 or self::h2][contains(normalize-space(),'My Favorites')] | //*[@data-testid='my-favorites-page']`,
		sectionCard(sectionName: string): string {
			const lit = xpathLiteral(sectionName);
			return `(//*[self::h1 or self::h2][contains(normalize-space(),${lit})]/following::a[.//img or .//*[normalize-space()]])[1]`;
		},
		sectionSeeAllLink(sectionName: string): string {
			const lit = xpathLiteral(sectionName);
			return `(//*[self::h1 or self::h2][contains(normalize-space(),${lit})]/following::a[contains(translate(normalize-space(),'abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ'),'SEE ALL')][1] | //*[self::h1 or self::h2][contains(normalize-space(),${lit})]/following::button[contains(translate(normalize-space(),'abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ'),'SEE ALL')][1])`;
		},
		tab(label: string): string {
			const lit = xpathLiteral(label);
			return `(//*[@role='tab' and contains(normalize-space(),${lit})] | //main//button[contains(normalize-space(),${lit})] | //main//a[contains(normalize-space(),${lit})])[last()]`;
		},
	},
	myFavoritesMenuItem: `(//a[normalize-space()='My Favorites'] | //button[normalize-space()='My Favorites'])[last()]`,
	// cspell:disable-next-line
	myTicketsDropdown: `(//button[@aria-haspopup='menu' and contains(normalize-space(),'My Tickets')])[last()]`,

	/** "My Tickets" link/button inside the open dropdown (no aria-haspopup — that's the trigger, not the item). */
	myTicketsMenuItem: `(//a[normalize-space()='My Tickets'] | //button[normalize-space()='My Tickets' and not(@aria-haspopup='menu')])[last()]`,

	/** My Tickets page heading. */
	myTicketsPageTitle: `(//h1[normalize-space()='My Tickets'] | //*[@data-testid='my-tickets-title'])[last()]`,

	/** Navigation option in the My Tickets sidebar or mobile tab bar — by visible label text.
	 *  Uses contains() so icon SVG <title> text doesn't break exact-match.
	 *  role='tab' fallback covers mobile where tabs are <div role="tab"> rather than <a>/<button>.
	 *  div/span/p exact-match fallbacks cover mobile where tabs are unsemantic <div>/<span> elements.
	 *  Lowercase button fallback covers mobile where tab buttons render text in lowercase
	 *  (e.g. "upcoming" / "past") while the feature passes title-case labels ("Upcoming" / "Past").
	 *  No XPath indexing so the PlaywrightAdapter locator can filter to the first
	 *  *visible* match, skipping any hidden React-portal duplicates or hidden sidebar elements. */
	navOption(label: string): string {
		const lit = xpathLiteral(label);
		const litLc = xpathLiteral(label.toLowerCase());
		return `//li//a[contains(normalize-space(),${lit})] | //li//button[contains(normalize-space(),${lit})] | //a[contains(normalize-space(),${lit}) and not(ancestor::li)] | //button[contains(normalize-space(),${lit}) and not(ancestor::li) and not(@aria-haspopup='menu')] | //*[@role='tab'][contains(normalize-space(),${lit})] | //div[normalize-space()=${lit}] | //span[normalize-space()=${lit}] | //p[normalize-space()=${lit}] | //button[normalize-space()=${litLc}]`;
	},
	notificationPreferenceSection: `(//*[self::section or self::div][.//*[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'notification') or contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'communication preference')]][.//input[@type='checkbox'] or .//button[@aria-pressed]])[last()]`,
	notificationPreferenceToggle: `(//*[self::section or self::div][.//*[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'notification') or contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'communication preference')]]//input[@type='checkbox'] | //*[self::section or self::div][.//*[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'notification') or contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'communication preference')]]//button[@aria-pressed])[last()]`,

	/** Order Confirmation page indicator (URL-based check supplemented by heading). */
	orderConfirmationPage: `(//*[contains(normalize-space(),'Order Confirmation')] | //*[@data-testid='order-confirmation'])[last()]`,
	paymentMethodList: '',
	paymentMethodsSection: '',
	phoneInput: `(//*[@role='dialog'][.//*[contains(normalize-space(),'Get the App')]]//input[@type='tel' or @name='phone' or @data-testid='phone-input' or contains(translate(@placeholder,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'phone')] | //dialog[.//*[contains(normalize-space(),'Get the App')]]//input[@type='tel' or @name='phone' or @data-testid='phone-input' or contains(translate(@placeholder,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'phone')])[last()]`,
	phoneValidationError: `(//*[@role='dialog']//*[contains(normalize-space(),'Please enter a valid phone number')] | //dialog//*[contains(normalize-space(),'Please enter a valid phone number')] | //*[@role='alert'][contains(normalize-space(),'Please enter a valid phone number')])[last()]`,
	profilePhoneInput: `(//input[@type='tel' or @name='phoneNumber' or @name='phone_number' or @id='phoneNumber' or @placeholder='Phone Number'])[last()]`,
	promoCodeInput: `(//input[@placeholder='Enter Promo Code' or @name='promoCode' or @data-testid='promo-code-input'])[last()]`,
	promoCodesSectionTitle: `(//h2[normalize-space()='Promo Codes'] | //*[@data-testid='promo-codes-title'])[last()]`,
	promoErrorMessage: `(//*[contains(@class,'error') and (ancestor::*[contains(@class,'promo')] or ancestor::*[@data-testid='promo-section'])] | //*[@data-testid='promo-error'])[last()]`,
	promoInActiveList(code: string): string {
		const lit = xpathLiteral(code);
		return `//*[contains(@class,'active-promo') or ancestor::*[contains(@data-testid,'active-promos')]][contains(normalize-space(),${lit})]`;
	},
	promoInputByPlaceholder(placeholder: string): string {
		const lit = xpathLiteral(placeholder);
		return `(//input[@placeholder=${lit}])[last()]`;
	},
	promoInputEmpty: `(//input[@placeholder='Enter Promo Code' or @name='promoCode' or @data-testid='promo-code-input'][@value='' or not(@value)])[last()]`,
	promoInputWithValue(value: string): string {
		const lit = xpathLiteral(value);
		return `(//input[@placeholder='Enter Promo Code' or @name='promoCode'][@value=${lit}])[last()]`;
	},
	promoSuccessIcon: `(//*[contains(@class,'success') or contains(@class,'checkmark') or @data-testid='promo-success-icon'] | //*[contains(@data-testid,'active-promos') or contains(@class,'active-promos')])[last()]`,
	redeemButton: `(//button[translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')='redeem'])[last()]`,
	requestDeleteLink: `(//button[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'request account deletion')] | //a[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'request account deletion')])[last()]`,
	saveChangesButton: `(//button[translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')='save changes'])[last()]`,
	savedIcon: `(//*[contains(@class,'saved') or contains(@class,'success') or @data-testid='saved-icon'] | //*[contains(@aria-label,'saved') or contains(@aria-label,'success')] | //button[translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')='save' and not(contains(normalize-space(),'changes'))])[last()]`,
	sendLinkButton: `(//*[@role='dialog'][.//*[contains(normalize-space(),'Get the App')]]//button[normalize-space()='Send Link' or @data-testid='send-link-button'] | //dialog[.//*[contains(normalize-space(),'Get the App')]]//button[normalize-space()='Send Link' or @data-testid='send-link-button'])[last()]`,

	/** Signed-in user email shown in the My Tickets sidebar (any heading level on mobile). */
	sidebarEmail: `(//h1[contains(normalize-space(),'@')] | //h2[contains(normalize-space(),'@')] | //h3[contains(normalize-space(),'@')] | //p[contains(normalize-space(),'@')] | //*[@data-testid='sidebar-email'])[last()]`,

	/** My Tickets sidebar navigation container — anchored on the nav items it must contain.
	 *  No [last()] wrapper: Playwright's .filter({ visible:true }).first() picks the first visible
	 *  match, so the hidden desktop sidebar never wins over the visible mobile tab bar.
	 *  Mobile renders lowercase tab buttons ("upcoming"/"past") with no semantic nav wrapper;
	 *  those fallbacks are at the end and are filtered out on desktop (the buttons are hidden).
	 *  tablist scoped to Upcoming+Past children to avoid matching unrelated tab UIs.
	 *  Standalone button fallbacks scoped to sidebar/tablist ancestors for the same reason. */
	sidebarNavigation: `//*[not(self::body) and not(self::html) and not(ancestor::header) and .//*[contains(normalize-space(),'Upcoming')] and .//*[contains(normalize-space(),'Log Out')] and not(ancestor::*[@role='dialog'])] | //nav[contains(@class,'sidebar') or @data-testid='sidebar-nav'] | //*[@data-testid='sidebar'] | //*[not(self::body) and not(self::html) and not(ancestor::header) and .//*[contains(normalize-space(),'Upcoming')] and .//*[contains(normalize-space(),'Past')] and not(ancestor::*[@role='dialog'])] | //*[@role='tablist'][.//*[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'upcoming')] and .//*[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'past')]] | //button[normalize-space()='upcoming' and (ancestor::*[@role='tablist'] or ancestor::*[@data-testid='sidebar'] or ancestor::nav[contains(@class,'sidebar')])] | //button[normalize-space()='past' and (ancestor::*[@role='tablist'] or ancestor::*[@data-testid='sidebar'] or ancestor::nav[contains(@class,'sidebar')])]`,

	/** Sidebar title matching the given text. */
	sidebarTitle(text: string): string {
		const lit = xpathLiteral(text);
		return `(//h1[normalize-space()=${lit}] | //*[@data-testid='sidebar-title'][normalize-space()=${lit}])[last()]`;
	},
	sidebarTitleText(text: string): string {
		const lit = xpathLiteral(text);
		return `(//h1[normalize-space()=${lit}] | //*[@data-testid='sidebar-title'][normalize-space()=${lit}])[last()]`;
	},

	/** "CLOSE" button on the post-purchase survey modal ("How did you learn about the app?").
	 *  Text may be "Close" in the DOM even though CSS renders it as "CLOSE". */
	surveyModalCloseButton: `//button[translate(normalize-space(),'abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ')='CLOSE']`,

	/** Tab button (Upcoming / Past) on the My Tickets page.
	 *  Mobile screenshots confirm the tabs render as unsemantic <div>/<span> elements with no
	 *  role="tab", so exact-text fallbacks are required in addition to semantic element types.
	 *  No [last()] wrapper: Playwright's .filter({ visible:true }).first() picks the first visible
	 *  match, preventing the hidden desktop sidebar element from winning on mobile viewports. */
	tabButton(tabName: string): string {
		const lit = xpathLiteral(tabName);
		const litLc = xpathLiteral(tabName.toLowerCase());
		return `//button[contains(normalize-space(),${lit})] | //a[contains(normalize-space(),${lit})] | //*[@role='tab'][contains(normalize-space(),${lit})] | //div[normalize-space()=${lit}] | //span[normalize-space()=${lit}] | //p[normalize-space()=${lit}] | //button[normalize-space()=${litLc}]`;
	},

	/** At least one ticket card in the current tab. */
	ticketCard: `(//a[contains(@href,'/order')] | //*[contains(@class,'ticket-card') or contains(@class,'TicketCard') or @data-testid='ticket-card'] | //li[contains(@class,'ticket') or contains(@class,'Order')] | //article[contains(@class,'ticket')])[1]`,
	ticketCardContaining(text: string): string {
		const lit = xpathLiteral(text);
		return `(//a[contains(@href,'/order') and contains(normalize-space(),${lit})] | //*[contains(@class,'ticket-card') or contains(@class,'TicketCard') or @data-testid='ticket-card'][contains(normalize-space(),${lit})] | //li[contains(@class,'ticket') or contains(@class,'Order')][contains(normalize-space(),${lit})] | //article[contains(@class,'ticket')][contains(normalize-space(),${lit})])[1]`;
	},
	titleElement(text: string): string {
		const lit = xpathLiteral(text);
		return `(//h1[normalize-space()=${lit}] | //h2[normalize-space()=${lit}] | //h3[normalize-space()=${lit}] | //*[@data-testid='section-title' and normalize-space()=${lit}] | //a[normalize-space()=${lit}])[last()]`;
	},
} as const;
