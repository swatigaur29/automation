@account
@web
Feature: User account deletion

	@automation
	@smoke
	Scenario: The user deletes the account
		Given the user authenticates with a disposable account
		And the account deletion user is on the My Account page
		And the user presses the Request Account Deletion button
		And the user sees the account deletion request modal:
			"""
			Confirm Your Request
			"""
		When the user submits the account deletion request
		Then the user arrives at the "Home" page
		And the account deletion user sees the "Log In" button
		# And the user receives a "the app - Account Deletion Request Complete" email

	@automation
	Scenario: The user cancels the account deletion request
		Given the user completes authentication
		And the account deletion user is on the My Account page
		And the user presses the Request Account Deletion button
		And the user sees the account deletion request modal:
			"""
			Confirm Your Request
			"""
		When the user cancels the account deletion
		Then the user sees the My Account page
		# And the user doesn't receive a "the app - Account Deletion Request Complete" email

	@manual
	Scenario: The user logs in with a deleted account email
		Given a deleted the app account exists
		And the user is on the "Log In" modal
		And the account deletion user enters the email address used for the deleted account
		When the account deletion user submits the email address
		Then the user sees the "My Tickets" dropdown
		And the user receives a "Welcome to the app" email
