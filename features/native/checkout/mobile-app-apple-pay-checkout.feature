@checkout
@e2e
@apple-pay
@native
@payment
Feature: Native Apple Pay Checkout

	@automation
	Scenario Outline: Apple Pay payment option renders within 1 second
		Given the native Apple Pay checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen
		And the native user is on an Apple Pay enabled iOS device
		When the native user opens the payment method selection
		Then the native user sees the Payment Method modal within 1000 ms
		And the native user sees the Apple Pay payment option within 1000 ms

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	# deterministic-gap: Full payment-method ordering depends on adjacent native payment selector coverage for Google Pay, PayPal, and Affirm.
	Scenario: Apple Pay appears first in the native payment method ordering
		Given the user is on the "Checkout" page
		And the user is on an Apple Pay enabled iOS device
		When the user presses the "Payment" section
		Then the payment methods appear in the following order: Apple Pay, Google Pay, PayPal, Affirm

	@automation
	Scenario Outline: Render Apple Pay text on native checkout submit button
		Given the native Apple Pay checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen
		And the native user is on an Apple Pay enabled iOS device
		When the native user opens the payment method selection
		And the native user sees the Apple Pay payment option selected by default
		And the native user closes the Payment Method modal
		Then the native checkout submit button text is "Buy with Apple Pay"

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	# deterministic-gap: Apple Pay sheet auth and real order placement need Wallet/passcode/provider control outside this repo.
	@manual
	@smoke
	Scenario: New User Completes checkout with Apple Pay payment option
		Given the user is on the "Checkout" page
		And the user is on an Apple Pay enabled iOS device
		When the user presses the "Payment" section
		And the user sees the Apple Pay payment option appears selected by default
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via passcode
		And the user sees the "Almost Finished" page
		And the user provides details:
			"""
			email address:
			Phone Number:
			"""
		And the user presses the submit button
		Then the user sees the "Order Confirmation" page within 1000 ms

	# deterministic-gap: Apple Pay sheet auth and real order placement need Wallet/passcode/provider control outside this repo.
	@manual
	@smoke
	Scenario: Existing User Completes checkout with Apple Pay payment option
		Given the user completed authentication
		And the user is on an Apple Pay enabled iOS device
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via passcode
		Then the user sees the "Order Confirmation" page within 1000 ms

	# deterministic-gap: Apple Pay cancellation is inside the system payment sheet, which Appium can't drive deterministically here.
	@manual
	Scenario Outline: User cancels Apple Pay payment flow
		Given the user is on an Apple Pay enabled iOS device
		And the user is <auth_state>
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user cancels the Apple Pay modal
		Then the user no longer sees the Apple Pay modal
		And the user sees the "Checkout" page within 1000 ms
		And the Apple Pay option remains selectable

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	# deterministic-gap: Retry requires deterministic Apple Pay sheet cancellation and passcode authorization control.
	@manual
	Scenario: New User Retry after canceling previous Apple Pay attempt
		Given the user is on an Apple Pay enabled iOS device
		And the user canceled a previous Apple Pay payment flow
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via passcode
		And the user sees the "Almost Finished" page
		And the user provides details:
			"""
			email address:
			Phone Number:
			"""
		And the user presses the submit button
		Then the user sees the "Order Confirmation" page within 1000 ms

	# deterministic-gap: Retry requires deterministic Apple Pay sheet cancellation and passcode authorization control.
	@manual
	Scenario: Existing User Retry after canceling previous Apple Pay attempt
		Given the user completed authentication
		And the user is on an Apple Pay enabled iOS device
		And the user canceled a previous Apple Pay payment flow
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via passcode
		Then the user sees the "Order Confirmation" page within 1000 ms

	# deterministic-gap: Wallet setup state is device-level state not controlled by this repo.
	@manual
	Scenario: Apple Pay payment isn't configured on device
		Given the existing user is on an Apple Pay enabled iOS device
		And the device doesn't have Apple Pay configured
		When the user presses the "Payment" section
		Then the user doesn't see the Apple Pay payment option
		And the user sees other available payment methods

	# deterministic-gap: App switching during the Apple Pay sheet requires system-sheet lifecycle control unavailable here.
	@manual
	Scenario: Handle app switching during Apple Pay payment flow
		Given the existing user is on an Apple Pay enabled iOS device
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user switches to background
		And the user returns to the GT app
		And the user continues the Apple Pay payment flow from where it left off
		And the user authorizes the payment via passcode
		And the user sees the "Order Confirmation" page within 1000 ms

	# deterministic-gap: Expired-card issuer rejection requires provider/card state control unavailable here.
	@manual
	Scenario: Apple Pay payment fails due to expired card
		Given the existing user is on an Apple Pay enabled iOS device
		And the Apple Pay account includes an expired card
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via passcode
		And the card issuer rejects the payment due to expired card
		Then the user sees an error modal with message:
			"""
			Your payment didn't go through. Please try another card.
			"""
		And the user stays on the checkout page
		And the Apple Pay option is selectable

	# deterministic-gap: Insufficient-funds issuer rejection requires provider/card state control unavailable here.
	@manual
	Scenario: Apple Pay payment fails due to insufficient funds
		Given the existing user is on an Apple Pay enabled iOS device
		And insufficient funds exist in the vaulted debit card
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via passcode
		And the card issuer rejects the payment due to insufficient funds
		Then the user sees an error modal with message:
			"""
			Your payment didn't go through. Please try another card.
			"""
		And the user stays on the checkout page
		And the Apple Pay option is selectable

	@manual
	Scenario Outline: Apple Pay payment fails due to a network error on mobile
		# deterministic-gap: Network interruption during Apple Pay authorization requires device/provider control outside this repo.
		Given the user is on an Apple Pay enabled iOS device
		And the user is <auth_state>
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user manually disables the internet connection
		And the user authorizes the payment via passcode
		Then the user sees an error modal with message:
			"""
			Unable to complete your payment. Try again after restoring your connection.
			"""
		And the user stays on the checkout page
		And the Apple Pay option is visible
		And the Apple Pay option is selectable

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	Scenario: New User Retry Apple Pay after network failure
		# deterministic-gap: Retry depends on a prior Apple Pay network failure produced outside deterministic repo control.
		Given the user is on an Apple Pay enabled iOS device
		And the user saw a network error message after a payment attempt before
		And the network connection becomes available
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via passcode
		And the error modal with message is no longer visible:
			"""
			Unable to complete your payment. Try again after restoring your connection.
			"""
		And the user sees the "Almost Finished" page
		And the user provides details:
			"""
			email address:
			Phone Number:
			"""
		And the user presses the submit button
		Then the user sees the "Order Confirmation" page within 1000 ms

	@manual
	Scenario: Existing User Retry Apple Pay after network failure
		# deterministic-gap: Retry depends on a prior Apple Pay network failure produced outside deterministic repo control.
		Given the user completed authentication
		And the user is on an Apple Pay enabled iOS device
		And the user saw a network error message after payment attempt before
		And the network connection becomes available
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via passcode
		And the error modal with message is no longer visible:
			"""
			Unable to complete your payment. Try again after restoring your connection.
			"""
		Then the user sees the "Order Confirmation" page within 1000 ms

	# deterministic-gap: Passcode authorization occurs in the system Apple Pay sheet, not the app automation surface.
	@manual
	Scenario: Apple Pay with passcode authentication
		Given the user is on an Apple Pay enabled iOS device
		And the device supports passcode
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via passcode
		Then the user sees the "Order Confirmation" page within 1000 ms

	@manual
	Scenario Outline: Apple Pay with biometric authentication
		# deterministic-gap: Biometric authorization occurs in the system Apple Pay sheet, not the app automation surface.
		Given the user is on an Apple Pay enabled iOS device
		And the device supports <auth_method>
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via <auth_method>
		Then the user sees the "Order Confirmation" page within 1000 ms

		Examples:
			| auth_method |
			| Face ID     |
			| Touch ID    |

	# deterministic-gap: Selecting Wallet cards requires controlled Wallet card inventory outside this repo.
	@manual
	Scenario: Apple Pay payment with different cards available
		Given the existing user is on an Apple Pay enabled iOS device
		And Apple Pay includes different cards
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user chooses a different card from the available options
		And the user authorizes the payment via passcode
		Then the user sees the "Order Confirmation" page within 1000 ms

	# deterministic-gap: Selecting Wallet billing addresses requires controlled Wallet address inventory outside this repo.
	@manual
	Scenario: Apple Pay payment with billing address selection
		Given the existing user is on an Apple Pay enabled iOS device
		And Apple Pay includes different billing addresses
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user chooses a different billing address from the available options
		And the user authorizes the payment via passcode
		Then the user sees the "Order Confirmation" page within 1000 ms

	# deterministic-gap: Android absence depends on platform/device matrix coverage rather than iOS Apple Pay checkout automation.
	@manual
	Scenario: Apple Pay payment option not available on Android devices
		Given the user is on an Android-powered device
		When the user presses the "Payment" section
		Then the user doesn't see the Apple Pay payment option
		And the user sees other available payment methods

	@manual
	Scenario Outline: Apple Pay payment option not available on unsupported devices
		# deterministic-gap: Unsupported device and OS combinations require external device provisioning.
		Given the user is on <device_condition>
		When the user presses the "Payment" section
		Then the user doesn't see the Apple Pay payment option

		Examples:
			| device_condition                             |
			| an iOS device with version below iOS 8.1     |
			| an iOS device that doesn't support Apple Pay |

	# deterministic-gap: Wallet add-card prompts require no-card Wallet state controlled outside this repo.
	@manual
	Scenario: Apple Pay payment prompts to add card when none configured
		Given the existing user is on an Apple Pay enabled iOS device
		And Apple Pay includes no cards
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		Then the user sees a prompt to add a card to Apple Pay
		And the user sees buttons to add a card or cancel the payment

	@manual
	Scenario Outline: Apple Pay authentication fails
		# deterministic-gap: Failed system auth paths require biometric/passcode failure control outside this repo.
		Given the user is on an Apple Pay enabled iOS device
		And the device supports <auth_method>
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user <auth_failure_action>
		Then the user sees an error message:
			"""
			<error_message>
			"""
		And the user stays on the Apple Pay modal

		Examples:
			| auth_method | auth_failure_action           | error_message                            |
			| Face ID     | fails Face ID authentication  | Authentication failed. Please try again. |
			| Touch ID    | fails Touch ID authentication | Authentication failed. Please try again. |
			| passcode    | enters incorrect passcode     | Incorrect passcode. Please try again.    |

	# deterministic-gap: Blocked-card issuer rejection requires provider/card state control unavailable here.
	@manual
	Scenario: Apple Pay payment fails due to blocked card
		Given the existing user is on an Apple Pay enabled iOS device
		And the Apple Pay account includes a blocked card
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		And the user authorizes the payment via passcode
		And the issuer blocks the card
		Then the user sees an error modal with message:
			"""
			The issuer blocked your card. Please contact your bank or use a different payment method.
			"""
		And the user stays on the checkout page
		And the Apple Pay option is selectable

	# deterministic-gap: Apple Pay half-sheet internals and payment summary rows are system UI outside deterministic app selectors.
	@manual
	Scenario Outline: Apple Pay half sheet and payment summary details after user performs a specific action
		Given the user is on an Apple Pay enabled iOS device
		And the user is <auth_state>
		And the user is on the "Checkout" page
		And the user <user_action>
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		Then the user sees the total amount displayed on the Apple Pay half sheet matches the checkout total
		And the amount format is in USD with two decimal places
		And the user views the "Payment Summary" screen
		And the user sees the following payment details correctly displayed:
			| Field            | Expected Behavior/Validation                                       |
			| Subtotal         | Matches item subtotal on checkout                                  |
			| Fees             | Matches fees calculated on checkout                                |
			| Tax              | Matches tax displayed on checkout (if applicable)                  |
			| XCover Insurance | Displayed when user added XCover                                   |
			| Promo            | Displayed and subtracted when promo applied                        |
			| Credit           | Displayed and subtracted when account credit used                  |
			| Total            | Matches final total displayed on checkout and Apple Pay half sheet |
		And all monetary values display in USD with two decimal places

		Examples:
			| auth_state      | user_action                             | Expected Payment Summary Fields                        |
			| authenticated   | applies a promo code                    | Subtotal, Fees, Tax (if applicable), Promo (-), Total  |
			| authenticated   | applies account credit                  | Subtotal, Fees, Tax (if applicable), Credit (-), Total |
			| authenticated   | adds XCover protection to their tickets | Subtotal, Fees, Tax (if applicable), XCover (+), Total |
			| unauthenticated | applies a promo code                    | Subtotal, Fees, Tax (if applicable), Promo (-), Total  |
			| unauthenticated | applies account credit                  | Subtotal, Fees, Tax (if applicable), Credit (-), Total |
			| unauthenticated | adds XCover protection to their tickets | Subtotal, Fees, Tax (if applicable), XCover (+), Total |

	# deterministic-gap: Apple Cash balance state and half-sheet warnings require Wallet balance control outside this repo.
	@manual
	Scenario: Apple Pay half sheet shows "Insufficient Balance" when Apple Cash balance is under $50
		Given the existing user is on an Apple Pay enabled iOS device
		And the Apple Pay account uses Apple Cash as the default payment method
		And the Apple Cash balance is less than $50
		And the checkout total is greater than the Apple Cash balance
		When the user presses the "Payment" section
		And the user chooses the Apple Pay payment option
		And the user presses "Buy with Apple Pay" button
		And the user sees the "Apple Pay" modal within 2000 ms
		Then the user sees the "Insufficient Balance" message on the Apple Pay half sheet
		And the Apple Cash card shows a red "Insufficient Balance" warning
		And the user sees options to choose "Other Cards & Pay Later Options"
		And the user stays on the Apple Pay modal
