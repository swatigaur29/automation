@checkout
@e2e
@native
@payment
Feature: Native Venmo Checkout

	Background:
		Given the user selected a mobile delivery ticket

	@automation
	@ios
	Scenario Outline: Venmo payment option renders on supported iOS checkout
		Given the native user is on an iOS platform device
		And the native user is <auth_state>
		When the user presses on the "Payment" section
		Then the native user sees the "Payment Method" modal within 1000 ms
		And the native user sees the Venmo payment option within 1000 ms

		Examples:
			| auth_state      |
			| logged in       |
			| logged out      |

	@automation
	@ios
	Scenario: New install logged-out payment row includes supported provider options
		Given the native user starts from a fresh install
		And the native user is on an iOS platform device
		And the native user remains logged out
		When the user presses on the "Payment" section
		Then the native user sees the "Payment Method" modal within 1000 ms
		And the native user sees the Affirm payment option within 1000 ms
		And the native user sees the PayPal payment option within 1000 ms
		And the native user sees the Venmo payment option within 1000 ms

	@automation
	@ios
	Scenario Outline: Render Venmo text on submit action
		Given the native user is on an iOS platform device
		And the native user is <auth_state>
		When the user presses on the "Payment" section
		And the user chooses the Venmo payment option
		Then the native user sees the submit button text change to "Pay with Venmo"

		Examples:
			| auth_state      |
			| logged in       |
			| logged out      |

	@automation
	@ios
	@smoke
	Scenario: New user completes checkout with Venmo payment option
		Given the native user is on an iOS platform device
		When the user presses on the "Payment" section
		And the user chooses the Venmo payment option
		And the native user presses on "Pay with Venmo" button
		And the native user sees the Venmo provider modal within 2000 ms
		And the native user authorizes the payment in the "Venmo" modal
		And the native user returns to the the app app
		And the native user submits contact details if prompted
		Then the native Venmo checkout shows the "Order Confirmation" page within 1000 ms

	@automation
	@ios
	@smoke
	Scenario: Existing user completes checkout with Venmo payment option
		Given the user completed authentication
		And the native user is on an iOS platform device
		When the user presses on the "Payment" section
		And the user chooses the Venmo payment option
		And the native user presses on "Pay with Venmo" button
		And the native user sees the Venmo provider modal within 2000 ms
		And the native user authorizes the payment in the "Venmo" modal
		And the native user returns to the the app app
		Then the native Venmo checkout shows the "Order Confirmation" page within 1000 ms

	@automation
	@ios
	Scenario Outline: User cancels Venmo payment flow
		Given the native user is on an iOS platform device
		And the native user is <auth_state>
		When the user presses on the "Payment" section
		And the user chooses the Venmo payment option
		And the native user presses on "Pay with Venmo" button
		And the native user sees the Venmo provider modal within 2000 ms
		And the native user cancels the payment in the "Venmo" modal
		Then the native user sees the "Venmo" modal close within 1000 ms
		And the native Venmo checkout shows the "Checkout" page within 1000 ms

		Examples:
			| auth_state      |
			| logged in       |
			| logged out      |

	@automation
	@ios
	Scenario: New user retries Venmo after canceling a previous attempt
		Given the native user is on an iOS platform device
		And the native user canceled a previous Venmo payment flow
		When the user presses on the "Payment" section
		And the user chooses the Venmo payment option
		And the native user presses on "Pay with Venmo" button
		And the native user sees the Venmo provider modal within 2000 ms
		And the native user authorizes the payment in the "Venmo" modal
		And the native user returns to the the app app
		And the native user submits contact details if prompted
		Then the native Venmo checkout shows the "Order Confirmation" page within 1000 ms

	@automation
	Scenario Outline: Venmo payment option doesn't appear on unsupported native platforms
		Given the native user is on <platform> platform device
		And the device doesn't support Venmo payments
		When the user presses on the "Payment" section
		Then the native user sees the "Payment Method" modal within 1000 ms
		And the native user doesn't see the Venmo payment option
		And the native user sees other available payment methods

		@android
		Examples:
			| platform |
			| Android  |

		@ios
		@manual
		Examples:
			| platform |
			| iOS      |

	@manual
	@ios
	Scenario Outline: Venmo payment fails when the provider becomes unavailable
		Given the native user is on an iOS platform device
		And the native user is <auth_state>
		When the user presses on the "Payment" section
		And the user chooses the Venmo payment option
		And the native user presses on "Pay with Venmo" button
		And the native user sees the Venmo provider modal within 2000 ms
		And the Venmo provider becomes unavailable
		Then the native user sees a recoverable checkout error message
		And the native Venmo checkout shows the "Checkout" page within 1000 ms
		And the native user sees the Venmo payment option within 1000 ms

		Examples:
			| auth_state      |
			| logged in       |
			| logged out      |
