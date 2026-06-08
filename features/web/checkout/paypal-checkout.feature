@checkout
@e2e
@paypal
@web
Feature: PayPal Checkout

	Background:
		Given the user chooses mobile tickets
		And the user completes authentication
		And the user is on the checkout page
		And the PayPal payment option is visible as an available payment method

	@automation
	@smoke
	Scenario: PayPal payment option renders within 1000 ms
		Then the user sees the PayPal payment option within 1000 ms

    @automation
    @smoke
    Scenario: Render PayPal text on the "Place Order" button
        When the user chooses the PayPal payment option
        Then the user sees the "Place Order" button text change to "Pay with PayPal"

	@automation
	@mobile-web
	Scenario: PayPal button remains sticky on mobile browser
		When the user chooses the PayPal payment option
		And the user scrolls down the page
		Then the user sees the "Pay with PayPal" button fixed to the bottom of the viewport while scrolling

	@automation
	@smoke
	Scenario: Complete checkout with the PayPal payment option
		When the user chooses the PayPal payment option
		And the user sees the PayPal modal
		And the user provides valid PayPal credentials
			| Email                    | Password   |
			| PayPal-buyer@example.com | qDyUj7fcK* |
		And the user authorizes the payment in the PayPal modal
		Then the user sees the order confirmation page within 60000 ms

	@automation
	Scenario: User cancels the PayPal payment flow
		When the user chooses the PayPal payment option
		And the user sees the PayPal modal
		And the user provides valid PayPal credentials
			| Email             	   | Password    |
			| PayPal-buyer@example.com | qDyUj7fcK*  |
		And the user cancels the payment in the PayPal modal
		Then the user returns from PayPal to the checkout page
		And the user sees the PayPal payment option still visible

	@manual
	Scenario: PayPal payment fails due to a network error
		When the user chooses the PayPal payment option
		And the user sees the PayPal modal
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the network connection becomes unavailable
		And the user authorizes the payment in the PayPal modal
		Then the user sees an error message:
			"""
			Things don't appear to be working at the moment.
			"""
	@automation
	Scenario: PayPal payment fails due to invalid credentials
		When the user chooses the PayPal payment option
		And the user sees the PayPal modal
		And the user provides invalid PayPal credentials
			| Email             	   | Password   |
			| PayPal-buyer@example.com | 728937 |
		Then the user sees an error message:
			"""
			Some of your info didn't match. Try again, change the email address, or get help if you forgot your password.
			"""

	@automation
	Scenario: Retry after canceling the previous PayPal payment attempt
		Given the user previously canceled a PayPal payment flow
		When the user chooses the PayPal payment option
		And the user sees the PayPal modal
		And the user provides valid PayPal credentials
			| Email             	   | Password      |
			| PayPal-buyer@example.com | qDyUj7fcK*    |
		And the user authorizes the payment in the PayPal modal
		Then the user sees the order confirmation page within 60000 ms

	@manual
	Scenario: Retry PayPal payment option after a network failure
		Given the user previously saw a network error message after payment attempt
		And the network connection becomes available
		When the user chooses the PayPal payment option
		And the user sees the PayPal modal
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user authorizes the payment in the PayPal modal
		Then the user sees the order confirmation page within 60000 ms

	@automation
	@smoke
	Scenario: Show fallback overlay when user switches back to checkout tab without completing PayPal payment
		When the user chooses the PayPal payment option
		And the user sees the PayPal modal
		And the user switches back to the original checkout tab without completing the payment
		Then the user sees a semi-transparent overlay on the checkout page
		And the overlay shows the message:
		 	"""
		 	Don't see the secure PayPal browser? We'll help you re-launch the window to complete your purchase
		 	"""
	    And a "Click to Continue" button is visible
		And the user presses the "Click to Continue" button
		 And the PayPal login modal re-launches
		And the user provides valid PayPal credentials
			| Email             	   | Password      |
			| PayPal-buyer@example.com | qDyUj7fcK*    |
		And the user authorizes the payment in the PayPal modal
		And the user sees the order confirmation page within 60000 ms
