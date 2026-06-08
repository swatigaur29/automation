@checkout
@e2e
@payment
@stored-card
@web
Feature: Stored Card Selection

	Background:
		Given the user selected tickets
		And the user authenticates on the checkout page with email "qa+21020721@example.com"
		And the user is a returning customer with one or more stored credit cards
		And the user is on the checkout page

	@automation
	@smoke
	Scenario: Stored credit card options load within 1 second
		Then all stored credit card options appear within 1000 ms

	@automation
	@smoke
	Scenario: Web default payment method selection
		Then the user sees the previously used stored credit card appears as the default payment method

	@automation
	@smoke
	Scenario: Web chooses a different stored credit card
		When the user chooses another stored credit card from the stored credit cards
		Then the newly selected stored credit card shows a visual tick mark
		And the "Place Order" button is active

	@automation
	Scenario: Web expired stored credit card isn't selectable
		Given the user owns an expired stored credit card
		When the user tries to choose the expired stored credit card
		Then the expired stored credit card appears grayed out
		And the expired stored credit card shows a disabled appearance

	@manual
	Scenario: No stored credit cards are available
		Given the user doesn't have any stored credit cards vaulted in the account
		Then no stored credit cards are visible on the checkout page

	@automation
	@smoke
	Scenario: User removes the previously used stored credit card
		Given the user sees the previously used stored credit card in the payment options
		When the user removes the most recently used stored credit card
		Then no payment method appears selected in the payment section
		And the removed stored credit card no longer appears in the stored credit cards list
