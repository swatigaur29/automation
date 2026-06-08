@account
@auth
@e2e
@native
Feature: Account Registration via Tickets tab

	Background:
		Given the user opens the native the app app
		And the user isn't authenticated
		And the user is on the Tickets tab

	@automation
	@smoke
	Scenario: Sign up from Tickets tab
		When the user chooses the "Log In" authentication button
		And the user enters a new email address
		And the user chooses the "Continue" authentication button
		Then the "Tickets" screen becomes visible within 2000 ms
		And the "Discover Events" button becomes visible within 2000 ms
		And the user chooses the "Discover Events" call-to-action button
		And the Discover page appears within 1000 ms

	@automation
	Scenario: Show error for invalid email on sign up from Tickets tab
		When the user chooses the "Log In" authentication button
		And the user enters an invalid email address
		And the user chooses the "Continue" authentication button
		Then the invalid email error becomes visible within 1000 ms
