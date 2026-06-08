@checkout
@e2e
@payment
@web
@apple-pay
Feature: Web Apple Pay Checkout

	Background:
		Given the user selected a mobile delivery ticket
		And the user completed authentication
		And the web checkout page is ready
		And the checkout page includes the Apple Pay option as an available payment method

	@automation
	Scenario: The Apple Pay option renders within 1000 ms
		Then the user sees the Apple Pay option within 1000 ms

	@automation
	Scenario: Render the Apple Pay text on "Place Order" button
		When the user chooses the Apple Pay option
		Then the user sees the "Place Order" button text changes to "Buy with Apple Pay"

	@automation
	@mobile-web
		Scenario: The Apple Pay button remains sticky on mobile browser
		When the user chooses the Apple Pay option
		And the user scrolls down the checkout page
		Then the user sees the "Buy with Apple Pay" button remain sticky

	@manual
	@smoke
	Scenario: Complete checkout with the Apple Pay option
		When the user chooses the Apple Pay option
		And the user presses the "Buy with Apple Pay" button on checkout page
		And the user authorizes the payment via biometrics or passcode
		Then the user sees the order confirmation page

	@manual
	Scenario: The user cancels Apple Pay modal before authorizing the payment
		When the user chooses the Apple Pay option
		And the user presses the "Buy with Apple Pay" button on checkout page
		And the user cancels the Apple Pay modal
		Then the user remains on the checkout page
		And the Apple Pay option remains selected

	@manual
	Scenario: Retry after canceling the Apple Pay payment attempt
		When the user chooses the Apple Pay option
		And the user presses the "Buy with Apple Pay" button on the checkout page
		And the user cancels the Apple Pay modal
		And the user chooses the Apple Pay option
		And the user authorizes the payment via biometrics or passcode
		Then the user sees the order confirmation page

	@manual
	Scenario: Apple Pay declines the payment due to an expired card
		When the user chooses the Apple Pay option
		And the user presses the "Buy with Apple Pay" button on checkout page
		And the user authorizes the payment via biometrics or passcode
		And the card issuer rejects the payment
		Then the user sees the message within 1000 ms
			"""
			Your payment didn't go through. Please try another card.
			"""
		And the user remains on the checkout page
		And the user sees the Apple Pay option selected

	@manual
	Scenario: Apple Pay payment fails due to a network error
		When the user chooses the Apple Pay option
		And the user presses the "Buy with Apple Pay" button on checkout page
		And the user authorizes the payment via biometrics or passcode
		And the user disables the network connection
		And the payment gateway returns an error
		Then the user sees the message "Unable to complete your payment. Try again after restoring your connection." within 1000 ms
		And the user stays on the checkout page
		And the Apple Pay option is visible
		And the user sees the Apple Pay option selected

	@manual
	Scenario: Retry Apple Pay option after network failure
		Given the user saw a network error message after payment attempt
		And the network connection becomes available
		When the user chooses the Apple Pay option
		And the user presses the "pay with Apple Pay" button on checkout page
		And the user authorizes the payment via biometrics or passcode
		Then the user sees the order confirmation page
