// cspell:words avorite favorited XCUI XCUIElement

export const AUTH_SELECTORS_NATIVE = {
	accountDeletionModal: '',
	blockingOverlayDismissButton: '',
	confirmationCodeTextBox: '',
	confirmDeletionButton: '',
	continueButton: '',
	emailTextBox: '',
	emailValidationError(_errorText: string) {
		return '';
	},
	enabledSubmitButton: '',
	invalidConfirmationCodeInput: '',
	loginButton: '',
	loginModal: '',
	loginModalCloseButton: '',
	logoutButton: '',
	myAccountNavLink: '',
	myTicketsDropdown: '',
	otpValidationError(_errorText: string) {
		return '';
	},
	requestAccountDeletionButton: '',
} as const;

export const AUTH_SELECTORS_NATIVE_ANDROID = {
	...AUTH_SELECTORS_NATIVE,
	checkEmailAlertOkayButton: '//android.widget.TextView[@text="OKAY"]',
	/** Same as `enterConfirmationCodeInput`; aligns with web `confirmationCodeTextBox` for shared page objects. */
	confirmationCodeTextBox:
		// biome-ignore lint/security/noSecrets: XPath for automation
		'//android.widget.EditText[@resource-id="SMSCodeInput"]',
	// RN testID `Authentication-continueButton` resource-id often has package prefix.
	continueButton:
		"//*[contains(@resource-id,'Authentication-continueButton') or @content-desc='Authentication-continueButton'] | //android.widget.TextView[@text='Continue']",
	emailTextBox:
		// biome-ignore lint/security/noSecrets: XPath for automation
		'//android.widget.EditText[@resource-id="EmailInput"] | //android.widget.EditText[@resource-id="Authentication-emailInput"]',
	emailValidationError(_errorText: string) {
		return '//*[contains(@text,"invalid") or contains(@text,"Invalid") or contains(@content-desc,"invalid") or contains(@content-desc,"Invalid") or contains(@text,"valid email") or contains(@content-desc,"valid email")]';
	},
	enterConfirmationCodeInput:
		// biome-ignore lint/security/noSecrets: XPath for automation
		'//android.widget.EditText[@resource-id="SMSCodeInput"]',
	loginButton: '~LoginButton',
	loginModal:
		// biome-ignore lint/security/noSecrets: XPath for automation
		'//android.widget.EditText[@resource-id="EmailInput"] | //android.widget.EditText[@resource-id="Authentication-emailInput"] | //*[contains(@text,"Never miss a beat") or contains(@content-desc,"Never miss a beat")]',
	logoutButton:
		'//android.widget.TextView[@text="Sign out" or @text="Sign Out" or @text="Log out" or @text="Log Out"]',
	OkayButton: '//android.widget.TextView[@text="OKAY"]',
	selectEmailOption:
		// biome-ignore lint/security/noSecrets: XPath for automation
		'//android.widget.ImageView[@content-desc="EmailOptionIcon"]',
	selectTextMessageOption:
		// biome-ignore lint/security/noSecrets: XPath for automation
		'//android.widget.ImageView[@content-desc="TextMessageOptionIcon"]',
	sendCodeButton: '//android.widget.TextView[@text="SEND CODE"]',
	sendMagicLinkButton: '//android.widget.TextView[@text="SEND MAGIC LINK"]',
	// biome-ignore lint/security/noSecrets: XPath for automation
	verifyCodeButton: '//android.widget.TextView[@text="VERIFY"]',
} as const;

export const AUTH_SELECTORS_NATIVE_IOS = {
	...AUTH_SELECTORS_NATIVE,
	checkEmailAlertOkayButton: '~OKAY',
	/** Same as `enterConfirmationCodeInput`; aligns with web `confirmationCodeTextBox`. */
	confirmationCodeTextBox: '~SMSCodeInput',
	continueButton: '~Authentication-continueButton',
	emailTextBox: '~EmailInput',
	emailValidationError(_errorText: string) {
		return '//*[contains(@label,"invalid") or contains(@label,"Invalid") or contains(@label,"valid email") or contains(@name,"invalid") or contains(@name,"Invalid") or contains(@name,"valid email")]';
	},
	enterConfirmationCodeInput: '~SMSCodeInput',
	loginButton: '~LoginButton',
	loginModal: '~EmailInput',
	logoutButton:
		'//XCUIElementTypeButton[@label="Sign out" or @label="Sign Out" or @label="Log out" or @label="Log Out"] | //XCUIElementTypeStaticText[@label="Sign out" or @label="Sign Out" or @label="Log out" or @label="Log Out"]',
	OkayButton: '~OKAY',
	selectEmailOption: '~EmailOptionIcon',
	// biome-ignore lint/security/noSecrets: accessibility id for automation
	selectTextMessageOption: '~TextMessageOptionIcon',
	sendCodeButton: '~SendCodeButton',
	// biome-ignore lint/security/noSecrets: accessibility id for automation
	sendMagicLinkButton: '~SendMagicLinkButton',
	verifyCodeButton: '~VerifyCodeButton',
} as const;

export const AUTH_SELECTORS_WEB = {
	/** Confirmation modal shown after pressing "Request Account Deletion". */
	accountDeletionModal: `//*[@role='dialog'][.//*[contains(normalize-space(),'Confirm Your Request')]] | //*[@data-testid='account-deletion-modal']`,
	/** Account menu trigger in the header (visible when the user is logged in). */
	accountMenuButton: `(//header//button[contains(normalize-space(),'My Tickets')] | //header//button[@aria-label='Account menu' or @data-testid='account-menu-button'] | //header//button[contains(@aria-label,'Account') or contains(@aria-label,'account')])[last()]`,
	/** Dismiss any blocking overlay (e.g. email opt-in sheet) that covers auth buttons. */
	blockingOverlayDismissButton: `//a[contains(normalize-space(),"No thanks")] | //button[contains(normalize-space(),"No thanks")]`,
	confirmationCodeTextBox: `//input[@id='code']`,
	/** Submit / confirm button inside the account deletion modal (case-insensitive :has-text). */
	confirmDeletionButton: `[role='dialog'] button:has-text("Confirm"), [role='dialog'] button[type='submit']`,
	/** Submit/Continue button for the visible email or confirmation-code auth form. */
	continueButton: `[role='dialog']:has(input[name='email']:visible) button[type='submit']:visible, [role='dialog']:has(input[name='email']:visible) [data-testid='login-submit-button']:visible, [role='dialog']:has(input#code:visible) button[type='submit']:visible, [role='dialog']:has(input#code:visible) [data-testid='login-submit-button']:visible, form:has(input[name='email']:visible) button[type='submit']:visible, form:has(input[data-testid='login-email-input']:visible) button[type='submit']:visible, form:has(input#code:visible) button[type='submit']:visible, form:has(input#code:visible) [data-testid='login-submit-button']:visible`,
	/** Email input for modal, standalone login page, and checkout-page flows. */
	emailTextBox: `[role='dialog'] input[data-testid='login-email-input']:visible, [role='dialog'] input[name='email']:visible, input[data-testid='login-email-input']:visible, input[name='email']:visible`,
	emailValidationError(errorText: string) {
		const email = errorText.match(
			/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
		)?.[0];
		if (email) {
			return `text=${email}`;
		}
		return `text=${errorText}`;
	},
	enabledSubmitButton: `[role='dialog']:has(input[name='email']:visible) button[type='submit']:not([disabled]):visible, [role='dialog']:has(input[name='email']:visible) [data-testid='login-submit-button']:not([disabled]):visible, [role='dialog']:has(input#code:visible) button[type='submit']:not([disabled]):visible, [role='dialog']:has(input#code:visible) [data-testid='login-submit-button']:not([disabled]):visible, form:has(input[name='email']:visible) button[type='submit']:not([disabled]):visible, form:has(input[data-testid='login-email-input']:visible) [data-testid='login-submit-button']:not([disabled]):visible, form:has(input#code:visible) button[type='submit']:not([disabled]):visible, form:has(input#code:visible) [data-testid='login-submit-button']:not([disabled]):visible`,
	favoriteButton: `(//button[contains(@aria-label,'avorite') or contains(@data-testid,'favorite') or .//*[local-name()='svg']])[1]`,
	favoriteButtonFilled: `(//button[(contains(@aria-pressed,'true') or contains(@class,'active') or contains(@class,'selected') or contains(@data-testid,'favorited')) and (contains(@aria-label,'avorite') or contains(@data-testid,'favorite') or .//*[local-name()='svg'])])[1]`,
	favoriteLoginButton(buttonText: string) {
		return `//*[@role='dialog']//button[contains(normalize-space(),${xpathLiteral(buttonText)})] | //button[contains(normalize-space(),${xpathLiteral(buttonText)})]`;
	},
	favoriteLoginHeading(headingText: string) {
		return `//*[@role='dialog']//*[self::h1 or self::h2][contains(normalize-space(),${xpathLiteral(headingText)})] | //*[self::h1 or self::h2][contains(normalize-space(),${xpathLiteral(headingText)})]`;
	},
	favoriteLoginMessage(messageText: string) {
		return `//*[@role='dialog']//*[contains(normalize-space(),${xpathLiteral(messageText)})] | //*[contains(normalize-space(),${xpathLiteral(messageText)})]`;
	},
	favoriteToast(toastText: string) {
		return `//*[contains(normalize-space(),${xpathLiteral(toastText)})]`;
	},
	invalidConfirmationCodeInput: `//input[@id='code'][@aria-invalid='true']`,
	/** "Log in" call-to-action button in the site header (visible when logged out). */
	logInButton: `(//header//button[normalize-space(.)='Log in' or normalize-space(.)='Log In'])[last()]`,
	/** "Log In" button in the page header. */
	loginButton: `header button:has-text("Log In"):visible, header a:has-text("Log In"):visible, header [data-testid='header-login-button']:visible`,
	/** Login modal dialog, identified by the email input or OTP input. */
	loginModal: `//*[@role='dialog'][.//input[@name='email'] or .//input[@id='code']] | //*[@data-testid='login-modal']`,
	loginModalCloseButton: `//*[@role='dialog'][.//input[@name='email'] or .//input[@id='code']]//button[@aria-label='Close' or @aria-label='close' or @data-testid='dialog-close' or @data-testid='close'] | //*[@role='dialog'][.//input[@name='email'] or .//input[@id='code']]//button[./*[local-name()='svg']]`,
	/** "Log out" item inside the account dropdown menu. */
	logOutOption: `(//a[contains(normalize-space(),'Log Out') or contains(normalize-space(),'Log out')] | //button[contains(normalize-space(),'Log Out') or contains(normalize-space(),'Log out')] | //*[@role='menuitem' and (contains(normalize-space(),'Log Out') or contains(normalize-space(),'Log out'))])[last()]`,
	logoutButton: `(//a[contains(normalize-space(),'Sign Out') or contains(normalize-space(),'Log Out') or contains(normalize-space(),'Log out') or contains(normalize-space(),'Logout')] | //button[contains(normalize-space(),'Sign Out') or contains(normalize-space(),'Log Out') or contains(normalize-space(),'Log out') or contains(normalize-space(),'Logout')] | //*[@role='menuitem' and (contains(normalize-space(),'Sign Out') or contains(normalize-space(),'Log Out') or contains(normalize-space(),'Log out') or contains(normalize-space(),'Logout'))])[last()]`,
	/** Mobile "Log In" button — first match (header may render two). */
	mobileLoginButton: `(//button[normalize-space()='Log In'] | //a[normalize-space()='Log In'])[1]`,
	/** Mobile hamburger toggle to open nav drawer. */
	mobileNavToggle: `//button[@aria-label='Open navigation menu']`,
	myAccountNavLink: `header a:has-text("My Account"):visible, header button:has-text("My Account"):visible, [data-testid='my-account-nav']:visible`,
	myFavoritesMenuItem: `(//a[normalize-space()='My Favorites'] | //button[normalize-space()='My Favorites'])[last()]`,
	myFavoritesPageContent: `//*[contains(normalize-space(),'Favorites')]`,
	myTicketsDropdown: `header a:has-text("My Tickets"):visible, header button:has-text("My Tickets"):visible, [data-testid='my-tickets-nav']:visible`,
	/** "Log out" link on the Order Confirmation page (separate logout location). */
	orderConfirmLogOutButton: `//main//a[normalize-space(.)='Log out' and not(ancestor::header)] | //*[@data-testid='logout-button']`,
	otpValidationError(errorText: string) {
		return `text=${errorText}`;
	},
	popularEventsFavoriteButton: `((//h2[contains(.,'Popular Events')] | //h1[contains(.,'Popular Events')])[1]/following::button[contains(@aria-label,'avorite') or contains(@data-testid,'favorite') or .//*[local-name()='svg']])[1]`,
	requestAccountDeletionButton: `a:has-text("Request Account Deletion"), button:has-text("Request Account Deletion")`,
	topArtistsFavoriteButton: `((//h2[contains(.,'Top Artists')] | //h1[contains(.,'Top Artists')])[1]/following::button[contains(@aria-label,'avorite') or contains(@data-testid,'favorite') or .//*[local-name()='svg']])[1]`,
} as const;

function xpathLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	const parts = value
		.split("'")
		.map((segment) => `'${segment}'`)
		.join(', "\'", ');
	return `concat(${parts})`;
}
