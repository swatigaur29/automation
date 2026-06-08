// cspell:words XCUI XCUIElement inputmode xcov
/**
 * All payment-related selectors (checkout, Payment Methods screen, add card modal, etc.)
 * live in this file. Account page uses these for Payment Methods actions via account.factories.
 */
function xpathLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	if (!value.includes('"')) return `"${value}"`;
	return `concat('${value.split("'").join(`', "'", '`)}')`;
}

const WEB_ADD_CARD_MODAL_CONTAINER =
	`//button[@type='submit' and normalize-space()='Save']` +
	`/ancestor::*[.//h1[contains(normalize-space(),'Add New Card')]][1]`;

function nativeTextSelector(text: string): string {
	const lit = xpathLiteral(text);
	return `contains(@text,${lit}) or contains(@content-desc,${lit}) or contains(@value,${lit}) or contains(@label,${lit}) or contains(@name,${lit})`;
}

const ANDROID_PAYMENT_METHOD_SURFACE =
	'//*[contains(@text,"Payment Method") or contains(@content-desc,"Payment Method")]';
const IOS_PAYMENT_METHOD_SURFACE =
	'//*[contains(@label,"Payment Method") or contains(@name,"Payment Method") or contains(@value,"Payment Method")]';

export const CHECKOUT_SELECTORS_NATIVE_ANDROID = {
	addCreditOrDebitCardOption: '~Add Credit or Debit Card',
	addNewCardSection: '//android.widget.TextView[@text="Add New Card"]',
	affirm: {
		cancelButton: '',
		checkoutButton: '',
		choosePlanButton: '',
		continueButton: '',
		errorMessage: '',
		firstNameInput: '',
		lastNameInput: '',
		loginFormHeading: '',
		mobileInput: '',
		modal: '',
		monthlyAmount: '',
		otpInput: '',
		paymentOption: '',
		paymentPlanOption: '',
		reviewApproveHeading: '',
		selectedPaymentOption: '',
		submitButton: '',
	},
	affirmOption: '~Affirm',
	alertMessage: '',
	cardVerificationValueModal: {
		cancelButton:
			'//android.widget.TextView[@text="Cancel"] | //android.widget.Button[@text="Cancel"]',
		confirmButton:
			'//android.widget.TextView[@text="Confirm"] | //android.widget.TextView[@text="Continue"] | //android.widget.Button[@text="Confirm"] | //android.widget.Button[@text="Continue"]',
		heading:
			'//android.widget.TextView[contains(@text,"Confirm") and contains(@text,"CVV")] | //android.widget.TextView[contains(@text,"card verification")]',
	},
	checkoutHeaderText: '//android.widget.TextView[@text="Checkout"]',
	checkoutPageHeader: '//android.widget.TextView[@text="Checkout"]',
	checkoutPageReady: '',
	closePaymentSectionButton:
		// biome-ignore lint/security/noSecrets: XPath for automation
		'(//android.widget.ImageView[@resource-id="BaseIcon"])[4]',
	confirmationPromoTag:
		'//android.widget.TextView[contains(@text,"Promo") or contains(@text,"Discount")]',
	contactInfo: {
		continueButton: '//android.widget.TextView[@text="Continue"]',
		email: '//android.widget.EditText[contains(@text,"Email")]',
		firstName: '//android.widget.EditText[contains(@text,"First Name")]',
		lastName: '//android.widget.EditText[contains(@text,"Last Name")]',
	},
	contactInfoFirstName:
		'//android.widget.EditText[contains(@text,"First Name")]',
	contactInfoHeading:
		'//android.widget.TextView[contains(@text,"Contact Information") or contains(@text,"contact information")]',
	contactInfoLastName: '//android.widget.EditText[contains(@text,"Last Name")]',
	contactInfoPhoneNumber: '//android.widget.EditText[contains(@text,"Phone")]',
	continueButton: '//android.widget.TextView[@text="Continue"]',
	creditCard: {
		addCardHeaderText: '//android.widget.TextView[@text="Add New Card"]',
		addNewCreditCardButton: '',
		addressSuggestionItem:
			'//android.widget.EditText[@hint="Address"]/following-sibling::android.widget.ScrollView//android.view.ViewGroup[@clickable="true"]//android.widget.TextView[contains(@text,", ")]',
		addressSuggestionsList:
			'//android.widget.EditText[@hint="Address"]/following-sibling::android.widget.ScrollView',
		cardBrandIcon(_brandName: string) {
			// Note: Native app uses a single generic card icon; brand-specific detection not available
			// biome-ignore lint/security/noSecrets: XPath for automation
			return '(//android.widget.ImageView[@resource-id="BaseIcon"])[3]';
		},
		// biome-ignore lint/security/noSecrets: accessibility id for automation
		closeAddCardModalButton: '~HalfSheetHeaderClosesButton',
		creditCardBillingAddressFirstName:
			'//android.widget.EditText[@hint="First Name"]',
		creditCardBillingAddressLastName:
			'//android.widget.EditText[@hint="Last Name"]',
		creditCardBillingAddressLine2:
			'//android.widget.EditText[@hint="Address Line 2"]',
		creditCardBillingCity: '//android.widget.EditText[@hint="City"]',
		creditCardBillingCountry: '//android.widget.EditText[@hint="Country"]',
		creditCardBillingPostalCode: '//android.widget.EditText[@hint="Zip Code"]',
		creditCardBillingState: '//android.widget.EditText[@hint="State"]',
		creditCardBillingStreetAddress:
			'//android.widget.EditText[@hint="Address"]',
		creditCardCvvTextBox: '//android.widget.EditText[@hint="CVV"]',
		creditCardExpirationTextBox: '//android.widget.EditText[@hint="MM/YY"]',
		creditCardNumberTextBox: '//android.widget.EditText[@hint="Card Number"]',
		cvvModalCancelButton: '',
		dialogOkButton:
			'//android.widget.Button[@resource-id="android:id/button1"]',
		iframeCreditCardCvv: '',
		iframeCreditCardExpiration: '',
		iframeCreditCardNumber: '',
		inlineErrorMessage:
			'//android.widget.TextView[@resource-id="android:id/message" or contains(@text,"Invalid") or contains(@text,"unable to add your credit card") or contains(@text,"update your card details")]',
		noSavedCardsAddCardButton:
			'//android.widget.TextView[@text="Add New Card"]',
		paymentProviderBadge: '',
		saveCreditCardDetailsButton:
			// biome-ignore lint/security/noSecrets: XPath for automation
			'//android.view.ViewGroup[@resource-id="GTButtonV2Container"]',
		savedCardAddCardButton: '//android.widget.TextView[@text="Add New Card"]',
	},
	discountLineItem:
		'//*[.//android.widget.TextView[contains(@text,"Promo") or contains(@text,"Discount") or contains(@text,"Code")]]//android.widget.TextView[starts-with(@text,"-$") or starts-with(@text,"−$")]',
	dismissPromoOverlayButton: '',
	editPaymentMethod: {
		cardRow: '//*[contains(@text,"····") or contains(@content-desc,"····")]',
		cardRowByLast4(last4: string) {
			const lit = xpathLiteral(last4);
			return `(${ANDROID_PAYMENT_METHOD_SURFACE}/following::*[(contains(@text,"····") or contains(@content-desc,"····")) and (contains(@text,${lit}) or contains(@content-desc,${lit}))])[1]`;
		},
		// biome-ignore lint/security/noSecrets: accessibility id for automation
		closeButton: '~HalfSheetHeaderClosesButton',
		deleteButtonByLast4(last4: string) {
			const lit = xpathLiteral(last4);
			const row = `(${ANDROID_PAYMENT_METHOD_SURFACE}/following::*[(contains(@text,"····") or contains(@content-desc,"····")) and (contains(@text,${lit}) or contains(@content-desc,${lit}))])[1]`;
			return `(${row}/following::*[@text="Delete" or @content-desc="Delete"])[1] | (${row}/ancestor::*[@clickable="true"][1]//*[@text="Delete" or @content-desc="Delete"])[1]`;
		},
		// biome-ignore lint/security/noSecrets: XPath for automation
		firstDeleteButton: '//*[@text="Delete" or @content-desc="Delete"][1]',
		modalContainer:
			'//*[contains(@text,"Payment Method") or contains(@content-desc,"Payment Method")]',
		modalHeaderText:
			'//*[contains(@text,"Payment Method") or contains(@content-desc,"Payment Method")]',
	},
	errorModal(modalName: string, message: string) {
		return `//*[${nativeTextSelector(modalName)} or ${nativeTextSelector(message.trim())}]`;
	},
	eventName: '~EventName',
	eventPrice: '~Total',
	goBackButton: '',
	googlePay: {
		buyWithGPayButton: '',
		paymentOption: '',
		placeOrderButton: '',
	},
	googlePayOption: '~Google Pay',
	gtGuaranteeBanner: '~CheckoutGTGuaranteeContainer',
	headerBackButton: '//*[contains(@resource-id,"header-back")]',
	insurance: {
		affirmDirectPaymentOption:
			'//*[contains(@text,"Affirm") or contains(@content-desc,"Affirm")]',
		checkoutTotal:
			'//*[contains(@text,"Total") or contains(@content-desc,"Total")]',
		coverageDetails:
			'//*[contains(@text,"reimbursed") or contains(@text,"illness") or contains(@text,"injury") or contains(@content-desc,"reimbursed") or contains(@content-desc,"illness") or contains(@content-desc,"injury")]',
		creditsPaymentOption:
			'//android.widget.TextView[@text="Credits" or contains(@text,"Credits")]',
		googlePayPaymentOption:
			'//*[contains(@text,"Google Pay") or contains(@content-desc,"Google Pay")]',
		learnMoreLink:
			'//*[contains(@text,"Learn More") or contains(@text,"Learn more") or contains(@content-desc,"Learn More") or contains(@content-desc,"Learn more")]',
		modal:
			// biome-ignore lint/security/noSecrets: Native XPath selector.
			'//*[contains(@text,"Make My Purchase Reimbursable") or contains(@content-desc,"Make My Purchase Reimbursable")]',
		// biome-ignore lint/security/noSecrets: Native accessibility selector.
		modalCloseButton: '~HalfSheetHeaderClosesButton',
		modalFirstNameInput: '//android.widget.EditText[@hint="First Name"]',
		modalLastNameInput: '//android.widget.EditText[@hint="Last Name"]',
		modalPostalCodeError:
			'//*[contains(@text,"Postal") or contains(@text,"required") or contains(@content-desc,"Postal") or contains(@content-desc,"required")]',
		modalPostalCodeInput: '//android.widget.EditText[@hint="Postal Code"]',
		modalSubmitButton:
			'//*[contains(@text,"Submit") or contains(@text,"Continue") or contains(@content-desc,"Submit") or contains(@content-desc,"Continue")]',
		noOption:
			'//*[contains(@text,"No") and contains(@text,"insurance") or contains(@content-desc,"No") and contains(@content-desc,"insurance")]',
		noOptionLabel:
			'//*[contains(@text,"No") and contains(@text,"insurance") or contains(@content-desc,"No") and contains(@content-desc,"insurance")]',
		orderConfirmInsuranceAmount: '',
		orderConfirmInsuranceSection: '',
		orderConfirmPendingMessage: '',
		orderConfirmProtectedLabel: '',
		orderConfirmProtectedMessage: '',
		orderConfirmTotalAmount: '',
		perTicketAmount:
			'//*[contains(@text,"per ticket") or contains(@content-desc,"per ticket") or contains(@text,"/ticket") or contains(@content-desc,"/ticket")]',
		promoApplyButton: '',
		promoCodeInput: '',
		promoCodeLink: '',
		promoDiscountLineItem: '',
		promoModal: '',
		recommendedTag:
			'//*[contains(@text,"Recommended") or contains(@content-desc,"Recommended")]',
		section:
			// biome-ignore lint/security/noSecrets: Native XPath selector.
			'//*[contains(@text,"Add Ticket Protection") or contains(@text,"Make My Purchase Reimbursable") or contains(@content-desc,"Add Ticket Protection") or contains(@content-desc,"Make My Purchase Reimbursable")]',
		sectionDescription:
			'//*[contains(@text,"reimbursed") or contains(@content-desc,"reimbursed")]',
		sectionHeading:
			// biome-ignore lint/security/noSecrets: Native XPath selector.
			'//*[contains(@text,"Add Ticket Protection") or contains(@text,"Make My Purchase Reimbursable") or contains(@content-desc,"Add Ticket Protection") or contains(@content-desc,"Make My Purchase Reimbursable")]',
		termsLink:
			'//*[contains(@text,"View Details") or contains(@content-desc,"View Details")]',
		totalAmount:
			'//*[contains(@text,"XCover") or contains(@text,"Ticket Protection") or contains(@content-desc,"XCover") or contains(@content-desc,"Ticket Protection")]',
		totalLineItem:
			'//*[contains(@text,"XCover") or contains(@text,"Ticket Protection") or contains(@content-desc,"XCover") or contains(@content-desc,"Ticket Protection")]',
		venmoPaymentOption:
			'//android.widget.TextView[@text="Venmo" or contains(@text,"Venmo")]',
		yesOption:
			'//*[contains(@text,"Add") and (contains(@text,"Protection") or contains(@text,"protection")) or contains(@content-desc,"Add") and (contains(@content-desc,"Protection") or contains(@content-desc,"protection"))]',
		yesOptionLabel:
			'//*[contains(@text,"Add") and (contains(@text,"Protection") or contains(@text,"protection")) or contains(@content-desc,"Add") and (contains(@content-desc,"Protection") or contains(@content-desc,"protection"))]',
	},
	mlb: {
		accountEmailInput: '//android.widget.EditText[contains(@text,"Email")]',
		accountInfoScreen:
			'//android.widget.TextView[@text="MLB Account Information"]',
		confirmationEmail:
			'//android.widget.TextView[contains(@text,"@") and contains(@text,".")]',
		continueButton: '//android.widget.TextView[@text="Continue"]',
		disclosureSection:
			'//*[contains(@text,"MLB") and (contains(@text,"Privacy Policy") or contains(@text,"fulfillment purposes") or contains(@text,"receive the data"))]',
		firstNameInput: '//android.widget.EditText[contains(@text,"First Name")]',
		lastNameInput: '//android.widget.EditText[contains(@text,"Last Name")]',
		noteText:
			'//android.widget.TextView[contains(@text,"MLB Ballpark account")]',
		optInCheckbox:
			// biome-ignore lint/security/noSecrets: XPath for automation, not a secret
			'//*[@checkable="true" and (contains(@content-desc,"MLB") or contains(@text,"MLB"))] | //android.widget.CheckBox[contains(@content-desc,"MLB") or contains(@text,"MLB")] | //android.widget.Switch[contains(@content-desc,"MLB") or contains(@text,"MLB")] | (//*[contains(@text,"MLB") and (contains(@text,"Privacy Policy") or contains(@text,"receive the data"))]/ancestor::android.view.ViewGroup[.//*[@checkable="true"] or .//android.widget.CheckBox or .//android.widget.Switch][1]//*[@checkable="true"])[1] | (//*[contains(@text,"MLB") and (contains(@text,"Privacy Policy") or contains(@text,"receive the data"))]/ancestor::android.view.ViewGroup[.//android.widget.CheckBox or .//android.widget.Switch][1]//android.widget.CheckBox)[1] | (//*[contains(@text,"MLB") and (contains(@text,"Privacy Policy") or contains(@text,"receive the data"))]/ancestor::android.view.ViewGroup[.//android.widget.Switch][1]//android.widget.Switch)[1]',
		subCopyText:
			'//android.widget.TextView[contains(@text,"deliver your tickets from MLB")]',
		teamWebpageLink:
			'//android.widget.TextView[contains(@text,"mlb.com") or contains(@text,"MLB.com")]',
		verifiedBadge:
			'//android.widget.TextView[contains(@text,"Verified MLB Tickets")]',
		webpageLink:
			'//android.widget.TextView[contains(@text,"MLB Privacy Policy") or contains(@text,"Privacy Policy")]',
	},
	networkErrorText: '',
	orderConfirmation: {
		card(label: string) {
			const lit = xpathLiteral(label);
			return `//android.view.ViewGroup[@clickable="true"][.//*[contains(@text,${lit}) or contains(@content-desc,${lit})]]`;
		},
		page: '//android.widget.TextView[contains(@text,"Order") and (contains(@text,"Confirmation") or contains(@text,"Confirmed") or contains(@text,"Complete"))]',
		visibleText(text: string) {
			const lit = xpathLiteral(text);
			return `//*[contains(@text,${lit}) or contains(@content-desc,${lit})]`;
		},
	},
	orderConfirmationHeading:
		'//android.widget.TextView[contains(@text,"Order Number") or contains(@text,"confirmed") or contains(@text,"Confirmation")]',
	paymentMethodList: '~PaymentMethodsList',
	paymentMethodModal: '//android.widget.TextView[@text="Payment Method"]',
	paymentMethodSelectionArea: '',
	paymentMethods: {
		affirmPaymentOption:
			'//android.widget.TextView[@text="Affirm" or contains(@text,"Affirm")]',
		applePayPaymentOption:
			'//android.widget.TextView[@text="Apple Pay" or contains(@text,"Apple Pay")]',
		cardPaymentOption: '//android.widget.TextView[contains(@text, "····")]',
		// Matches saved cards which display masked numbers like "Visa ···· 1111" or "···· 1111"
		// The "····" (middle dot) pattern is unique to saved cards (not present in "Add New Card" button)
		displayOfSavedCreditCardAsPaymentOption:
			'//android.widget.TextView[contains(@text, "····")]',
		editPaymentMethodButton: `(${ANDROID_PAYMENT_METHOD_SURFACE}/preceding::*[@text="Edit" or @content-desc="Edit"])[last()] | (${ANDROID_PAYMENT_METHOD_SURFACE}/following::*[@text="Edit" or @content-desc="Edit"])[1]`,
		expiredCreditCardDisabledInput:
			// biome-ignore lint/security/noSecrets: XPath visible text selector, not a secret
			'//*[.//android.widget.TextView[contains(@text,"Expired")] and (.//*[@enabled="false"] or .//*[@clickable="false"])]',
		expiredCreditCardPaymentOption:
			'//*[.//android.widget.TextView[contains(@text,"Expired")] and .//android.widget.TextView[contains(@text,"····")]]',
		googlePayPaymentOption:
			'//android.widget.TextView[@text="Google Pay" or contains(@text,"Google Pay")]',
		nonSelectedCreditCardPaymentOption:
			'//*[.//android.widget.TextView[contains(@text,"····")] and not(.//*[@checked="true" or @selected="true" or contains(@content-desc,"selected")])]',
		// biome-ignore lint/security/noSecrets: accessibility id for automation
		PaymentsSection: '~CheckoutOrderSummary-Payment-summaryRowTitle',
		// biome-ignore lint/security/noSecrets: XPath for automation
		paymentMethodSection: '//*[contains(@resource-id,"paymentRowValue")]',
		paymentSectionByText: '//android.widget.TextView[@text="Payment"]',
		paymentSectionRow: '//*[.//android.widget.TextView[@text="Payment"]]',
		paypalPaymentOption:
			'//*[contains(translate(normalize-space(@text),"PAYPAL","paypal"),"paypal") or contains(translate(normalize-space(@content-desc),"PAYPAL","paypal"),"paypal")]',
		savedCardPaymentMethodByLast4(last4: string) {
			const digits = xpathLiteral(last4);
			return `//*[.//android.widget.TextView[contains(@text, ${digits})] and .//android.widget.TextView[contains(@text, "····")]]`;
		},
		selectedAffirmPaymentOption:
			'//*[.//android.widget.TextView[@text="Affirm" or contains(@text,"Affirm")] and (.//*[@checked="true" or @selected="true" or contains(@content-desc,"selected")])]',
		selectedApplePayPaymentOption:
			'//*[.//android.widget.TextView[@text="Apple Pay" or contains(@text,"Apple Pay")] and (.//*[@checked="true" or @selected="true" or contains(@content-desc,"selected")])]',
		selectedCreditCardPaymentOption:
			'//*[.//android.widget.TextView[contains(@text,"····")] and (.//*[@checked="true" or @selected="true" or contains(@content-desc,"selected")])]',
		selectedGooglePayPaymentOption:
			'//*[.//android.widget.TextView[@text="Google Pay" or contains(@text,"Google Pay")] and (.//*[@checked="true" or @selected="true" or contains(@content-desc,"selected")])]',
		selectedPaymentMethodRadio:
			'//*[@checked="true" or @selected="true" or contains(@content-desc,"selected")]',
		selectedPaymentMethodRadioByLast4(last4: string) {
			const digits = xpathLiteral(last4);
			return `//*[.//android.widget.TextView[contains(@text, ${digits})] and .//android.widget.TextView[contains(@text, "····")] and (.//*[@checked="true" or @selected="true" or contains(@content-desc,"selected")])]`;
		},
		selectedPaypalPaymentOption:
			'//*[.//android.widget.TextView[@text="PayPal" or contains(@text,"PayPal")] and (.//*[@checked="true" or @selected="true" or contains(@content-desc,"selected")])]',
		selectedVenmoPaymentOption:
			'//*[(@clickable="true" or @checkable="true") and (.//android.widget.TextView[@text="Venmo"] or @content-desc="Venmo") and (@checked="true" or @selected="true" or contains(@content-desc,"selected") or .//*[@checked="true" or @selected="true" or contains(@content-desc,"selected")])]',
		venmoPaymentOption:
			// biome-ignore lint/security/noSecrets: XPath selector text, not a secret.
			'//*[@clickable="true" and (.//android.widget.TextView[@text="Venmo"] or @content-desc="Venmo")] | //*[@checkable="true" and (.//android.widget.TextView[@text="Venmo"] or @content-desc="Venmo")]',
	},
	paymentMethodsScreenTitle: '//android.view.View[@text="Payment Methods"]',
	paymentMethodsSection: '~Payment Methods',
	paypal: {
		authorizeButton: '',
		cancelButton: '',
		clickToContinueButton: '',
		emailInput: '',
		errorMessage: '',
		fallbackOverlay: '',
		fallbackOverlayIframe: '',
		fallbackOverlayMessageText: '',
		loginButton: '',
		modal: '',
		modalIframe: '',
		nextButton: '',
		overlayClickToContinueLink: '',
		passwordInput: '',
		paymentOption: '',
		payPalButtonInIframe: '',
		payPalCtaButton: '//android.widget.TextView[@text="Pay with PayPal"]',
		payWithPayPalButton: '//android.widget.TextView[@text="Pay with PayPal"]',
		popupCancelButton: '',
		popupEmailInput: '',
		popupErrorMessage: '',
		popupLoginButton: '',
		popupLoginFormHeading: '',
		popupNextButton: '',
		popupPasswordInput: '',
	},
	paypalOption: '~Paypal',
	postalCodeTextBoxInnerValue(_postalCode: string) {
		return '';
	},
	privacyPolicyLink: '',
	promoCode: {
		addPromoLink:
			'//android.widget.TextView[@text="Redeem Code" or @text="Add Promo Code" or @text="Promo Code"]',
		appliedTag:
			'//android.widget.TextView[(contains(@text,"Applied") and (contains(@text,"Promo") or contains(@text,"Discount") or contains(@text,"Code"))) or @text="Applied"]',
		closeButton:
			'//*[.//android.widget.TextView[contains(@text,"Promo") or contains(@text,"Discount") or contains(@text,"Code")]]//android.widget.TextView[@text="Remove"] | //*[.//android.widget.TextView[contains(@text,"Promo") or contains(@text,"Discount") or contains(@text,"Code")]]//android.widget.Button[@text="Remove"]',
		errorMessage:
			'//android.widget.TextView[contains(@text,"invalid") or contains(@text,"Invalid") or contains(@text,"expired") or contains(@text,"wrong") or contains(@text,"try again")]',
		inputField:
			'//android.widget.EditText[contains(@text,"Promo") or contains(@text,"Code") or contains(@content-desc,"Promo") or contains(@content-desc,"Code")]',
		modal:
			'//*[.//android.widget.TextView[contains(@text,"Promo") or contains(@text,"Redeem")]]',
		submitButton:
			'//android.widget.TextView[@text="Apply"] | //android.widget.Button[@text="Apply"]',
	},
	purchaseButton:
		'//android.widget.TextView[contains(@text,"Buy now with 1 tap") or contains(@text,"Place Order") or contains(@text,"Pay with Venmo") or contains(@text,"Checkout with Affirm")]',
	purchaseRejectionDismissButton:
		'//android.widget.TextView[@text="OK" or @text="Okay" or @text="Got it"] | //android.widget.Button[@text="OK" or @text="Okay"]',
	purchaseRejectionMessage:
		// biome-ignore lint/security/noSecrets: XPath visible failure copy, not a secret
		'//android.widget.TextView[contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"unable") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"could not complete") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"problem with your account") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"contact support")]',
	QuantitySection: '~seat',
	showDetails: '~ShowDetails',
	siteMapsLink: '',
	TicketDetailsSection: '~TicketDetailsSection',
	termsOfServiceLink: '',
	ticketDescription: '',
	ticketPrice: '',
	ticketQuantity: '',
	ticketTypes: {
		button(buttonName: string) {
			const lit = xpathLiteral(buttonName);
			return `//*[contains(@text,${lit}) or contains(@content-desc,${lit})]`;
		},
		cartSummary: '~TicketDetailsSection',
		pageLoaderMessage(_message: string) {
			return '';
		},
		section(sectionName: string) {
			const lit = xpathLiteral(sectionName);
			return `//*[contains(@text,${lit}) or contains(@content-desc,${lit})]`;
		},
		tag(tagName: string) {
			const lit = xpathLiteral(tagName);
			return `//*[contains(@text,${lit}) or contains(@content-desc,${lit})]`;
		},
		visibleText(text: string) {
			const lit = xpathLiteral(text);
			return `//*[contains(@text,${lit}) or contains(@content-desc,${lit})]`;
		},
	},
	userEmailAddress: '',
} as const;

export const CHECKOUT_SELECTORS_NATIVE_IOS = {
	addCreditOrDebitCardOption: '~Add Credit or Debit Card',
	addNewCardSection: '~Add New Card',
	affirm: {
		cancelButton: '',
		checkoutButton: '',
		choosePlanButton: '',
		continueButton: '',
		errorMessage: '',
		firstNameInput: '',
		lastNameInput: '',
		loginFormHeading: '',
		mobileInput: '',
		modal: '',
		monthlyAmount: '',
		otpInput: '',
		paymentOption: '',
		paymentPlanOption: '',
		reviewApproveHeading: '',
		selectedPaymentOption: '',
		submitButton: '',
	},
	affirmOption: '~Affirm',
	alertMessage: '',
	cardVerificationValueModal: {
		cancelButton: '//XCUIElementTypeButton[@name="Cancel" or @label="Cancel"]',
		confirmButton:
			// biome-ignore lint/security/noSecrets: XPath visible button text, not a secret
			'//XCUIElementTypeButton[@name="Confirm" or @label="Confirm" or @name="Continue" or @label="Continue"]',
		heading:
			// biome-ignore lint/security/noSecrets: XPath visible modal text, not a secret
			'//XCUIElementTypeStaticText[contains(@name,"Confirm") and contains(@name,"CVV")] | //XCUIElementTypeStaticText[contains(@label,"Confirm") and contains(@label,"CVV")] | //XCUIElementTypeStaticText[contains(@name,"card verification") or contains(@label,"card verification")]',
	},
	checkoutHeaderText: '~Checkout',
	checkoutPageHeader: '~Checkout',
	checkoutPageReady: '',
	closePaymentSectionButton: '~BaseIcon',
	confirmationPromoTag:
		// biome-ignore lint/security/noSecrets: XPath visible promo text, not a secret
		'//XCUIElementTypeStaticText[contains(@value,"Promo") or contains(@value,"Discount") or contains(@label,"Promo") or contains(@label,"Discount")]',
	contactInfo: {
		continueButton: '~Continue',
		email: '~Email',
		firstName: '~First Name',
		lastName: '~Last Name',
	},
	contactInfoFirstName: '~First Name',
	contactInfoHeading: '~Contact Information',
	contactInfoLastName: '~Last Name',
	contactInfoPhoneNumber: '~Phone',
	continueButton: '~Continue',
	creditCard: {
		addCardHeaderText: '~Add New Card',
		addNewCreditCardButton: '',
		addressSuggestionItem: '~Address',
		addressSuggestionsList: '~Address',
		cardBrandIcon(_brandName: string) {
			return '~BaseIcon';
		},
		// biome-ignore lint/security/noSecrets: accessibility id for automation
		closeAddCardModalButton: '~HalfSheetHeaderClosesButton',
		creditCardBillingAddressFirstName: '~First Name',
		creditCardBillingAddressLastName: '~Last Name',
		creditCardBillingAddressLine2: '~Address Line 2',
		creditCardBillingCity: '~City',
		creditCardBillingCountry: '~Country',
		creditCardBillingPostalCode: '~Zip Code',
		creditCardBillingState: '~State',
		creditCardBillingStreetAddress: '~Address',
		creditCardCvvTextBox: '~CVV',
		creditCardExpirationTextBox: '~MM/YY',
		creditCardNumberTextBox: '~Card Number',
		dialogOkButton: '~OK',
		iframeCreditCardCvv: '',
		iframeCreditCardExpiration: '',
		iframeCreditCardNumber: '',
		inlineErrorMessage: '~Invalid',
		noSavedCardsAddCardButton: '~Add New Card',
		paymentProviderBadge: '',
		saveCreditCardDetailsButton: '~GTButtonV2Container',
		savedCardAddCardButton: '~Add New Card',
	},
	discountLineItem:
		// biome-ignore lint/security/noSecrets: XPath visible discount text, not a secret
		'//*[.//XCUIElementTypeStaticText[contains(@value,"Promo") or contains(@label,"Promo") or contains(@value,"Discount") or contains(@label,"Discount") or contains(@value,"Code") or contains(@label,"Code")]]//XCUIElementTypeStaticText[starts-with(@value,"-$") or starts-with(@value,"−$") or starts-with(@label,"-$") or starts-with(@label,"−$")]',
	dismissPromoOverlayButton: '',
	editPaymentMethod: {
		cardRow:
			'//*[contains(@value,"····") or contains(@label,"····") or contains(@name,"····")]',
		cardRowByLast4(last4: string) {
			const lit = xpathLiteral(last4);
			return `(${IOS_PAYMENT_METHOD_SURFACE}/following::*[(contains(@value,"····") or contains(@label,"····") or contains(@name,"····")) and (contains(@value,${lit}) or contains(@label,${lit}) or contains(@name,${lit}))])[1]`;
		},
		// biome-ignore lint/security/noSecrets: accessibility id for automation
		closeButton: '~HalfSheetHeaderClosesButton',
		deleteButtonByLast4(last4: string) {
			const lit = xpathLiteral(last4);
			const row = `(${IOS_PAYMENT_METHOD_SURFACE}/following::*[(contains(@value,"····") or contains(@label,"····") or contains(@name,"····")) and (contains(@value,${lit}) or contains(@label,${lit}) or contains(@name,${lit}))])[1]`;
			return `(${row}/following::*[@label="Delete" or @name="Delete" or @value="Delete"])[1] | (${row}/ancestor::*[@enabled="true"][1]//*[@label="Delete" or @name="Delete" or @value="Delete"])[1]`;
		},
		firstDeleteButton:
			// biome-ignore lint/security/noSecrets: XPath for automation
			'//*[@label="Delete" or @name="Delete" or @value="Delete"][1]',
		modalContainer:
			'//*[contains(@label,"Payment Method") or contains(@name,"Payment Method") or contains(@value,"Payment Method")]',
		modalHeaderText:
			'//*[contains(@label,"Payment Method") or contains(@name,"Payment Method") or contains(@value,"Payment Method")]',
	},
	errorModal(modalName: string, message: string) {
		return `//*[${nativeTextSelector(modalName)} or ${nativeTextSelector(message.trim())}]`;
	},
	eventName: '~EventName',
	eventPrice: '~Total',
	goBackButton: '',
	googlePay: {
		buyWithGPayButton: '',
		paymentOption: '',
		placeOrderButton: '',
	},
	googlePayOption: '~Google Pay',
	gtGuaranteeBanner: '~CheckoutGTGuaranteeContainer',
	headerBackButton: '~header-back',
	insurance: {
		affirmDirectPaymentOption:
			'//*[contains(@name,"Affirm") or contains(@label,"Affirm")]',
		checkoutTotal: '//*[contains(@name,"Total") or contains(@label,"Total")]',
		coverageDetails:
			'//*[contains(@name,"reimbursed") or contains(@name,"illness") or contains(@name,"injury") or contains(@label,"reimbursed") or contains(@label,"illness") or contains(@label,"injury")]',
		creditsPaymentOption:
			'//XCUIElementTypeStaticText[@name="Credits" or @label="Credits" or contains(@name,"Credits") or contains(@label,"Credits")]',
		googlePayPaymentOption:
			'//*[contains(@name,"Google Pay") or contains(@label,"Google Pay")]',
		learnMoreLink:
			'//*[contains(@name,"Learn More") or contains(@name,"Learn more") or contains(@label,"Learn More") or contains(@label,"Learn more")]',
		modal:
			// biome-ignore lint/security/noSecrets: Native XPath selector.
			'//*[contains(@name,"Make My Purchase Reimbursable") or contains(@label,"Make My Purchase Reimbursable")]',
		// biome-ignore lint/security/noSecrets: Native accessibility selector.
		modalCloseButton: '~HalfSheetHeaderClosesButton',
		modalFirstNameInput: '~First Name',
		modalLastNameInput: '~Last Name',
		modalPostalCodeError:
			'//*[contains(@name,"Postal") or contains(@name,"required") or contains(@label,"Postal") or contains(@label,"required")]',
		modalPostalCodeInput: '~Postal Code',
		modalSubmitButton:
			'//*[contains(@name,"Submit") or contains(@name,"Continue") or contains(@label,"Submit") or contains(@label,"Continue")]',
		noOption:
			'//*[contains(@name,"No") and contains(@name,"insurance") or contains(@label,"No") and contains(@label,"insurance")]',
		noOptionLabel:
			'//*[contains(@name,"No") and contains(@name,"insurance") or contains(@label,"No") and contains(@label,"insurance")]',
		orderConfirmInsuranceAmount: '',
		orderConfirmInsuranceSection: '',
		orderConfirmPendingMessage: '',
		orderConfirmProtectedLabel: '',
		orderConfirmProtectedMessage: '',
		orderConfirmTotalAmount: '',
		perTicketAmount:
			'//*[contains(@name,"per ticket") or contains(@label,"per ticket") or contains(@name,"/ticket") or contains(@label,"/ticket")]',
		promoApplyButton: '',
		promoCodeInput: '',
		promoCodeLink: '',
		promoDiscountLineItem: '',
		promoModal: '',
		recommendedTag:
			'//*[contains(@name,"Recommended") or contains(@label,"Recommended")]',
		section:
			// biome-ignore lint/security/noSecrets: Native XPath selector.
			'//*[contains(@name,"Add Ticket Protection") or contains(@name,"Make My Purchase Reimbursable") or contains(@label,"Add Ticket Protection") or contains(@label,"Make My Purchase Reimbursable")]',
		sectionDescription:
			'//*[contains(@name,"reimbursed") or contains(@label,"reimbursed")]',
		sectionHeading:
			// biome-ignore lint/security/noSecrets: Native XPath selector.
			'//*[contains(@name,"Add Ticket Protection") or contains(@name,"Make My Purchase Reimbursable") or contains(@label,"Add Ticket Protection") or contains(@label,"Make My Purchase Reimbursable")]',
		termsLink:
			'//*[contains(@name,"View Details") or contains(@label,"View Details")]',
		totalAmount:
			'//*[contains(@name,"XCover") or contains(@name,"Ticket Protection") or contains(@label,"XCover") or contains(@label,"Ticket Protection")]',
		totalLineItem:
			'//*[contains(@name,"XCover") or contains(@name,"Ticket Protection") or contains(@label,"XCover") or contains(@label,"Ticket Protection")]',
		venmoPaymentOption:
			'//XCUIElementTypeStaticText[@name="Venmo" or @label="Venmo" or contains(@name,"Venmo") or contains(@label,"Venmo")]',
		yesOption:
			'//*[contains(@name,"Add") and (contains(@name,"Protection") or contains(@name,"protection")) or contains(@label,"Add") and (contains(@label,"Protection") or contains(@label,"protection"))]',
		yesOptionLabel:
			'//*[contains(@name,"Add") and (contains(@name,"Protection") or contains(@name,"protection")) or contains(@label,"Add") and (contains(@label,"Protection") or contains(@label,"protection"))]',
	},
	mlb: {
		accountEmailInput: '~Email',
		accountInfoScreen: '~MLB Account Information',
		confirmationEmail:
			// biome-ignore lint/security/noSecrets: XPath for visible account email text, not a secret
			'//XCUIElementTypeStaticText[contains(@value,"@") and contains(@value,".")]',
		continueButton: '~Continue',
		disclosureSection:
			'//*[contains(@value,"MLB") and (contains(@value,"Privacy Policy") or contains(@value,"fulfillment purposes") or contains(@value,"receive the data"))]',
		firstNameInput: '~First Name',
		lastNameInput: '~Last Name',
		noteText:
			// biome-ignore lint/security/noSecrets: XPath visible copy, not a secret
			'//XCUIElementTypeStaticText[contains(@value,"MLB Ballpark account")]',
		optInCheckbox:
			// biome-ignore lint/security/noSecrets: XPath for automation, not a secret
			'//XCUIElementTypeSwitch[contains(@label,"MLB") or contains(@name,"MLB") or contains(@value,"MLB")] | //XCUIElementTypeButton[(contains(@label,"MLB") or contains(@name,"MLB") or contains(@value,"MLB")) and (@enabled="true" or @enabled="1")] | (//*[contains(@value,"MLB") and (contains(@value,"Privacy Policy") or contains(@value,"receive the data"))]/ancestor::XCUIElementTypeOther[.//XCUIElementTypeSwitch or .//XCUIElementTypeButton][1]//XCUIElementTypeSwitch)[1] | (//*[contains(@value,"MLB") and (contains(@value,"Privacy Policy") or contains(@value,"receive the data"))]/ancestor::XCUIElementTypeOther[.//XCUIElementTypeButton][1]//XCUIElementTypeButton)[1]',
		subCopyText:
			// biome-ignore lint/security/noSecrets: XPath visible copy, not a secret
			'//XCUIElementTypeStaticText[contains(@value,"deliver your tickets from MLB")]',
		teamWebpageLink:
			// biome-ignore lint/security/noSecrets: XPath visible link text, not a secret
			'//XCUIElementTypeStaticText[contains(@value,"mlb.com") or contains(@value,"MLB.com")]',
		verifiedBadge:
			// biome-ignore lint/security/noSecrets: XPath visible badge text, not a secret
			'//XCUIElementTypeStaticText[contains(@value,"Verified MLB Tickets")]',
		webpageLink:
			// biome-ignore lint/security/noSecrets: XPath visible policy link text, not a secret
			'//XCUIElementTypeStaticText[contains(@value,"MLB Privacy Policy") or contains(@value,"Privacy Policy")]',
	},
	networkErrorText: '',
	orderConfirmation: {
		card(label: string) {
			const lit = xpathLiteral(label);
			const cardText = `.//*[contains(@value,${lit}) or contains(@name,${lit}) or contains(@label,${lit})]`;
			return `//XCUIElementTypeCell[${cardText}] | //XCUIElementTypeButton[${cardText}]`;
		},
		// biome-ignore lint/security/noSecrets: XPath visible order confirmation text, not a secret
		page: '//XCUIElementTypeStaticText[contains(@value,"Order") and (contains(@value,"Confirmation") or contains(@value,"Confirmed") or contains(@value,"Complete"))]',
		visibleText(text: string) {
			const lit = xpathLiteral(text);
			return `//*[contains(@value,${lit}) or contains(@name,${lit}) or contains(@label,${lit})]`;
		},
	},
	orderConfirmationHeading:
		// biome-ignore lint/security/noSecrets: XPath visible confirmation text, not a secret
		'//XCUIElementTypeStaticText[contains(@value,"Order Number") or contains(@value,"confirmed") or contains(@value,"Confirmation")]',
	paymentMethodList: '~PaymentMethodsList',
	paymentMethodModal: '~Payment Method',
	paymentMethodSelectionArea: '',
	paymentMethods: {
		affirmPaymentOption:
			'//XCUIElementTypeStaticText[@name="Affirm" or @label="Affirm" or contains(@name,"Affirm") or contains(@label,"Affirm")]',
		applePayPaymentOption:
			'//XCUIElementTypeStaticText[@name="Apple Pay" or @label="Apple Pay" or contains(@name,"Apple Pay") or contains(@label,"Apple Pay")]',
		cardPaymentOption:
			// biome-ignore lint/security/noSecrets: XPath selector with middle dots, not a secret
			'//XCUIElementTypeStaticText[contains(@value, "····") or contains(@label, "····")]',
		// Matches saved cards which display masked numbers like "Visa ···· 1111" or "···· 1111"
		// The "····" (middle dot) pattern is unique to saved cards (not present in "Add New Card" button)
		displayOfSavedCreditCardAsPaymentOption:
			// biome-ignore lint/security/noSecrets: XPath selector with middle dots, not a secret
			'//XCUIElementTypeStaticText[contains(@value, "····") or contains(@label, "····")]',
		editPaymentMethodButton: `(${IOS_PAYMENT_METHOD_SURFACE}/preceding::*[@name="Edit" or @label="Edit" or @value="Edit"])[last()] | (${IOS_PAYMENT_METHOD_SURFACE}/following::*[@name="Edit" or @label="Edit" or @value="Edit"])[1]`,
		expiredCreditCardDisabledInput:
			// biome-ignore lint/security/noSecrets: XPath visible text selector, not a secret
			'//*[.//XCUIElementTypeStaticText[contains(@name,"Expired") or contains(@label,"Expired") or contains(@value,"Expired")] and (.//*[@enabled="false"] or .//*[@selected="false"])]',
		expiredCreditCardPaymentOption:
			// biome-ignore lint/security/noSecrets: XPath selector with middle dots, not a secret
			'//*[.//XCUIElementTypeStaticText[contains(@name,"Expired") or contains(@label,"Expired") or contains(@value,"Expired")] and .//XCUIElementTypeStaticText[contains(@value, "····") or contains(@label, "····")]]',
		googlePayPaymentOption:
			'//XCUIElementTypeStaticText[@name="Google Pay" or @label="Google Pay" or contains(@name,"Google Pay") or contains(@label,"Google Pay")]',
		nonSelectedCreditCardPaymentOption:
			// biome-ignore lint/security/noSecrets: XPath selector with middle dots, not a secret
			'//*[.//XCUIElementTypeStaticText[contains(@value, "····") or contains(@label, "····")] and not(.//*[@selected="true" or @value="1"])]',
		// biome-ignore lint/security/noSecrets: accessibility id for automation
		PaymentsSection: '~CheckoutOrderSummary-Payment-summaryRowTitle',
		paymentMethodSection: '~paymentRowValue',
		paymentSectionByText: '~Payment',
		paymentSectionRow: '~Payment',
		paypalPaymentOption:
			'//*[contains(translate(normalize-space(@name),"PAYPAL","paypal"),"paypal") or contains(translate(normalize-space(@label),"PAYPAL","paypal"),"paypal") or contains(translate(normalize-space(@value),"PAYPAL","paypal"),"paypal")]',
		savedCardPaymentMethodByLast4(last4: string) {
			const digits = xpathLiteral(last4);
			return `//*[.//XCUIElementTypeStaticText[contains(@value, ${digits}) or contains(@label, ${digits}) or contains(@name, ${digits})] and .//XCUIElementTypeStaticText[contains(@value, "····") or contains(@label, "····") or contains(@name, "····")]]`;
		},
		selectedAffirmPaymentOption:
			'//*[.//XCUIElementTypeStaticText[@name="Affirm" or @label="Affirm" or contains(@name,"Affirm") or contains(@label,"Affirm")] and (@selected="true" or @value="1" or .//*[@selected="true" or @value="1"])]',
		selectedApplePayPaymentOption:
			// biome-ignore lint/security/noSecrets: XPath visible Apple Pay label, not a secret
			'//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@name="Apple Pay" or @label="Apple Pay" or @value="Apple Pay"]][@selected="true" or @selected="1" or .//*[@selected="true" or @selected="1" or contains(@name,"Selected") or contains(@label,"Selected")]] | //XCUIElementTypeButton[.//XCUIElementTypeStaticText[@name="Apple Pay" or @label="Apple Pay" or @value="Apple Pay"]][@selected="true" or @selected="1" or .//*[@selected="true" or @selected="1" or contains(@name,"Selected") or contains(@label,"Selected")]] | //XCUIElementTypeOther[.//XCUIElementTypeStaticText[@name="Apple Pay" or @label="Apple Pay" or @value="Apple Pay"]][@selected="true" or @selected="1" or .//*[@selected="true" or @selected="1" or contains(@name,"Selected") or contains(@label,"Selected")]][not(ancestor::XCUIElementTypeCell or ancestor::XCUIElementTypeButton)]',
		selectedCreditCardPaymentOption:
			// biome-ignore lint/security/noSecrets: XPath selector with middle dots, not a secret
			'//*[.//XCUIElementTypeStaticText[contains(@value, "····") or contains(@label, "····")] and (@selected="true" or @value="1" or .//*[@selected="true" or @value="1"])]',
		selectedGooglePayPaymentOption:
			'//*[.//XCUIElementTypeStaticText[@name="Google Pay" or @label="Google Pay" or contains(@name,"Google Pay") or contains(@label,"Google Pay")] and (@selected="true" or @value="1" or .//*[@selected="true" or @value="1"])]',
		selectedPaymentMethodRadio: '//*[@selected="true" or @value="1"]',
		selectedPaymentMethodRadioByLast4(last4: string) {
			const digits = xpathLiteral(last4);
			return `//*[.//XCUIElementTypeStaticText[contains(@value, ${digits}) or contains(@label, ${digits}) or contains(@name, ${digits})] and .//XCUIElementTypeStaticText[contains(@value, "····") or contains(@label, "····") or contains(@name, "····")] and (@selected="true" or @value="1" or .//*[@selected="true" or @value="1"])]`;
		},
		selectedPaypalPaymentOption:
			'//*[.//XCUIElementTypeStaticText[@name="PayPal" or @label="PayPal" or contains(@name,"PayPal") or contains(@label,"PayPal")] and (@selected="true" or @value="1" or .//*[@selected="true" or @value="1"])]',
		selectedVenmoPaymentOption:
			'//*[.//XCUIElementTypeStaticText[@value="Venmo" or @label="Venmo" or @name="Venmo"] and (@selected="true" or @value="1" or .//*[@selected="true" or @value="1"])]',
		venmoPaymentOption:
			'//XCUIElementTypeStaticText[@value="Venmo" or @label="Venmo" or @name="Venmo"] | //*[@name="Venmo"]',
	},
	paymentMethodsScreenTitle: '~Payment Methods',
	paymentMethodsSection: '~Payment Methods',
	paypal: {
		authorizeButton: '',
		cancelButton: '',
		clickToContinueButton: '',
		emailInput: '',
		errorMessage: '',
		fallbackOverlay: '',
		fallbackOverlayIframe: '',
		fallbackOverlayMessageText: '',
		loginButton: '',
		modal: '',
		modalIframe: '',
		nextButton: '',
		overlayClickToContinueLink: '',
		passwordInput: '',
		paymentOption: '',
		payPalButtonInIframe: '',
		payPalCtaButton:
			'//*[contains(translate(normalize-space(@name), "PAYPAL", "paypal"), "paypal") or contains(translate(normalize-space(@label), "PAYPAL", "paypal"), "paypal") or contains(translate(normalize-space(@value), "PAYPAL", "paypal"), "paypal")]',
		paypalButton: '',
		payWithPayPalButton:
			'//*[contains(translate(normalize-space(@name), "PAYPAL", "paypal"), "paypal") or contains(translate(normalize-space(@label), "PAYPAL", "paypal"), "paypal") or contains(translate(normalize-space(@value), "PAYPAL", "paypal"), "paypal")]',
		placeOrderButton: '',
		popupCancelButton: '',
		popupEmailInput: '',
		popupErrorMessage: '',
		popupLoginButton: '',
		popupLoginFormHeading: '',
		popupNextButton: '',
		popupPasswordInput: '',
	},
	paypalOption: '~Paypal',
	postalCodeTextBoxInnerValue(_postalCode: string) {
		return '';
	},
	privacyPolicyLink: '',
	promoCode: {
		addPromoLink:
			'//XCUIElementTypeStaticText[@value="Redeem Code" or @value="Add Promo Code" or @value="Promo Code" or @label="Redeem Code" or @label="Add Promo Code" or @label="Promo Code"]',
		appliedTag:
			// biome-ignore lint/security/noSecrets: XPath visible promo state, not a secret
			'//XCUIElementTypeStaticText[(contains(@value,"Applied") and (contains(@value,"Promo") or contains(@value,"Discount") or contains(@value,"Code"))) or (contains(@label,"Applied") and (contains(@label,"Promo") or contains(@label,"Discount") or contains(@label,"Code"))) or @value="Applied" or @label="Applied"]',
		closeButton:
			// biome-ignore lint/security/noSecrets: XPath visible promo remove control, not a secret
			'//*[.//XCUIElementTypeStaticText[contains(@value,"Promo") or contains(@label,"Promo") or contains(@value,"Discount") or contains(@label,"Discount") or contains(@value,"Code") or contains(@label,"Code")]]//XCUIElementTypeButton[@name="Remove" or @label="Remove"]',
		errorMessage:
			// biome-ignore lint/security/noSecrets: XPath visible validation text, not a secret
			'//XCUIElementTypeStaticText[contains(@value,"invalid") or contains(@value,"Invalid") or contains(@value,"expired") or contains(@value,"wrong") or contains(@value,"try again") or contains(@label,"invalid") or contains(@label,"Invalid") or contains(@label,"expired") or contains(@label,"wrong") or contains(@label,"try again")]',
		inputField:
			// biome-ignore lint/security/noSecrets: XPath visible promo input labels, not a secret
			'//XCUIElementTypeTextField[contains(@name,"Promo") or contains(@name,"Code") or contains(@label,"Promo") or contains(@label,"Code") or contains(@value,"Promo") or contains(@value,"Code")]',
		modal:
			// biome-ignore lint/security/noSecrets: XPath visible promo modal labels, not a secret
			'//*[.//XCUIElementTypeStaticText[contains(@value,"Promo") or contains(@value,"Redeem") or contains(@label,"Promo") or contains(@label,"Redeem")]]',
		submitButton:
			'//XCUIElementTypeButton[@name="Apply" or @label="Apply"] | //XCUIElementTypeStaticText[@value="Apply" or @label="Apply"]',
	},
	purchaseButton:
		// biome-ignore lint/security/noSecrets: XPath visible CTA text, not a secret
		'//XCUIElementTypeStaticText[contains(@value,"Buy with Apple Pay") or contains(@label,"Buy with Apple Pay") or contains(@name,"Buy with Apple Pay") or contains(@value,"Buy now with 1 tap") or contains(@value,"Place Order") or contains(@value,"Pay with Venmo") or contains(@label,"Pay with Venmo") or contains(@name,"Pay with Venmo") or contains(@value,"Checkout with Affirm") or contains(@label,"Checkout with Affirm") or contains(@name,"Checkout with Affirm")]',
	purchaseRejectionDismissButton:
		'//XCUIElementTypeButton[@name="OK" or @name="Okay" or @name="Got it"]',
	purchaseRejectionMessage:
		// biome-ignore lint/security/noSecrets: XPath visible failure copy, not a secret
		'//XCUIElementTypeStaticText[contains(translate(@value,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"unable") or contains(translate(@value,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"could not complete") or contains(translate(@value,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"problem with your account") or contains(translate(@value,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"contact support")]',
	QuantitySection: '~seat',
	showDetails: '~ShowDetails',
	siteMapsLink: '',
	TicketDetailsSection: '~TicketDetailsSection',
	termsOfServiceLink: '',
	ticketDescription: '',
	ticketPrice: '',
	ticketQuantity: '',
	ticketSummary: '',
	ticketTypes: {
		button(buttonName: string) {
			const lit = xpathLiteral(buttonName);
			return `//*[contains(@name,${lit}) or contains(@label,${lit}) or contains(@value,${lit})]`;
		},
		cartSummary: '~TicketDetailsSection',
		pageLoaderMessage(_message: string) {
			return '';
		},
		section(sectionName: string) {
			const lit = xpathLiteral(sectionName);
			return `//*[contains(@name,${lit}) or contains(@label,${lit}) or contains(@value,${lit})]`;
		},
		tag(tagName: string) {
			const lit = xpathLiteral(tagName);
			return `//*[contains(@name,${lit}) or contains(@label,${lit}) or contains(@value,${lit})]`;
		},
		visibleText(text: string) {
			const lit = xpathLiteral(text);
			return `//*[contains(@name,${lit}) or contains(@label,${lit}) or contains(@value,${lit})]`;
		},
	},
	userEmailAddress: '',
} as const;

export type CheckoutSelectorsNativeFlat =
	| typeof CHECKOUT_SELECTORS_NATIVE_ANDROID
	| typeof CHECKOUT_SELECTORS_NATIVE_IOS;

export const CHECKOUT_SELECTORS_WEB = {
	affirm: {
		cancelButton: `//button[@aria-label='Close'] | //a[contains(normalize-space(),'Go back') or contains(normalize-space(),'Cancel')]`,
		checkoutButton: `//button[contains(normalize-space(),'Affirm Checkout') or contains(normalize-space(),'Check out with Affirm') or contains(normalize-space(),'Check out with affirm')]`,
		choosePlanButton: `//button[contains(text(),'Choose this plan')]`,
		continueButton: `//button[contains(text(),'Continue')]`,
		errorMessage: `role=alert`,
		firstNameInput: `//input[@name='first_name' or @id='first_name' or contains(@placeholder,'First name')]`,
		lastNameInput: `//input[@name='last_name' or @id='last_name' or contains(@placeholder,'Last name')]`,
		loginFormHeading: `//h1[contains(text(),'Log in')] | //h2[contains(text(),'Log in')]`,
		// cspell:ignore inputmode
		mobileInput: `//input[@type='tel' or @name='mobile' or @inputmode='tel']`,
		modal: `iframe[src*='affirm.com'], iframe[name*='affirm']`,
		monthlyAmount: `.affirm-as-low-as`,
		otpInput: `//input[@autocomplete='one-time-code'] | //input[@name='pin' or @name='code' or @inputmode='numeric']`,
		paymentOption: `//div[contains(@data-testid,'payment-method/PURCHASE_TYPE/AFFIRM_PAY')]`,
		paymentPlanOption: `//label[contains(@class,'plan')]//input[@type='radio'] | //button[contains(@class,'plan-selection')]`,
		reviewApproveHeading: `//h1[contains(text(),'Review') or contains(text(),'Approve')] | //h2[contains(text(),'Review')]`,
		selectedPaymentOption: `//div[contains(@data-testid,'payment-method/PURCHASE_TYPE/AFFIRM_PAY')]//input[@checked]`,
		submitButton: `//button[@type='submit' or contains(text(),'Confirm') or contains(text(),'Approve')]`,
	},
	/** Main checkout page alert (e.g. "Seats No Longer Available" after back from confirmation). */
	alertMessage: `role=alert`,
	cardVerificationValueModal: {
		cancelButton: `//h1[@data-testid='dialog-headline' and text()='Confirm Your CVV']/..//button[@aria-label='Close dialog']`,
		confirmButton: `//h1[@data-testid='dialog-headline' and text()='Confirm Your CVV']/following::button[@type='submit'][1] | //h1[@data-testid='dialog-headline' and text()='Confirm Your CVV']/..//button[@type='submit'] | //h1[@data-testid='dialog-headline' and text()='Confirm Your CVV']/..//button[contains(normalize-space(),'Confirm') or contains(normalize-space(),'Place') or contains(normalize-space(),'Submit')]`,
		heading: `//h1[@data-testid='dialog-headline' and text()='Confirm Your CVV']`,
	},
	checkoutHeaderText: `//*[normalize-space()='Checkout']`,
	checkoutPageReady: `//h2[contains(normalize-space(),'Choose How to Pay')] | //div[contains(@data-testid,'payment-method')] | //button[contains(normalize-space(),'Place Order')] | //label[contains(normalize-space(),'First Name')]/following::input[@type='text'][1] | //input[@placeholder='First Name' or @placeholder='First name'] | //input[@aria-label='First Name' or @aria-label='First name'] | //input[@id='firstName' or @name='firstName'] | //*[contains(normalize-space(text()),'First Name')]/following::input[1]`,
	/** Promo tag shown on order confirmation summary panel. */
	confirmationPromoTag: `//span[@data-testid='promo-tag'] | //*[contains(@class,'promo-tag') or contains(@data-testid,'promo-tag')]`,
	/** Contact information form shown after email login for new users ("Verify Your Contact Information"). */
	contactInfo: {
		continueButton: `//label[contains(normalize-space(),'First Name')]/following::button[contains(normalize-space(),'Continue')][1] | //input[@id='firstName' or @name='firstName']/following::button[contains(normalize-space(),'Continue')][1]`,
		email: `//label[contains(normalize-space(),'Email')]/following::input[1] | //input[@type='email' or @name='email' or @autocomplete='email']`,
		firstName: `//label[contains(normalize-space(),'First Name')]/following::input[@type='text'][1] | //input[@placeholder='First Name' or @placeholder='First name'] | //input[@aria-label='First Name' or @aria-label='First name'] | //input[@id='firstName' or @name='firstName'] | //*[contains(normalize-space(text()),'First Name')]/following::input[1]`,
		lastName: `//label[contains(normalize-space(),'Last Name')]/following::input[@type='text'][1] | //input[@placeholder='Last Name' or @placeholder='Last name'] | //input[@aria-label='Last Name' or @aria-label='Last name'] | //input[@id='lastName' or @name='lastName'] | //*[contains(normalize-space(text()),'Last Name')]/following::input[1]`,
	},
	contactInfoFirstName: `//input[@id='first-name' or @name='firstName' or @autocomplete='given-name']`,
	contactInfoHeading: `//*[contains(translate(text(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'verify your contact information')]`,
	contactInfoLastName: `//input[@id='last-name' or @name='lastName' or @autocomplete='family-name']`,
	contactInfoPhoneNumber: `//input[@id='user-phone-number' or @name='phoneNumber' or (@type='tel' and contains(translate(@placeholder,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'phone'))]`,
	continueButton: `//button[contains(text(),'Continue')]`,
	creditCard: {
		addCardHeaderText: `//header[@data-testid='dialog-header']/h1[text()='Add New Card'] | //h1[normalize-space()='Add New Card'] | //h1[contains(normalize-space(),'Add New Card')]`,
		addNewCreditCardButton: `//button[contains(@class,'radio-card-button')]`,
		addressSuggestionItem: `//div[contains(@class,'pac-container')]//div[contains(@class,'pac-item')] | //ul[contains(@class,'suggestions')]//li | //div[contains(@class,'autocomplete')]//div`,
		addressSuggestionsList: `//div[contains(@class,'pac-container')] | //ul[contains(@class,'suggestions')] | //div[contains(@class,'autocomplete')]`,
		cardBrandIcon(brandName: string) {
			return `//label//img[contains(@src,'${brandName}')]`;
		},
		closeAddCardModalButton: `//header[@data-testid='dialog-header']/button[@data-testid='dialog-button-close']`,
		creditCardBillingAddressFirstName: `//input[@id='billing-first-name']`,
		creditCardBillingAddressLastName: `//input[@id='billing-last-name']`,
		creditCardBillingAddressLine2: `//input[@id='billing-street-address-2' or @id='billing-address-line-2' or @name='addressLine2' or @autocomplete='address-line2']`,
		creditCardBillingCity: `//input[@id='billing-locality']`,
		creditCardBillingCountry: `//select[@id='billing-country']`,
		creditCardBillingPostalCode: `//input[@id='billing-postal-code']`,
		creditCardBillingState: `//select[@id='billing-region']`,
		creditCardBillingStreetAddress: `//input[@id='billing-street-address']`,
		creditCardCvvTextBox: `//input[@autocomplete='cc-csc' or @id='cc-security-code' or contains(@id,'-cc-cvc') or @placeholder='CVV' or @name='cardCvc' or @name='cvv' or @name='cvc' or @name='securityCode']`,
		creditCardExpirationTextBox: `//input[@autocomplete='cc-exp' or @id='cc-expiry-date' or contains(@id,'-cc-expiry') or @placeholder='Expiration' or @name='cardExpiry' or @name='expiration' or @name='expirationDate' or @name='expiryDate' or @name='exp-date']`,
		// cspell:disable-next-line
		creditCardNumberTextBox: `//input[@autocomplete='cc-number' or @id='cc-card-number' or contains(@id,'-cc-number') or @placeholder='Credit Card Number' or @name='number' or @name='cardNumber' or @name='cardnumber']`,
		cvvModalCancelButton: `//div[contains(@role,'dialog') or contains(@class,'modal')]//button[text()='Cancel']`,
		iframeCreditCardCvv: `//iframe[@id='securityCode' or @id='braintree-hosted-field-cvv' or @name='cardCvc' or @name='securityCode' or @title='CVC' or contains(@src,'cardCvc') or contains(@src,'securityCode')]`,
		iframeCreditCardExpiration: `//iframe[@id='expiryDate' or @id='braintree-hosted-field-expirationDate' or @name='cardExpiry' or @name='expiryDate' or @name='expirationDate' or contains(@title,'expiration date') or contains(@src,'cardExpiry') or contains(@src,'expiryDate')]`,
		iframeCreditCardNumber: `//iframe[@id='number' or @id='braintree-hosted-field-number' or @name='cardNumber' or @name='number' or contains(@title,'card number') or contains(@src,'cardNumber')]`,
		inlineErrorMessage: `${WEB_ADD_CARD_MODAL_CONTAINER}//*[not(self::script) and not(self::style) and not(self::option) and (contains(@class,'Form-module__error') or contains(@class,'error') or starts-with(@id,'error-') or @role='alert' or @aria-live='polite') and (contains(translate(normalize-space(.),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'required') or contains(translate(normalize-space(.),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'valid') or contains(translate(normalize-space(.),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'correct card') or contains(translate(normalize-space(.),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'select a'))]`,
		noSavedCardsAddCardButton: `//button[.//div[contains(text(),'Pay with Credit Card')] or contains(normalize-space(),'Pay with Credit Card')]`,
		paymentProviderBadge: `${WEB_ADD_CARD_MODAL_CONTAINER}//*[self::p or self::span][(contains(@class,'secured-by') or contains(@class,'secured-text') or contains(translate(normalize-space(.),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'secured')) and not(.//*[contains(translate(normalize-space(.),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'secured')])]`,
		saveCreditCardDetailsButton: `//button[@type='submit' and text()='Save']`,
		savedCardAddCardButton: `//button//div[contains(text(),'Add New Card')]`,
	},
	/** Discount line item in checkout summary. Matches by label text OR by negative value (promo discounts always show as -$X). */
	discountLineItem: `//div[@data-testid='checkout-cart-line-item'][.//*[contains(normalize-space(),'Promo') or contains(normalize-space(),'Discount') or contains(normalize-space(),'Code') or contains(normalize-space(),'promo') or contains(normalize-space(),'discount') or contains(normalize-space(),'code') or starts-with(normalize-space(),'-')]]//dd[@data-testid='checkout-cart-line-item-value']/span | //div[@data-testid='checkout-cart-line-item'][.//dd[@data-testid='checkout-cart-line-item-value']//span[starts-with(normalize-space(),'-')]]//dd[@data-testid='checkout-cart-line-item-value']/span`,
	dismissPromoOverlayButton: `//a[contains(normalize-space(),"No thanks")] | //button[contains(normalize-space(),"No thanks")]`,
	editPaymentMethod: {
		cardRow: `//dialog[@data-testid='dialog'][.//h1[text()='Edit Payment Method']]//a[normalize-space()='Delete']/ancestor::div[1]`,
		cardRowByLast4(last4: string) {
			return `//dialog[@data-testid='dialog'][.//h1[text()='Edit Payment Method']]//a[normalize-space()='Delete']/ancestor::div[1][.//span[normalize-space()='${last4}']]`;
		},
		closeButton: `//dialog[@data-testid='dialog'][.//h1[text()='Edit Payment Method']]//button[@data-testid='dialog-button-close']`,
		deleteButtonByLast4(last4: string) {
			return `//dialog[@data-testid='dialog'][.//h1[text()='Edit Payment Method']]//a[normalize-space()='Delete' and ancestor::div[.//span[normalize-space()='${last4}']]]`;
		},
		firstDeleteButton: `//dialog[@data-testid='dialog'][.//h1[text()='Edit Payment Method']]//a[normalize-space()='Delete'][1]`,
		modalContainer: `//dialog[@data-testid='dialog'][.//h1[text()='Edit Payment Method']]`,
		modalHeaderText: `//dialog[@data-testid='dialog'][.//h1[text()='Edit Payment Method']]//h1[text()='Edit Payment Method']`,
	},
	goBackButton: `//button[contains(text(),'Go Back')] | //a[contains(text(),'Go Back')]`,
	googlePay: {
		// Express Checkout button (new UI) — identified by aria-label; no "Buy with" text in DOM
		buyWithGPayButton: `button[aria-label='Google Pay']`,
		// Express Checkout button rendered by Google Pay API (no data-testid; identified by aria-label)
		paymentOption: `button[aria-label='Google Pay']`,
	},
	insurance: {
		checkoutTotal: `//*[@data-testid='checkout-total'] | //*[@data-testid='checkout-cart-total'] | //*[@data-testid='checkout-cart-line-item'][.//*[contains(normalize-space(),'Total')]]//dd | //*[contains(@class,'total') and contains(normalize-space(),'Total') and not(contains(normalize-space(),'Subtotal'))]//span[contains(text(),'$')]`,
		coverageDetails: `//*[contains(normalize-space(),'reimbursed') or contains(normalize-space(),'coverage')]`,
		creditsPaymentOption: `//*[contains(@data-testid,'CREDITS') or contains(@data-testid,'credits') or contains(normalize-space(),'Credits') and @type='radio'] | //label[contains(normalize-space(),'Credits')]//input[@type='radio']`,
		learnMoreLink: `//a[contains(normalize-space(),'Learn more') and (ancestor::*[contains(normalize-space(),'XCover')] or ancestor::*[contains(normalize-space(),'insurance')])]`,
		modal: `//header[@data-testid='dialog-header']/h1[text()='Make My Purchase Reimbursable']`,
		modalCloseButton: `//header[@data-testid='dialog-header']/h1[text()='Make My Purchase Reimbursable']/../button[@data-testid='dialog-button-close']`,
		modalFirstNameInput: `//dialog[.//*[contains(normalize-space(),'Make My Purchase Reimbursable')]]//input[@name='firstName' or @placeholder='First Name' or @aria-label='First Name'] | //*[@role='dialog'][.//*[contains(normalize-space(),'Make My Purchase Reimbursable')]]//input[@name='firstName' or @placeholder='First Name']`,
		modalLastNameInput: `//dialog[.//*[contains(normalize-space(),'Make My Purchase Reimbursable')]]//input[@name='lastName' or @placeholder='Last Name' or @aria-label='Last Name'] | //*[@role='dialog'][.//*[contains(normalize-space(),'Make My Purchase Reimbursable')]]//input[@name='lastName' or @placeholder='Last Name']`,
		modalPostalCodeError: `//p[@id='error-insurance-postal-code']`,
		modalPostalCodeInput: `//input[@id='insurance-postal-code']`,
		modalSubmitButton: `//dialog[.//*[contains(normalize-space(),'Make My Purchase Reimbursable')]]//button[@type='submit'] | //dialog[.//*[contains(normalize-space(),'Make My Purchase Reimbursable')]]//button[contains(normalize-space(),'Submit') or contains(normalize-space(),'Save') or contains(normalize-space(),'Continue')]`,
		noOption: `//label[contains(normalize-space(),"No, I don't want insurance")]//input[@type='radio'] | //input[@type='radio' and following-sibling::*[contains(normalize-space(),"No, I don't want insurance")]]`,
		noOptionLabel: `//label[contains(normalize-space(),"No, I don't want insurance")]`,
		orderConfirmInsuranceAmount: `//*[contains(normalize-space(),'XCover') or contains(normalize-space(),'Ticket Protection')]/following::*[contains(text(),'$')][1] | //*[@data-testid='order-confirmation-insurance-amount']`,
		orderConfirmInsuranceSection: `//*[contains(normalize-space(),'XCover') or contains(normalize-space(),'Ticket Protection') or contains(normalize-space(),'ticket protection')]`,
		orderConfirmPendingMessage: `//*[contains(normalize-space(),'Your ticket protection order is processing')]`,
		orderConfirmProtectedLabel: `//*[contains(normalize-space(),'Protected by XCover')]`,
		orderConfirmProtectedMessage: `//*[contains(normalize-space(),'Your purchase protected')]`,
		orderConfirmTotalAmount: `//*[@data-testid='order-confirmation-total'] | //*[contains(normalize-space(),'Total')]/following-sibling::*[contains(text(),'$')][1]`,
		promoApplyButton: `//dialog[.//*[contains(normalize-space(),'Add Promo')]]//button[contains(normalize-space(),'Apply')] | //*[@role='dialog'][.//*[contains(normalize-space(),'Add Promo')]]//button[contains(normalize-space(),'Apply')]`,
		promoCodeInput: `//dialog[.//*[contains(normalize-space(),'Add Promo')]]//input | //*[@role='dialog'][.//*[contains(normalize-space(),'Add Promo')]]//input[@type='text']`,
		promoCodeLink: `//a[contains(normalize-space(),'Add Promo Code') or contains(normalize-space(),'Add Promo')] | //button[contains(normalize-space(),'Add Promo Code')]`,
		promoDiscountLineItem: `//*[@data-testid='checkout-cart-line-item'][.//*[contains(normalize-space(),'Promo') or contains(normalize-space(),'Discount') or contains(normalize-space(),'Code')]]`,
		promoModal: `//h1[@data-testid='dialog-headline' and text()='Add Promo']`,
		recommendedTag: `//*[normalize-space()='Recommended' and (ancestor::label[contains(normalize-space(),'Yes')] or ancestor::*[contains(normalize-space(),'Yes, Add Ticket Protection')])]`,
		section: `//section[.//h2[contains(normalize-space(),'Make My Purchase Reimbursable')] or .//h3[contains(normalize-space(),'Make My Purchase Reimbursable')]] | //*[@data-testid='insurance-section'] | //*[contains(@class,'insurance')]`,
		sectionDescription: `//*[contains(normalize-space(),'Get 100% reimbursed')]`,
		sectionHeading: `//*[contains(normalize-space(),'Make My Purchase Reimbursable')]`,
		termsLink: `//a[contains(normalize-space(),'View Details') and (contains(@href,'xcov') or contains(@href,'xcover') or contains(ancestor-or-self::*/text(),'insurance') or contains(ancestor-or-self::*/text(),'protection'))]`,
		totalAmount: `//*[@data-testid='checkout-cart-line-item'][.//*[contains(normalize-space(),'Insurance') or contains(normalize-space(),'Ticket Protection') or contains(normalize-space(),'XCover')]]//dd[@data-testid='checkout-cart-line-item-value']//span | //*[@data-testid='checkout-cart-line-item'][.//*[contains(normalize-space(),'Insurance') or contains(normalize-space(),'Ticket Protection') or contains(normalize-space(),'XCover')]]//span[contains(@class,'price') or contains(@class,'amount')]`,
		totalLineItem: `//*[@data-testid='checkout-cart-line-item' and (.//*[contains(normalize-space(),'Insurance')] or .//*[contains(normalize-space(),'Ticket Protection')] or .//*[contains(normalize-space(),'XCover')])]`,
		venmoPaymentOption: `//*[contains(@data-testid,'VENMO') or contains(@data-testid,'venmo')] | //label[contains(normalize-space(),'Venmo')]//input[@type='radio']`,
		yesOption: `//label[contains(normalize-space(),'Yes, Add Ticket Protection')]//input[@type='radio'] | //input[@type='radio' and following-sibling::*[contains(normalize-space(),'Yes, Add Ticket Protection')]] | //label[contains(normalize-space(),'Yes')]//input`,
		yesOptionLabel: `//label[contains(normalize-space(),'Yes, Add Ticket Protection')]`,
	},
	mlb: {
		accountEmailInput: `//input[@type='email'][contains(@data-testid,'mlb') or contains(@name,'mlbEmail') or contains(@id,'mlbEmail') or ancestor::*[@data-testid='mlb-account-info-form'] or ancestor::*[.//h1[normalize-space()='MLB Account Information']]] | //h1[normalize-space()='MLB Account Information']/following::input[@type='email'][1]`,
		accountInfoScreen: `//h1[normalize-space()='MLB Account Information'] | //*[@data-testid='mlb-account-info-heading']`,
		confirmationEmail: `//*[@data-testid='mlb-account-email'] | //*[contains(@class,'mlb-account-email') or contains(@class,'mlb-email')]`,
		continueButton: `//button[normalize-space()='Continue'][ancestor::*[contains(@data-testid,'mlb') or contains(@class,'mlb')]] | //button[@data-testid='mlb-continue-button'] | //h1[normalize-space()='MLB Account Information']/following::button[normalize-space()='Continue'][1]`,
		disclosureSection: `//section[contains(@data-testid,'mlb-disclosure') or contains(@class,'mlb-disclosure')] | //*[contains(@data-testid,'mlb') and contains(@data-testid,'disclosure')] | //*[(contains(@data-testid,'mlb') or contains(@class,'mlb')) and .//input[@type='checkbox']] | //*[.//label[contains(normalize-space(),'MLB')] and .//input[@type='checkbox']] | //span[contains(normalize-space(),'fan analytics')] | //p[contains(normalize-space(),'fan analytics')] | //div[contains(normalize-space(),'fan analytics') and not(.//div)] | //span[contains(normalize-space(),'MLB') and contains(normalize-space(),'unsubscribe at any time')] | //p[contains(normalize-space(),'MLB') and contains(normalize-space(),'unsubscribe at any time')]`,
		firstNameInput: `//input[@id='transfer-purchase-first-name' or @name='firstName'][not(@type='email')] | //h1[normalize-space()='MLB Account Information']/following::input[not(@type='email')][1]`,
		lastNameInput: `//input[@id='transfer-purchase-last-name' or @name='lastName'][not(@type='email')] | //h1[normalize-space()='MLB Account Information']/following::input[not(@type='email')][2]`,
		noteText: `//*[@data-testid='mlb-account-info-note'] | //*[contains(normalize-space(),'Note:') and contains(normalize-space(),'MLB Ballpark')]`,
		optInCheckbox: `//input[@type='checkbox'][contains(@data-testid,'mlb-opt-in') or contains(@name,'mlbOptIn') or ancestor::label[contains(normalize-space(),'MLB')] or ancestor::*[contains(normalize-space(),'MLB') and contains(normalize-space(),'unsubscribe')]]`,
		subCopyText: `//*[@data-testid='mlb-account-info-sub-copy'] | //*[contains(normalize-space(),'deliver your tickets from MLB to the the app app')] | //*[contains(@class,'sub-copy') or contains(@class,'subtitle')][contains(normalize-space(),'MLB')]`,
		teamWebpageLink: `//a[contains(@href,'mlb.com')][contains(@class,'underline') or contains(@class,'underlined') or contains(@class,'text-underline') or @style[contains(.,'underline')] or @style[contains(.,'text-decoration')] or .//u or parent::*[contains(@class,'underline') or @style[contains(.,'underline')]]] | //a[contains(@href,'mlb.com')][ancestor::*[contains(normalize-space(),'unsubscribe at any time')]]`,
		verifiedBadge: `//*[contains(normalize-space(),'Verified MLB Tickets')]`,
		webpageLink: `//a[contains(@href,'mlb.com')][not(contains(@class,'underline') or @style[contains(.,'underline')])]`,
	},
	networkErrorText: `//*[contains(translate(text(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'network') or contains(translate(text(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'connection')]`,
	orderConfirmation: {
		action(label: string) {
			const lit = xpathLiteral(label);
			return `//a[normalize-space()=${lit}] | //button[normalize-space()=${lit}] | //a[contains(normalize-space(),${lit})] | //button[contains(normalize-space(),${lit})]`;
		},
		delivery: `//*[contains(normalize-space(),'Delivery') or contains(normalize-space(),'Mobile delivery') or contains(normalize-space(),'Mobile ticket') or contains(normalize-space(),'Transfer') or contains(normalize-space(),'Tickets will be')]`,
		discountAmounts: `//*[contains(normalize-space(),'Discount') or contains(normalize-space(),'Promo') or contains(normalize-space(),'Credit')]/following::*[contains(normalize-space(),'$')][1] | //*[starts-with(normalize-space(),'-$') or starts-with(normalize-space(),'−$') or starts-with(normalize-space(),'$-')]`,
		feeAmounts: `//*[contains(normalize-space(),'Fee') or contains(normalize-space(),'Tax') or contains(normalize-space(),'Service')]/following::*[contains(normalize-space(),'$')][1]`,
		orderNumber: `//*[contains(normalize-space(),'Order Number') or contains(normalize-space(),'Order #') or contains(normalize-space(),'Order number')]/following::*[string-length(normalize-space()) > 2 and string-length(translate(normalize-space(),'0123456789','')) < string-length(normalize-space()) and not(contains(normalize-space(),'Order Number')) and not(contains(normalize-space(),'Order #'))][1]`,
		page: `//*[contains(normalize-space(.), 'Order Number')] | //*[contains(normalize-space(.), 'confirmed') and not(contains(@class,'button'))]`,
		paymentSummary: `//*[contains(normalize-space(),'Payment') or contains(normalize-space(),'Credit Card') or contains(normalize-space(),'Visa') or contains(normalize-space(),'••••') or contains(normalize-space(),'1111')]`,
		purchaseConfirmationMessage: `//*[contains(normalize-space(),'confirmed') or contains(normalize-space(),'You are going') or contains(normalize-space(),'Enjoy the event')]`,
		subtotal: `//*[contains(normalize-space(),'Subtotal')]/following::*[contains(normalize-space(),'$')][1]`,
		ticketDetails: `//*[contains(normalize-space(),'Section') or contains(normalize-space(),'Row') or contains(normalize-space(),'Seat') or contains(normalize-space(),'Ticket')]`,
		total: `(//*[@data-testid='order-confirmation-total'] | //*[contains(normalize-space(),'Total') and not(contains(normalize-space(),'Subtotal'))]/following-sibling::*[contains(normalize-space(),'$')][1] | //*[contains(normalize-space(),'Total') and not(contains(normalize-space(),'Subtotal'))]/following::*[contains(normalize-space(),'$')][1])[1]`,
		unavailableAction(label: string) {
			const lit = xpathLiteral(label);
			return `//a[normalize-space()=${lit}] | //button[normalize-space()=${lit}] | //a[contains(normalize-space(),${lit})] | //button[contains(normalize-space(),${lit})]`;
		},
		unavailableMessage: `//*[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'unavailable') or contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'not found') or contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'could not find') or contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'unable to find')]`,
		visibleText(text: string) {
			return `//*[contains(normalize-space(), ${xpathLiteral(text)})]`;
		},
	},
	orderConfirmationHeading: `//*[contains(normalize-space(),'Order Number')]`,
	paymentMethodSelectionArea: `//div[contains(@data-testid,'payment-method') or contains(@class,'payment')]`,
	paymentMethods: {
		affirmPaymentOption: `//div[contains(@data-testid,'payment-method/PURCHASE_TYPE/AFFIRM_PAY')]`,
		applePayPaymentOption: `//div[contains(@data-testid,'payment-method/PURCHASE_TYPE/APPLE_PAY')]`,
		cardPaymentOption: `//div[contains(@data-testid,'payment-method/PURCHASE_TYPE/CREDIT_CARD_ON_FILE')] | //div[contains(@data-testid,'payment-method') and contains(@data-testid,'CREDIT_CARD') and not(contains(@data-testid,'NON_SELECTED'))]`,
		displayOfSavedCreditCardAsPaymentOption: `//div[contains(@data-testid,'payment-method/PURCHASE_TYPE/CREDIT_CARD_ON_FILE')]`,
		editPaymentMethodButton: `//h2[text()='Choose How to Pay']/following::button[normalize-space()='Edit'][1]`,
		/** Radio input that is not interactive inside an expired credit card option. */
		expiredCreditCardDisabledInput: `[data-testid*='payment-method/PURCHASE_TYPE/CREDIT_CARD_ON_FILE'] input[type='radio']:disabled`,
		/** Expired credit card container — scoped to cards that have a disabled radio input,
		 *  which is the precise and stable signal that a card is expired. */
		expiredCreditCardPaymentOption: `[data-testid*='payment-method/PURCHASE_TYPE/CREDIT_CARD_ON_FILE']:has(input[type='radio']:disabled)`,
		googlePayPaymentOption: `//div[contains(@data-testid,'payment-method/PURCHASE_TYPE/GOOGLE_PAY')]`,
		/** Un-selected stored card radio — uses CSS :not(:checked) to match the DOM property (not the HTML attribute). */
		nonSelectedCreditCardPaymentOption: `[data-testid*='payment-method/PURCHASE_TYPE/CREDIT_CARD_ON_FILE'] input[type='radio']:not(:checked)`,
		paypalPaymentOption: `//div[contains(@data-testid,'payment-method/PURCHASE_TYPE/PAYPAL_PAY')]`,
		savedCardPaymentMethodByLast4(last4: string) {
			return `//div[contains(@data-testid,'payment-method/PURCHASE_TYPE/CREDIT_CARD_ON_FILE')][.//span[normalize-space()='${last4}']]`;
		},
		/** Selected Affirm option — uses CSS :checked to match the DOM property. */
		selectedAffirmPaymentOption: `[data-testid*='payment-method/PURCHASE_TYPE/AFFIRM_PAY']:has(input[name='payment-method'][type='radio']:checked)`,
		/** Selected Apple Pay option — uses CSS :checked to match the DOM property. */
		selectedApplePayPaymentOption: `[data-testid*='payment-method/PURCHASE_TYPE/APPLE_PAY']:has(input[name='payment-method'][type='radio']:checked)`,
		/** Selected stored card radio — uses CSS :checked to match the DOM property (not the HTML attribute). */
		selectedCreditCardPaymentOption: `[data-testid*='payment-method/PURCHASE_TYPE/CREDIT_CARD_ON_FILE'] input[type='radio']:checked`,
		/** Selected Google Pay option — uses CSS :checked to match the DOM property. */
		selectedGooglePayPaymentOption: `[data-testid*='payment-method/PURCHASE_TYPE/GOOGLE_PAY']:has(input[name='payment-method'][type='radio']:checked)`,
		/** Any selected payment method radio — uses CSS :checked to match the DOM property. */
		selectedPaymentMethodRadio: `input[name='payment-method'][type='radio']:checked`,
		selectedPaymentMethodRadioByLast4(last4: string) {
			/** Uses :checked (DOM property) and :has-text() (Playwright CSS extension) for text matching. */
			return `[data-testid*='payment-method/PURCHASE_TYPE/CREDIT_CARD_ON_FILE']:has(input[name='payment-method'][type='radio']:checked):has-text("${last4}")`;
		},
		/** Selected PayPal option — uses CSS :checked to match the DOM property. */
		selectedPaypalPaymentOption: `[data-testid*='payment-method/PURCHASE_TYPE/PAYPAL_PAY']:has(input[name='payment-method'][type='radio']:checked)`,
		/** Selected Venmo option — uses CSS :checked to match the DOM property. */
		selectedVenmoPaymentOption: `[data-testid*='payment-method/PURCHASE_TYPE/VENMO']:has(input[name='payment-method'][type='radio']:checked)`,
		venmoPaymentOption: `//div[contains(@data-testid,'payment-method/PURCHASE_TYPE/VENMO')]`,
	},
	paypal: {
		authorizeButton: `//button[@data-testid='submit-button-initial'] | //button[contains(text(),'Agree and Continue') or contains(text(),'Continue') or contains(@id,'consentButton')]`,
		cancelButton: `//button[contains(text(),'Cancel') or contains(text(),'Cancel and return')] | //a[contains(text(),'Cancel')]`,
		clickToContinueButton: `//button[contains(text(),'Click to Continue') or contains(text(),'Continue')]`,
		emailInput: `//input[@role='textbox' and (contains(@name,'Email or mobile number') or contains(@aria-label,'Email or mobile number') or contains(@placeholder,'Email or mobile number'))] | //input[@type='email' or @name='email']`,
		/** Error alert (role=alert); fallback XPath for iframe/main */
		errorMessage: `role=alert`,
		/** Element inside overlay iframe to click (id pattern paypal-overlay-uid_*) */
		fallbackOverlay: `[id^="paypal-overlay-uid_"]`,
		/** Overlay iframe (name pattern); matches sandbox and live (name contains paypal-overlay-uid) */
		fallbackOverlayIframe: `iframe[name*="paypal-overlay-uid"]`,
		/** Text visible in overlay iframe (key phrases: secure PayPal, re-launch); flexible for wording changes */
		fallbackOverlayMessageText: `text=/secure PayPal|re-launch.*window|Don't see the secure PayPal/i`,
		loginButton: `//button[@role='button' and (contains(text(),'Log In') or contains(@aria-label,'Log In'))] | //button[@id='btnLogin' or contains(text(),'Login')]`,
		modal: `//div[contains(@class,'paypal') and contains(@class,'modal')] | //iframe[contains(@src,'paypal')] | //div[@id='paypal-button-container']`,
		// Stable: iframe name starts with __zoid__paypal_buttons__ (CSS for Playwright frameLocator)
		modalIframe: `iframe[name^="__zoid__paypal_buttons__"]`,
		nextButton: `//button[@role='button' and contains(text(),'Next')]`,
		/** Link in overlay iframe to re-open PayPal (Click to Continue) */
		overlayClickToContinueLink: `role=link[name="Click to Continue"]`,
		passwordInput: `//input[@role='textbox' and (contains(@name,'Password') or contains(@aria-label,'Password') or contains(@placeholder,'Password'))] | //input[@type='password' or @name='password']`,
		paymentOption: `//input[@type='radio' and @role='radio' and (contains(@aria-label,'Pay with PayPal') or contains(@name,'Pay with PayPal'))] | //label[contains(.,'Pay with PayPal')]//input[@type='radio']`,
		// Playwright role selector (same as getByRole('link', { name: /Pay with PayPal/i }))
		payPalButtonInIframe: `role=link[name="Pay with PayPal"]`,
		// Primary CTA button at bottom of checkout (opens PayPal popup when PayPal is selected)
		// cspell:ignore zoid
		payPalCtaButton: `iframe[name^="__zoid__paypal_buttons__"]`,
		payWithPayPalButton: `//span[normalize-space()='Pay with PayPal']`,
		/** Popup cancel link (testid) */
		popupCancelButton: `[data-testid="cancel-link"]`,
		popupEmailInput: `role=textbox[name="Email or mobile number"]`,
		/** Popup error alert (role=alert) for invalid credentials etc. */
		popupErrorMessage: `role=alert`,
		popupLoginButton: `role=button[name="Log In"]`,
		// Role selectors for PayPal popup (same as getByRole; use when on popup page)
		/** Popup login form heading (visible when login modal re-launches); matches getByText('Enter your email address to') */
		popupLoginFormHeading: `text=Enter your email address to`,
		popupNextButton: `role=button[name="Next"]`,
		popupPasswordInput: `role=textbox[name="Password"]`,
	},
	postalCodeTextBoxInnerValue(postalCode: string) {
		return `//input[@id='billing-postal-code' and @value='${postalCode}']`;
	},
	privacyPolicyLink: `//a[contains(@href,'privacy') or contains(normalize-space(),'Privacy Policy')]`,
	/** Promo code UI elements. */
	promoCode: {
		addPromoLink: `//button[contains(normalize-space(),'Add Promo Code')] | //a[contains(normalize-space(),'Add Promo Code')] | //span[contains(normalize-space(),'Add Promo Code')]`,
		appliedTag: `//span[@data-testid='applied-tag'] | //span[@data-testid='promo-tag'] | //*[contains(@data-testid,'promo-applied') or contains(@data-testid,'applied-tag') or contains(@data-testid,'promo-tag')] | //*[contains(normalize-space(),'Applied') and (contains(normalize-space(),'promo') or contains(normalize-space(),'code'))] | //div[@data-testid='checkout-cart-line-item'][.//*[contains(normalize-space(),'Promo') or contains(normalize-space(),'Discount') or contains(normalize-space(),'Code')]]`,
		closeButton: `//button[@data-testid='close-promo-modal'] | //button[@aria-label='Close']`,
		errorMessage: `//*[@data-testid='promo-error'] | //p[contains(@class,'error') or contains(@class,'Error')] | //span[@role='alert'] | //div[@role='alert'] | //*[contains(@class,'promo-error') or contains(@class,'PromoError') or contains(@class,'error-message') or contains(@class,'ErrorMessage')]`,
		inputField: `//input[@data-testid='promo-input'] | //input[contains(@placeholder,'promo') or contains(@placeholder,'Promo')] | //input[@name='promoCode'] | //input[@id='promo-code']`,
		modal: `//div[@data-testid='promo-modal'] | //*[@data-testid='promo-section']`,
		submitButton: `//button[@data-testid='promo-submit'] | //button[normalize-space()='Apply']`,
	},
	purchaseButton: `//button[contains(normalize-space(),'Place Order')] | //button[@data-testid='place-order-button']`,
	siteMapsLink: `//a[contains(normalize-space(),'Site Map')]`,
	termsOfServiceLink: `//a[contains(@href,'terms') or contains(normalize-space(),'Terms of Service')]`,
	ticketDescription: `//figure/parent::li//p[1]`,
	ticketPrice: `//div[@data-testid='checkout-cart-line-item'][1]//dd[@data-testid='checkout-cart-line-item-value']/span`,
	ticketQuantity: `//figure/parent::li//p[2]`,
	ticketTypes: {
		button(buttonName: string) {
			return `//button[normalize-space()=${xpathLiteral(buttonName)}]`;
		},
		cartSummary: `//aside | //*[@data-testid='checkout-cart'] | //*[@data-testid='checkout-order-summary']`,
		pageLoaderMessage(message: string) {
			return `//*[contains(normalize-space(), ${xpathLiteral(message)})]`;
		},
		section(sectionName: string) {
			const heading = xpathLiteral(sectionName);
			return `//section[.//*[self::h1 or self::h2 or self::h3][contains(normalize-space(), ${heading})]][1] | //*[@data-testid='confirmation-section' or contains(@class,'section')][.//*[self::h1 or self::h2 or self::h3][contains(normalize-space(), ${heading})]][1]`;
		},
		tag(tagName: string) {
			const tag = xpathLiteral(tagName);
			return `//*[normalize-space()=${tag} or contains(normalize-space(), ${tag})]`;
		},
		visibleText(text: string) {
			return `//*[contains(normalize-space(), ${xpathLiteral(text)})]`;
		},
	},
	userEmailAddress: `//span[text()='Contact']/../span[2]`,
} as const;

export type BillingAddressFieldConfig = {
	city: { selector: string; type: 'input' };
	country: { selector: string; type: 'select' };
	postal_code: { selector: string; type: 'input' };
	state: { selector: string; type: 'select' };
	street_address: { selector: string; type: 'input' };
};

export function getBillingAddressFieldConfig(
	selectors: CheckoutSelectorsNativeFlat | typeof CHECKOUT_SELECTORS_WEB,
): BillingAddressFieldConfig {
	return {
		city: {
			selector: selectors.creditCard.creditCardBillingCity,
			type: 'input',
		},
		country: {
			selector: selectors.creditCard.creditCardBillingCountry,
			type: 'select',
		},
		postal_code: {
			selector: selectors.creditCard.creditCardBillingPostalCode,
			type: 'input',
		},
		state: {
			selector: selectors.creditCard.creditCardBillingState,
			type: 'select',
		},
		street_address: {
			selector: selectors.creditCard.creditCardBillingStreetAddress,
			type: 'input',
		},
	};
}
