@e2e
@checkout
@web
Feature: Web order confirmation

	@automation
	@smoke
	Scenario: The user opens order confirmation from My Tickets
		Given the user completed checkout for a mobile delivery ticket
		And the user is on the My Tickets page
		When the user opens the upcoming order for the recorded event
		Then the user is on the Order Confirmation route for the transaction
		And the user sees the Order Confirmation page within 10000 ms
		And the user sees the event name on the order confirmation page
		And the user sees the venue name on the order confirmation page
		And the user sees the order total on the order confirmation page

	@automation
	@smoke
	Scenario: The user sees a completed checkout confirmation
		Given the user completed checkout for a mobile delivery ticket
		When the user arrives on the Order Confirmation page
		Then the user sees the purchase confirmation message
		And the user sees the order number
		And the user sees the ticket quantity and seat details
		And the user sees the delivery method
		And the user sees the payment summary
		And the user sees the order total

	@automation
	Scenario: The order total matches the checkout total
		Given the user records the checkout total before placing an order
		And the user completes checkout for that ticket
		When the user arrives on the Order Confirmation page
		Then the user sees that the order confirmation total matches the recorded checkout total
		And the user sees that the subtotal, fees, and discounts reconcile to the order total

	@automation
	Scenario: The payment summary reflects the selected payment method
		Given the user selected a saved credit card at checkout
		And the user completed checkout for a mobile delivery ticket
		When the user arrives on the Order Confirmation page
		Then the user sees the payment summary showing the saved credit card brand
		And the user sees the payment summary showing the saved credit card last four digits
		And the user sees that the payment summary doesn't expose the full card number

	@automation
	Scenario: The delivery details match the purchased ticket
		Given the user records the selected mobile delivery ticket details
		And the user completes checkout for that ticket
		When the user arrives on the Order Confirmation page
		Then the user sees the order confirmation showing the same event name
		And the user sees the order confirmation showing the same ticket quantity
		And the user sees the order confirmation showing the same section and row
		And the user sees the order confirmation showing mobile delivery instructions

	@automation
	Scenario: The user returns to My Tickets from order confirmation
		Given the user is on the Order Confirmation page for an upcoming order
		When the user chooses the My Tickets navigation link
		Then the user sees the My Tickets page within 5 seconds
		And the user sees the purchased event in the Upcoming tab

	@automation
	Scenario: The user sees an unavailable order message for an invalid transaction
		Given the user completes authentication
		When the user opens an Order Confirmation URL for an unavailable transaction
		Then the user sees an unavailable order message
		And the user sees the "Return to My Tickets" action on the unavailable order page

	@automation
	Scenario: The user returns to discovery from an unavailable order
		Given the user completes authentication
		And the user opens an Order Confirmation URL for an unavailable transaction
		When the user chooses the Discover Events action
		Then the user is on the Discover page route
		And the user sees the Discover page within 10000 ms
