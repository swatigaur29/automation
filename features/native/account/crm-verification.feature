@account
@profile
@native
Feature: Native CRM verification

	Background:
		Given the native user opens the the app app

	@p1
	Scenario: New account identity appears in the native account tab
		Given the user is on the Profile tab
		When the user presses the "Log In" button
		And the user enters a new email address
		And the user presses the "Continue" button
		Then the "Account" screen becomes visible within 2000 ms
		And the user sees the signed-in email on the account screen
		And the user sees the "View Profile" link

	@p1
	Scenario: Native profile details match the authenticated account
		Given the user authenticates using magic link
		And the user owns saved profile details:
			"""
			Name: QA Native
			Phone: (707) 563-1267
			Email: qa.native@example.test
			"""
		When the user presses on the "View Profile" link
		Then the profile page shows the name "QA Native"
		And the profile page shows the phone "(707) 563-1267"
		And the profile page shows the email "qa.native@example.test"

	@p1
	Scenario: Native profile updates persist after relaunch
		Given the user authenticates using magic link
		And the user presses on the "View Profile" link
		When the user updates the following fields:
			"""
			Name: QA Updated
			Phone: (707) 563-1268
			Email: qa.updated@example.test
			"""
		And the user presses the "Save" button
		And the user relaunches the native app
		And the user returns to the profile screen
		Then the profile page shows the name "QA Updated"
		And the profile page shows the phone "(707) 563-1268"
		And the profile page shows the email "qa.updated@example.test"

	@checkout
	@p1
	Scenario: Native checkout contact fields use the signed-in profile
		Given the user authenticates using magic link
		And the user owns saved profile details:
			"""
			Name: QA Buyer
			Phone: (707) 563-1267
			Email: qa.buyer@example.test
			"""
		When the user chooses a mobile transfer ticket
		And the user reaches the native checkout contact step
		Then the user sees "Name" input field pre-filled with "QA Buyer"
		And the user sees "Phone" input field pre-filled with "(707) 563-1267"
		And the user sees "Email" input field pre-filled with "qa.buyer@example.test"

	@checkout
	@p1
	Scenario: Native checkout contact changes synchronize to the profile
		Given the user authenticates using magic link
		And the user chooses a mobile transfer ticket
		And the user reaches the native checkout contact step
		When the user submits native checkout contact details:
			"""
			Name: Updated Buyer
			Phone: (707) 563-1269
			Email: updated.buyer@example.test
			"""
		And the user completes the order
		And the user returns to the profile screen
		Then the profile page shows the name "Updated Buyer"
		And the profile page shows the phone "(707) 563-1269"
		And the profile page shows the email "updated.buyer@example.test"

	@notifications
	@p2
	Scenario: Native email preference opt-in persists for the account
		Given the marketing email preference starts opted out
		And the user authenticates using magic link
		When the user opts in to marketing email from the native app
		And the user relaunches the native app
		And the user returns to the notification preferences screen
		Then the user sees the marketing email preference opted in

	@notifications
	@p2
	Scenario: Native email preference opt-out persists for the account
		Given the marketing email preference starts opted in
		And the user authenticates using magic link
		When the user opts out of marketing email from the native app
		And the user relaunches the native app
		And the user returns to the notification preferences screen
		Then the user sees the marketing email preference opted out

	@notifications
	@p2
	Scenario: Native SMS preference follows the saved phone number
		Given the user authenticates using magic link
		And the user presses on the "View Profile" link
		When the user updates the following fields:
			"""
			Name: QA Subscriber
			Phone: (707) 563-1299
			Email: qa.subscriber@example.test
			"""
		And the user presses the "Save" button
		And the user opts in to SMS messages from the native app
		And the user returns to the profile screen
		Then the profile page shows the phone "(707) 563-1299"
		And the user sees the SMS preference opted in

	@p2
	Scenario: Native profile changes appear after signing in on another device
		Given the user authenticates using magic link on device A
		And the user updates the following fields on device A:
			"""
			Name: Cross Device
			Phone: (707) 563-1270
			Email: cross.device@example.test
			"""
		When the user authenticates using magic link on device B
		And the user opens the profile screen on device B
		Then the profile page shows the name "Cross Device" on device B
		And the profile page shows the phone "(707) 563-1270" on device B
		And the profile page shows the email "cross.device@example.test" on device B
