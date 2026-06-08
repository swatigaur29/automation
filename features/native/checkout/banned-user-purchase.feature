@checkout
@e2e
@native
@payment
Feature: Native Banned User Purchase Rejection

	Background:
		Given the user opens the the app app
		And customer user tooling marks the account banned
		And the test customer completes authentication
		And the test customer reaches checkout for an available listing

	@automation
	@smoke
	Scenario: Checkout rejects banned user purchase
		When the user submits the purchase
		Then the purchase rejection message appears within 5000 ms
		And the user remains on the checkout screen within 5000 ms
		And the Order Confirmation screen doesn't appear
		And the attempted purchase creates no receipt
		And no ticket appears in My Tickets for the attempted purchase

	@automation
	Scenario: Banned user returns to checkout after rejection
		Given the user sees the purchase rejection message
		When the user dismisses the purchase rejection message
		Then the checkout screen appears within 5000 ms
		And the selected listing remains in the checkout summary
		And the payment method remains editable

	@automation
	Scenario: Banned user exits checkout after rejection
		Given the user sees the purchase rejection message
		When the user exits the checkout screen
		Then the event details screen appears within 5000 ms
		And no order appears in My Tickets for the attempted purchase
