@account
@auth
@e2e
@native
Feature: Account Registration via Sell tab

	Background:
		Given the user opens the native the app app
		And the user isn't authenticated
		And the user is on the Sell tab

	@automation
	@smoke
	Scenario: Sign up from Sell tab
		When the user chooses the "Add Tickets" button
		And the "Log In" screen becomes visible within 1500 ms
		And the user enters a new email address
		And the user chooses the "Continue" authentication button
		Then the "Sell" screen becomes visible within 2000 ms
		And the "Add Tickets" button becomes visible within 2000 ms

	@automation
	Scenario: Show error for invalid email on sign up from Sell tab
		When the user chooses the "Add Tickets" button
		And the "Log In" screen becomes visible within 1500 ms
		And the user enters an invalid email address
		And the user chooses the "Continue" authentication button
		Then the invalid email error becomes visible within 1000 ms
