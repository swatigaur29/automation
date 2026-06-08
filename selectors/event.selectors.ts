// cspell:words nomnibar
function xpathLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	const parts = value
		.split("'")
		.map((part) => `'${part}'`)
		.join(', "\'", ');
	return `concat(${parts})`;
}

function nativeTextSelector(value: string): string {
	const text = xpathLiteral(value);
	return `//*[contains(@name,${text}) or contains(@label,${text}) or contains(@content-desc,${text}) or contains(@text,${text})]`;
}

const NATIVE_PRICE_TEXT =
	'contains(@name,"$") or contains(@label,"$") or contains(@content-desc,"$") or contains(@text,"$")';
const NATIVE_TICKETS_FROM_TEXT =
	'contains(@name,"Tickets from") or contains(@label,"Tickets from") or contains(@content-desc,"Tickets from") or contains(@text,"Tickets from")';
const NATIVE_LISTING_DETAIL_TEXT =
	'contains(@name,"Includes Fees") or contains(@label,"Includes Fees") or contains(@content-desc,"Includes Fees") or contains(@text,"Includes Fees") or contains(@name,"Section") or contains(@label,"Section") or contains(@content-desc,"Section") or contains(@text,"Section") or contains(@name,"Row") or contains(@label,"Row") or contains(@content-desc,"Row") or contains(@text,"Row")';
const NATIVE_LOWEST_TEXT =
	'contains(@name,"Lowest") or contains(@label,"Lowest") or contains(@content-desc,"Lowest") or contains(@text,"Lowest") or contains(@name,"Cheapest") or contains(@label,"Cheapest") or contains(@content-desc,"Cheapest") or contains(@text,"Cheapest")';
const NATIVE_TICKET_DRAWER_CONTEXT = `//*[${NATIVE_TICKETS_FROM_TEXT}][1]/ancestor::*[self::XCUIElementTypeOther or self::android.view.ViewGroup or self::android.widget.FrameLayout][1]`;
const NATIVE_SEAT_PIN_NODE =
	// biome-ignore lint/security/noSecrets: XPath selector for native seat map pin identifiers.
	'@resource-id="SeatMapPin" or @resource-id="seat-map-pin" or @resource-id="seat_map_pin" or @resource-id="com.myapp:id/SeatMapPin" or @name="SeatMapPin" or @label="SeatMapPin" or @content-desc="SeatMapPin" or @value="seat-map-pin"';
const NATIVE_EVENT_SCREEN_NODE =
	// biome-ignore lint/security/noSecrets: XPath selector for native event screen identifiers.
	'@resource-id="EventScreen" or @resource-id="event-screen" or @resource-id="event_screen" or @resource-id="SeatMap" or @resource-id="seat-map" or @resource-id="seat_map" or @resource-id="SeatMapContainer" or @resource-id="seat-map-container" or @resource-id="seat_map_container" or @name="EventScreen" or @name="SeatMap" or @name="SeatMapContainer" or @label="EventScreen" or @label="SeatMap" or @label="SeatMapContainer" or @content-desc="EventScreen" or @content-desc="SeatMap" or @content-desc="SeatMapContainer"';
const NATIVE_SEAT_MAP_NODE =
	// biome-ignore lint/security/noSecrets: XPath selector for native seat map container identifiers.
	'@resource-id="SeatMap" or @resource-id="seat-map" or @resource-id="seat_map" or @resource-id="SeatMapContainer" or @resource-id="seat-map-container" or @resource-id="seat_map_container" or @name="SeatMap" or @name="SeatMapContainer" or @label="SeatMap" or @label="SeatMapContainer" or @content-desc="SeatMap" or @content-desc="SeatMapContainer"';
const NATIVE_EVENT_SCREEN_CONTEXT = `(//*[${NATIVE_EVENT_SCREEN_NODE}][1] | ${NATIVE_TICKET_DRAWER_CONTEXT} | //*[${NATIVE_TICKETS_FROM_TEXT}][1])[1]`;
const NATIVE_SEAT_MAP_CONTEXT = `(//*[(${NATIVE_SEAT_MAP_NODE}) and (self::XCUIElementTypeMap or self::XCUIElementTypeOther or self::android.view.ViewGroup or self::android.widget.FrameLayout)][1])`;
const NATIVE_PREVIEW_CARD_CONTEXT = `(//*[${NATIVE_LISTING_DETAIL_TEXT}][1]/ancestor::*[self::XCUIElementTypeOther or self::android.view.ViewGroup or self::android.widget.FrameLayout][1])`;
const NATIVE_DEAL_GREEN_PIN =
	// biome-ignore lint/security/noSecrets: XPath selector for native deal-green seat map pin identifiers.
	'@resource-id="SeatMapPinDealGreen" or @resource-id="seat-map-pin-deal-green" or @resource-id="seat_map_pin_deal_green" or @resource-id="com.myapp:id/SeatMapPinDealGreen" or @name="SeatMapPinDealGreen" or @label="SeatMapPinDealGreen" or @content-desc="SeatMapPinDealGreen" or @value="deal-green"';
const NATIVE_STAR_PIN =
	// biome-ignore lint/security/noSecrets: XPath selector for native star seat map pin identifiers.
	'@resource-id="SeatMapPinStar" or @resource-id="seat-map-pin-star" or @resource-id="seat_map_pin_star" or @resource-id="com.myapp:id/SeatMapPinStar" or @name="SeatMapPinStar" or @label="SeatMapPinStar" or @content-desc="SeatMapPinStar" or @value="star"';
const NATIVE_FLAME_PIN =
	// biome-ignore lint/security/noSecrets: XPath selector for native flame seat map pin identifiers.
	'@resource-id="SeatMapPinFlame" or @resource-id="seat-map-pin-flame" or @resource-id="seat_map_pin_flame" or @resource-id="com.myapp:id/SeatMapPinFlame" or @name="SeatMapPinFlame" or @label="SeatMapPinFlame" or @content-desc="SeatMapPinFlame" or @value="flame"';
const NATIVE_ENTITY_HERO_IMAGE =
	// biome-ignore lint/security/noSecrets: XPath selector for native entity hero or banner image identifiers.
	'//XCUIElementTypeImage[contains(@name,"Background") or contains(@label,"Background") or contains(@content-desc,"Background") or contains(@name,"Banner") or contains(@label,"Banner") or contains(@content-desc,"Banner") or @name="OptimizedBackgroundImage"] | //android.widget.ImageView[contains(@resource-id,"background") or contains(@resource-id,"banner") or contains(@content-desc,"Background") or contains(@content-desc,"Banner")]';
export const EVENT_SELECTORS_NATIVE = {
	backButton:
		'//*[@name="Back" or @label="Back" or @content-desc="Back" or @text="Back"]',
	backToMapButton:
		'//*[contains(@name,"BACK TO MAP") or contains(@label,"BACK TO MAP") or contains(@content-desc,"BACK TO MAP") or contains(@text,"BACK TO MAP")]',
	carouselNextButton: '',
	carouselPrevButton: '',
	cheapestListingAnchor: `(//*[@clickable="true"][.//*[${NATIVE_LOWEST_TEXT}] and .//*[${NATIVE_PRICE_TEXT}]])[1]`,
	checkoutContinueButton:
		'//*[contains(@name,"CONTINUE") or contains(@label,"CONTINUE") or contains(@content-desc,"CONTINUE") or contains(@text,"CONTINUE") or contains(@name,"Continue") or contains(@label,"Continue") or contains(@content-desc,"Continue") or contains(@text,"Continue")]',
	closePreviewButton:
		'//*[@name="Close" or @label="Close" or @content-desc="Close" or @text="Close"]',
	dealCard(index: number) {
		return `(${NATIVE_TICKET_DRAWER_CONTEXT}//*[@clickable="true"][.//*[${NATIVE_PRICE_TEXT}] and not(.//*[${NATIVE_LOWEST_TEXT}])])[${index + 1}]`;
	},
	dealCardPrice(index: number) {
		const row = this.dealCard(index);
		return `((${row})//*[${NATIVE_PRICE_TEXT}] | (${row})[${NATIVE_PRICE_TEXT}])[1]`;
	},
	dealCarouselContainer: `(${NATIVE_TICKET_DRAWER_CONTEXT})[1]`,
	displayedPrice: `(${NATIVE_PREVIEW_CARD_CONTEXT}//*[${NATIVE_PRICE_TEXT}])[1]`,
	drawerHandle:
		'//*[contains(@name,"drawer") or contains(@label,"drawer") or contains(@content-desc,"drawer") or contains(@text,"drawer") or contains(@name,"handle") or contains(@label,"handle") or contains(@content-desc,"handle") or contains(@text,"handle")]',
	elementText(text: string) {
		const lit = xpathLiteral(text);
		return `//*[contains(@name,${lit}) or contains(@label,${lit}) or contains(@content-desc,${lit}) or contains(@text,${lit})]`;
	},
	eventDate: `(${NATIVE_EVENT_SCREEN_CONTEXT}//*[contains(@name,"Today") or contains(@label,"Today") or contains(@content-desc,"Today") or contains(@text,"Today") or contains(@name,"Tomorrow") or contains(@label,"Tomorrow") or contains(@content-desc,"Tomorrow") or contains(@text,"Tomorrow")])[1]`,
	eventScreen: NATIVE_EVENT_SCREEN_CONTEXT,
	eventTime: `(${NATIVE_EVENT_SCREEN_CONTEXT}//*[contains(@name,":") or contains(@label,":") or contains(@content-desc,":") or contains(@text,":")])[1]`,
	eventTitle: `(${NATIVE_EVENT_SCREEN_CONTEXT}//XCUIElementTypeStaticText | ${NATIVE_EVENT_SCREEN_CONTEXT}//android.widget.TextView)[1]`,
	heroImage: `(${NATIVE_ENTITY_HERO_IMAGE})[1]`,
	listingCardPerk(_perkName: string, _index = 0) {
		return '';
	},
	listingCards: '',
	listingSeat:
		'(//*[contains(@name,"Section") or contains(@label,"Section") or contains(@content-desc,"Section") or contains(@text,"Section") or contains(@name,"Row") or contains(@label,"Row") or contains(@content-desc,"Row") or contains(@text,"Row")])[1]',
	listMapHarmonyToggle: '',
	listMapSwitch(view: 'List' | 'Map' = 'Map') {
		const text = xpathLiteral(view);
		return `//*[@text=${text} or @label=${text} or @name=${text} or @content-desc=${text}]`;
	},
	mapPinContainer(index: number = 1) {
		return `(${NATIVE_SEAT_MAP_CONTEXT}//*[${NATIVE_SEAT_PIN_NODE}])[${index}]`;
	},
	noDealsMessage:
		'//*[contains(@name,"No tickets") or contains(@label,"No tickets") or contains(@content-desc,"No tickets") or contains(@text,"No tickets")]',
	popularEvent:
		// biome-ignore lint/security/noSecrets: XPath selector for native popular event images.
		'(//XCUIElementTypeImage[@name="OptimizedBackgroundImage"] | //android.widget.ImageView[@resource-id="OptimizedBackgroundImage"])[1]',
	pressZoomOutButton: '',
	previewCard: NATIVE_PREVIEW_CARD_CONTEXT,
	releaseSmoke: {
		closeMenuButton: '',
		dealSection(_dealType: string) {
			return '';
		},
		listingCardContaining(_text: string) {
			return '';
		},
		listingSummaryQuantity(_quantity: string) {
			return '';
		},
		menuContainer: '',
		menuEventOption: '',
		menuText(_text: string) {
			return '';
		},
		nomnibarButton(_label: string) {
			return '';
		},
		pageSurface: '',
		text(_text: string) {
			return '';
		},
		ticketQuantityOption(_quantity: string) {
			return '';
		},
		ticketSummaryQuantity(_quantity: string) {
			return '';
		},
	},
	scheduleHeading: '',
	scheduleMatchItem: '',
	schedulePanel: '',
	seatLabel: `(${NATIVE_SEAT_MAP_CONTEXT}//*[${NATIVE_PRICE_TEXT}])[1]`,
	seatMap: NATIVE_SEAT_MAP_CONTEXT,
	seatPinDealGreen: `${NATIVE_SEAT_MAP_CONTEXT}//*[${NATIVE_DEAL_GREEN_PIN}]`,
	seatPinFlame: `${NATIVE_SEAT_MAP_CONTEXT}//*[${NATIVE_FLAME_PIN}]`,
	seatPinNormal: `(${NATIVE_SEAT_MAP_CONTEXT}//*[${NATIVE_SEAT_PIN_NODE}])[1]`,
	seatPinOther: `(${NATIVE_SEAT_MAP_CONTEXT}//*[${NATIVE_SEAT_PIN_NODE}])[2]`,
	seatPinStar: `${NATIVE_SEAT_MAP_CONTEXT}//*[${NATIVE_STAR_PIN}]`,
	seatPins: `${NATIVE_SEAT_MAP_CONTEXT}//*[${NATIVE_SEAT_PIN_NODE}]`,
	seatQuantityButton:
		// biome-ignore lint/security/noSecrets: XPath selector for native quantity filter labels.
		'(//*[contains(@name,"Ticket") or contains(@label,"Ticket") or contains(@content-desc,"Ticket") or contains(@text,"Ticket") or contains(@name,"ticket") or contains(@label,"ticket") or contains(@content-desc,"ticket") or contains(@text,"ticket") or contains(@name,"Quantity") or contains(@label,"Quantity") or contains(@content-desc,"Quantity") or contains(@text,"Quantity")])[1]',
	seatQuantityOption(quantity: string) {
		const singular = xpathLiteral(`${quantity} Ticket`);
		const plural = xpathLiteral(`${quantity} Tickets`);
		return `(//*[contains(@name,"Ticket Quantity") or contains(@label,"Ticket Quantity") or contains(@content-desc,"Ticket Quantity") or contains(@text,"Ticket Quantity") or contains(@name,"Quantity") or contains(@label,"Quantity") or contains(@content-desc,"Quantity") or contains(@text,"Quantity")][1]/following::*[contains(@name,${singular}) or contains(@label,${singular}) or contains(@content-desc,${singular}) or contains(@text,${singular}) or contains(@name,${plural}) or contains(@label,${plural}) or contains(@content-desc,${plural}) or contains(@text,${plural})])[1]`;
	},
	seatQuantitySelectedOption(quantity: string) {
		const singular = xpathLiteral(`${quantity} Ticket`);
		const plural = xpathLiteral(`${quantity} Tickets`);
		return `//*[(contains(@name,${singular}) or contains(@label,${singular}) or contains(@content-desc,${singular}) or contains(@text,${singular}) or contains(@name,${plural}) or contains(@label,${plural}) or contains(@content-desc,${plural}) or contains(@text,${plural})) and (@selected="true" or @checked="true" or @value="1" or contains(@name,"selected") or contains(@label,"selected") or contains(@content-desc,"selected") or contains(@text,"selected"))]`;
	},
	seatTooltip: '',
	selectedEventCard: '',
	selectedIndicator: '',
	selectedTab(tabName: string) {
		const tab = xpathLiteral(tabName);
		return `//*[(contains(@name,${tab}) or contains(@label,${tab}) or contains(@content-desc,${tab}) or contains(@text,${tab})) and (@selected="true" or @checked="true" or @value="1" or contains(@name,"selected") or contains(@label,"selected") or contains(@content-desc,"selected") or contains(@text,"selected"))]`;
	},
	tab(tabName: string) {
		return nativeTextSelector(tabName);
	},
	tabContent(content: string) {
		return nativeTextSelector(content);
	},
	ticketDrawer: `(${NATIVE_TICKET_DRAWER_CONTEXT})[1]`,
	ticketQuantityHeading:
		'//*[contains(@name,"Ticket Quantity") or contains(@label,"Ticket Quantity") or contains(@content-desc,"Ticket Quantity") or contains(@text,"Ticket Quantity") or contains(@name,"Quantity") or contains(@label,"Quantity") or contains(@content-desc,"Quantity") or contains(@text,"Quantity")]',
	topDealsHeading:
		'//*[contains(@name,"Tickets from") or contains(@label,"Tickets from") or contains(@content-desc,"Tickets from") or contains(@text,"Tickets from")]',
	venueName: `(${NATIVE_EVENT_SCREEN_CONTEXT}//XCUIElementTypeStaticText | ${NATIVE_EVENT_SCREEN_CONTEXT}//android.widget.TextView)[2]`,
	zoomOutButton:
		'//*[contains(@name,"zoom out") or contains(@label,"zoom out") or contains(@content-desc,"zoom out") or contains(@text,"zoom out")]',
} as const;

export const EVENT_SELECTORS_WEB = {
	backButton: `//button[@aria-label='Back'] | //button[contains(@aria-label, 'back')]`,
	backToMapButton: `//button[normalize-space()='BACK TO MAP']`,
	carouselNextButton: `//button[@aria-label='Next items' or @aria-label='next']`,
	carouselPrevButton: `//button[@aria-label='Previous items' or @aria-label='previous']`,
	cheapestListingAnchor: `//*[contains(normalize-space(.), 'Lowest price') or contains(normalize-space(.), 'Cheapest')][ancestor::*[self::a or self::button] or self::a or self::button][1]/ancestor-or-self::*[self::a or self::button][1] | //*[contains(normalize-space(.), 'Lowest price') or contains(normalize-space(.), 'Cheapest')][1]/ancestor::*[contains(@data-testid, 'listing-card') or self::a or self::button][1]`,
	checkoutContinueButton: `//button[normalize-space()='CONTINUE' or normalize-space()='Continue']`,
	closePreviewButton: `//button[@aria-label='Close'] | //button[normalize-space()='Close']`,
	dealCard(index: number) {
		return `//div[@data-testid='listing-card-${index}']/a`;
	},
	dealCardPrice(index: number) {
		return `//div[@data-testid='listing-card-${index}']//span[contains(@class, 'price') or contains(@class, 'Price')]`;
	},
	dealCarouselContainer: `//div[@data-testid='list-carousel']`,
	displayedPrice: `//*[@data-testid='ticket-price'] | //span[contains(text(),'$')][not(ancestor::*[@role='dialog'])]`,
	drawerHandle: `//*[@role='button' and contains(translate(@aria-label,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'drawer')]`,
	elementText(text: string) {
		const lit = xpathLiteral(text);
		return `//*[contains(normalize-space(), ${lit})]`;
	},
	eventDate: `//*[@data-testid='event-date'] | //time[@datetime]`,
	eventScreen: `//*[@data-testid='event-page'] | //*[@data-testid='seat-map'] | //*[@data-testid='list-carousel']`,
	eventTime: `//*[@data-testid='event-time'] | //time[@datetime]`,
	eventTitle: `//h1`,
	heroImage:
		// biome-ignore lint/security/noSecrets: XPath selector for web hero/banner image attributes.
		'//img[contains(@alt, "hero") or contains(@alt, "banner") or contains(@class, "hero") or contains(@class, "banner")][1]',
	listingCardPerk(perkName: string, index = 0) {
		// XPath single-quote safe: use concat() when the value contains apostrophes
		const safe = perkName.includes("'")
			? `concat('${perkName.split("'").join("', \"'\", '")}')`
			: `'${perkName}'`;
		return `//div[@data-testid='listing-card-${index}']//span[normalize-space()=${safe}]`;
	},
	listingCards: `//div[starts-with(@data-testid, 'listing-card-')]`,
	listingSeat: `//*[@data-testid='listing-seat'] | //div[@data-testid='map-pin-container']`,
	listMapHarmonyToggle: `//*[@role='switch' and contains(@aria-label, 'Switch to update event list while moving the map')] | //input[@type='checkbox' and contains(@aria-label, 'Switch to update event list while moving the map')] | //*[normalize-space()='Switch to update event list while moving the map']/ancestor::*[self::label or self::button or @role='switch'][1]`,
	listMapSwitch(view: 'List' | 'Map' = 'Map') {
		const lit = xpathLiteral(view);
		return `//*[@role='tablist'][.//*[normalize-space()='List'] and .//*[normalize-space()='Map']]//*[@role='tab' and normalize-space()=${lit}] | //button[normalize-space()=${lit}] | //*[@role='switch' and (contains(@aria-label, 'Map') or contains(@aria-label, 'map'))] | //*[.//*[normalize-space()='List'] and .//*[normalize-space()='Map']][self::button or @role='button' or @role='switch'][1]`;
	},
	mapPinContainer(index: number = 1) {
		return `//div[@data-testid='map-pin-container'][${index}]`;
	},
	noDealsMessage: `//p[contains(., 'No deals available')] | //span[contains(., 'No deals')]`,
	popularEvent: `//ul[@data-testid='list-carousel']//a[@data-analytics-interaction='carousel_tile'][not(contains(@data-analytics-payload-collection,'Recently'))]`,
	pressZoomOutButton: `//button[@aria-label='-'] | //button[contains(@aria-label, 'zoom out')]`,
	previewCard: `//*[@data-testid='listing-card-0']`,
	releaseSmoke: {
		closeMenuButton: `((//*[@role='dialog' or @role='menu' or contains(@class,'Popover') or contains(@class,'Menu')][.//*[contains(normalize-space(),'Ticket') or contains(normalize-space(),'Event')]])[last()]//button[@aria-label='Close' or @aria-label='close' or contains(normalize-space(),'Close')])[last()]`,
		dealSection(dealType: string) {
			const text = xpathLiteral(dealType);
			return `//section[.//*[contains(normalize-space(), ${text})]] | //*[(self::h2 or self::h3) and contains(normalize-space(), ${text})]/ancestor::section[1]`;
		},
		listingCardContaining(text: string) {
			const value = xpathLiteral(text);
			return `//div[starts-with(@data-testid,'listing-card-')][.//*[contains(normalize-space(), ${value})]]/a`;
		},
		listingSummaryQuantity(quantity: string) {
			const value = xpathLiteral(quantity);
			return `//main//*[contains(@data-testid,'listing') or contains(@data-testid,'ticket') or contains(@class,'Listing') or contains(@class,'Ticket')][.//*[contains(normalize-space(), ${value})]]`;
		},
		menuContainer: `(//*[@role='dialog' or @role='menu' or contains(@class,'Popover') or contains(@class,'Menu')][.//*[contains(normalize-space(),'Ticket') or contains(normalize-space(),'Event')]])[last()]`,
		menuEventOption: `((//*[@role='dialog' or @role='menu' or contains(@class,'Popover') or contains(@class,'Menu')][.//*[contains(normalize-space(),'Event')]])[last()]//a[contains(@href,'/events/')])[1]`,
		menuText(text: string) {
			const value = xpathLiteral(text);
			return `(//*[@role='dialog' or @role='menu' or contains(@class,'Popover') or contains(@class,'Menu')][.//*[contains(normalize-space(),'Ticket') or contains(normalize-space(),'Event')]])[last()]//*[contains(normalize-space(), ${value})]`;
		},
		nomnibarButton(label: string) {
			const text = xpathLiteral(label);
			return `(//main//*[contains(@data-testid,'nomnibar') or contains(@class,'Nomnibar') or contains(@class,'nomnibar') or contains(@class,'EventInfo') or contains(@class,'event-info')]//button[contains(normalize-space(), ${text}) or contains(@aria-label, ${text})] | //main//*[contains(@data-testid,'nomnibar') or contains(@class,'Nomnibar') or contains(@class,'nomnibar') or contains(@class,'EventInfo') or contains(@class,'event-info')]//*[@role='button'][contains(normalize-space(), ${text}) or contains(@aria-label, ${text})])[1]`;
		},
		pageSurface: `//main`,
		text(text: string) {
			const value = xpathLiteral(text);
			return `//main//*[contains(normalize-space(), ${value})]`;
		},
		ticketQuantityOption(quantity: string) {
			const text = xpathLiteral(quantity);
			return `(//*[@role='dialog' or @role='menu' or contains(@class,'Popover') or contains(@class,'Menu')][.//*[contains(normalize-space(),'Ticket')]])[last()]//*[self::button or self::a or @role='button'][contains(normalize-space(), ${text})]`;
		},
		ticketSummaryQuantity(quantity: string) {
			const value = xpathLiteral(quantity);
			return `//main//*[contains(@data-testid,'summary') or contains(@data-testid,'order') or contains(@class,'Summary') or contains(@class,'summary')][.//*[contains(normalize-space(), ${value})]]`;
		},
	},
	scheduleHeading: `//h2[contains(., 'Schedule')] | //button[contains(., 'Schedule')]`,
	scheduleMatchItem: `//div[@data-testid='schedule-item'] | //li[contains(@class, 'schedule')]`,
	schedulePanel: `//div[contains(@class, 'SchedulePanel') or @data-testid='schedule-panel']`,
	seatLabel: `//*[@data-testid='listing-seat']//span[contains(text(),'$')] | //*[@data-testid='map-pin-container']//*[contains(text(),'$')]`,
	seatMap: `//div[@data-testid='map-pin-container'][1]`,
	seatPinDealGreen: `//div[@data-testid='map-pin-container'][contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'deal') and contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'green')]`,
	seatPinFlame: `//div[@data-testid='map-pin-container'][contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'flame') or contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'fire')]`,
	seatPinNormal: `//div[@data-testid='map-pin-container'][not(.//*[@data-testid='listing-seat'])]`,
	seatPinOther: `//div[@data-testid='map-pin-container'][not(.//*[@data-testid='listing-seat'])]//a`,
	seatPinStar: `//div[@data-testid='map-pin-container'][contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'star')]`,
	seatPins: `//div[@data-testid='map-pin-container']`,
	seatQuantityButton: `//button[contains(translate(normalize-space(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'ticket') or contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'ticket') or contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'quantity')] | //*[@role='button' and (contains(translate(normalize-space(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'ticket') or contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'ticket') or contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'quantity'))]`,
	seatQuantityOption(quantity: string) {
		const singular = xpathLiteral(`${quantity} Ticket`);
		const plural = xpathLiteral(`${quantity} Tickets`);
		return `(//*[contains(normalize-space(), 'Ticket Quantity') or contains(normalize-space(), 'Quantity')][1]/following::*[contains(normalize-space(), ${singular}) or contains(normalize-space(), ${plural})])[1]`;
	},
	seatQuantitySelectedOption(quantity: string) {
		const singular = xpathLiteral(`${quantity} Ticket`);
		const plural = xpathLiteral(`${quantity} Tickets`);
		return `//*[(contains(normalize-space(), ${singular}) or contains(normalize-space(), ${plural})) and (@aria-selected='true' or @aria-checked='true' or @checked or contains(@class,'selected') or contains(normalize-space(), 'selected'))]`;
	},
	seatTooltip: `//*[@data-testid='listing-seat']/ancestor::div[1]/following-sibling::*[1] | //*[@role='tooltip'][contains(normalize-space(.),'$')]`,
	selectedEventCard: '',
	selectedIndicator: '',
	selectedTab(tabName: string) {
		const tab = xpathLiteral(tabName);
		return `//*[@role='tab' and contains(normalize-space(), ${tab}) and (@aria-selected='true' or contains(@class,'selected'))]`;
	},
	tab(tabName: string) {
		const tab = xpathLiteral(tabName);
		return `//*[@role='tab' and contains(normalize-space(), ${tab})] | //button[contains(normalize-space(), ${tab})]`;
	},
	tabContent(content: string) {
		const text = xpathLiteral(content);
		return `//*[contains(normalize-space(), ${text})]`;
	},
	ticketDrawer: `//*[@data-testid='list-carousel']`,
	ticketQuantityHeading: `//h2[text()='Ticket Quantity']`,
	topDealsHeading: `//h2[contains(., 'Top Deals')]`,
	venueName: `//*[@data-testid='venue-name'] | //a[contains(@href,'/venues/')]`,
	zoomOutButton: `//button[@aria-label='-'] | //button[contains(@aria-label, 'zoom out')]`,
} as const;
