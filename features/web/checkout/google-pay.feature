@checkout
@e2e
@gpay
@payment
@web
Feature: Web Google Pay Checkout

	Background:
		Given the user selected a mobile delivery ticket
		And the user completed authentication
		And the user is on the checkout page

	@automation
	@smoke
	Scenario: Google Pay payment option renders within 1 second on web app
		Then the user sees the Google Pay payment option within 1000 milliseconds

	@automation
	@mobile-web
	Scenario: Google Pay button remains sticky on mobile browser
		Given the user sees the Google Pay payment option as an available payment method
		When the user activates Google Pay
		And the user scrolls down the page
		Then the "Buy with G Pay" button sticks to the bottom of the viewport

	@automation
	@smoke
	Scenario: Google Pay Express Checkout button becomes visible after activation
		Given the user sees the Google Pay payment option as an available payment method
		When the user activates Google Pay
		Then the user sees the Google Pay Express Checkout button

	@manual
	@smoke
	Scenario: Complete checkout with Google Pay payment option
		When the user chooses the Google Pay payment option
		And the user sees the "Google Pay Sign In" modal
		And the user logs in with valid Google Account credentials:
			"""
			email or phone
			password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		And the "Google Pay" modal closes
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		Then the user sees the "Order Confirmation" page

	@manual
	Scenario: User cancels Google Pay payment flow on web app
		When the user chooses the Google Pay payment option
		And the user sees the "Google Pay Sign In" modal
		And the user logs in with valid Google Account credentials:
			"""
			email or phone
			password
			"""
		And the user cancels the payment in the "Google Pay" modal
		Then the "Google Pay" modal closes
		And the user sees the "Checkout" page

	@manual
	Scenario Outline: User authorizes Google Pay with invalid credentials on web app
		When the user chooses the Google Pay payment option
		And the user sees the "Google Pay Sign In" modal
		And the user logs in with invalid Google Account credentials "<email_or_phone>" "<password>"
		Then the inline error message "<expected_error_message>" is visible within 750 milliseconds

		Examples:
			| email_or_phone         | password         | expected_error_message                                         |
			| invalid.user@gmail.com |                  | Couldn't find your Google Account                              |
			| valid.user@gmail.com   | invalid password | Wrong password. Try again or click Forgot password to reset it |

	@manual
	Scenario: Display card expiry message on web app
		Given the user added an expired card to Google Pay
		When the user chooses the Google Pay payment option
		And the user sees the "Google Pay Sign In" modal
		And the user logs in with invalid Google Account credentials:
			"""
			email or phone
			password
			"""
		Then the user sees an "Update Expiration Date" message

	@manual
	Scenario: Google Pay payment fails due to a network error on web app
		Given the network connection is unavailable
		When the user chooses the Google Pay payment option
		And the user sees the "Google Pay Sign In" modal
		And the user logs in with valid Google Account credentials:
			"""
			email or phone
			password
			"""
		Then the user sees an error message:
			"""
			There was an error processing your order. Please try again.
			"""

	@manual
	Scenario: Retry Google Pay after expired card failure
		Given the user earlier saw an "Update Expiration Date" message
		And the user updates the card Expiration Date in Google Pay
		When the user chooses the Google Pay payment option
		And the user sees the "Google Pay Sign In" modal
		And the user logs in with valid Google Account credentials:
			"""
			email or phone
			password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		Then the user no longer sees the "Update Expiration Date" message
		And the "Google Pay" modal closes
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		And the user sees the "Order Confirmation" page

	@manual
	Scenario: Retry Google Pay after network failure
		Given the user earlier saw a network error message after payment attempt
		And the network connection becomes available
		When the user chooses the Google Pay payment option
		And the user sees the "Google Pay Sign In" modal
		And the user logs in with valid Google Account credentials:
			"""
			email or phone
			password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		Then the user no longer sees the previous network error message:
			"""
			There was an error processing your order. Please try again.
			"""
		And the "Google Pay" modal closes
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		And the user sees the "Order Confirmation" page

	@manual
	Scenario: Retry after canceling previous Google Pay attempt
		Given the user earlier canceled the Google Pay payment flow
		When the user chooses the Google Pay payment option
		And the user sees the "Google Pay Sign In" modal
		And the user logs in with valid Google Account credentials:
			"""
			email or phone
			password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		And the "Google Pay" modal closes
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		Then the user sees the "Order Confirmation" page
