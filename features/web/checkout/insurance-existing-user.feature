@checkout
@e2e
@insurance
@web
Feature: Checkout with insurance option for existing user

	Background:
		Given the user selected a mobile delivery ticket for a USA event
		And the user completed authentication using an existing account
		And the user is on the checkout page
		And the user chooses "PayPal" payment option

	@automation
	Scenario: Pre-filled first and last name for existing user in insurance modal
		When the user chooses the "Yes, Add Ticket Protection" option
		Then the user sees the "Make My Purchase Reimbursable" modal
		And the fields are pre-populated with the following details:
			| field      |
			| First Name |
			| Last Name  |
