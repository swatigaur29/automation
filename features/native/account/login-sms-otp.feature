@account
@auth
@e2e
@native
Feature: Account login via SMS one-time passcode
	Background:
		Given the user opens the the app app
		And the user isn't authenticated
	@automation
	@smoke
	Scenario: Login with SMS OTP from Profile tab
		Given the user is on the Profile tab
		When the user presses the "Hello Log In" button
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the user enters a valid confirmation code
		And the user presses the "Continue" button
		Then the user becomes authenticated within 3000 ms
	@automation
	Scenario: Login with SMS OTP from Sell tab
		Given the user is on the Sell tab
		When the user presses the "Add Tickets" button
		And the "Log In" screen becomes visible within 2000 ms
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the user enters a valid confirmation code
		And the user presses the "Continue" button
		Then the user becomes authenticated within 3000 ms
	@automation
	Scenario: Login with SMS OTP from Tickets tab
		Given the user is on the Tickets tab
		When the user presses the "Log In" button
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the user enters a valid confirmation code
		And the user presses the "Continue" button
		Then the user becomes authenticated within 3000 ms
	@automation
	Scenario: Resend SMS confirmation code
		Given the user is on the Profile tab
		When the user presses the "Hello Log In" button
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the "Resend it" link becomes visible within 30000 ms
		And the user presses the "Resend it" link
		Then the "Didn't get a code? Retry in" timer becomes visible within 1000 ms
	@automation
	Scenario: Show error for invalid SMS confirmation code
		Given the user is on the Profile tab
		When the user presses the "Hello Log In" button
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the user enters an invalid confirmation code
		And the user presses the "Continue" button
		Then the "Invalid Code" error becomes visible within 1000 ms
