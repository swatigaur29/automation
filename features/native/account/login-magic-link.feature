@account
@auth
@e2e
@native
Feature: Account login via magic link
	Background:
		Given the user opens the the app app
		And the user isn't authenticated
	@automation
	@smoke
	Scenario: Login with a magic link from Profile tab
		Given the user is on the Profile tab
		When the user presses the "Hello Log In" button
		And the user enters a registered email address without a phone number
		And the user presses the "Continue" button
		And the email sent modal becomes visible within 2000 ms
		And the user presses the "OKAY" button
		And the user opens the magic link from the inbox
		Then the user becomes authenticated within 3000 ms
	@automation
	Scenario: Login with a magic link from Sell tab
		Given the user is on the Sell tab
		When the user presses the "Add Tickets" button
		And the "Log In" screen becomes visible within 2000 ms
		And the user enters a registered email address without a phone number
		And the user presses the "Continue" button
		And the email sent modal becomes visible within 2000 ms
		And the user presses the "OKAY" button
		And the user opens the magic link from the inbox
		Then the user becomes authenticated within 3000 ms
	@automation
	Scenario: Login with a magic link from Tickets tab
		Given the user is on the Tickets tab
		When the user presses the "Log In" button
		And the user enters a registered email address without a phone number
		And the user presses the "Continue" button
		And the email sent modal becomes visible within 2000 ms
		And the user presses the "OKAY" button
		And the user opens the magic link from the inbox
		Then the user becomes authenticated within 3000 ms
	@automation
	Scenario: Login with a magic link via "Try another way"
		Given the user is on the Profile tab
		When the user presses the "Hello Log In" button
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the user presses the "Try another way" link
		And the email sent modal becomes visible within 2000 ms
		And the user presses the "OKAY" button
		And the user opens the magic link from the inbox
		Then the user becomes authenticated within 3000 ms
	@automation
	Scenario: Continue button doesn't activate for malformed email on magic link login
		Given the user is on the Profile tab
		When the user presses the "Hello Log In" button
		And the user enters an invalid email address "invalid-email"
		Then the "Continue" button doesn't activate
