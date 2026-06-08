@account
@e2e
@native
Feature: User account deletion from the native app

	@automation
	Scenario: The user deletes the account from the native app
		Given the native account deletion user authenticates
		And the user is on the native "Profile" page
		And the user presses the native "Request Account Deletion" button
		And the user sees the native account deletion request modal:
			"""
			Confirm Your Request
			"""
		When the user submits the native account deletion request
		Then the user sees the native "Account" page
		And the user sees the native "Log In" button
		And the native user receives a "the app - Account Deletion Request Complete" email

	@automation
	Scenario: The user cancels the account deletion request from the native app
		Given the native account deletion user authenticates
		And the user is on the native "Profile" page
		And the user presses the native "Request Account Deletion" button
		And the user sees the native account deletion request modal:
			"""
			Confirm Your Request
			"""
		When the user presses the native "Cancel" button
		Then the user sees the native "Profile" page
		And the native user doesn't receive a "the app - Account Deletion Request Complete" email

	@automation
	Scenario: The user logs in with the previously deleted account email from the native app
		Given a deleted native the app account exists
		And the user is on the native "Account" page
		And the user presses the native "Log In" button
		And the user sees the native "Log In" page
		And the user enters the deleted native account email address
		When the user submits the native email address
		Then the user sees the native "View Profile" section within 2000 ms
		And the native user receives a "Welcome to the app" email
