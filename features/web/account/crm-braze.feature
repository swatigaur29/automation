# cspell:words Braze unsubscribed
@account
@automation-pending
@e2e
@notifications
@web
Feature: Web CRM and Braze release gate coverage

	@automation
	Scenario: Anonymous visitor keeps anonymous CRM state
		Given the user opens the home page as an anonymous visitor
		When the user opens an event detail page
		Then the CRM profile remains anonymous within 5000 ms
		And the CRM session excludes contact identifiers within 5000 ms

	@automation
	@smoke
	Scenario: Authenticated user initializes the Braze profile
		Given the user completes authentication
		When the user opens the My Account page
		Then the CRM profile uses the authenticated user identity
		And the Braze email field matches the user's email
		And the Braze phone field matches the user's phone number

	@automation
	@profile
	Scenario: Profile updates synchronize contact fields
		Given the user is on the Profile section
		When the user saves updated profile details:
			"""
			First Name: Taylor
			Last Name: Release
			Email Address: taylor.release@example.com
			Phone Number: (707) 563-1267
			"""
		Then the CRM first name field matches "Taylor"
		And the CRM last name field matches "Release"
		And the Braze email field matches "taylor.release@example.com"
		And the Braze phone field matches "(707) 563-1267"

	@automation
	@checkout
	Scenario: Completed checkout updates purchase CRM context
		Given the user starts checkout with selected tickets
		And the user completes the authentication flow
		And the user is on the checkout page
		When the user completes checkout with a stored credit card
		Then the CRM purchase context includes the completed order within 5000 ms
		And the Braze order context matches the order confirmation ticket summary within 5000 ms

	@automation
	Scenario Outline: Messaging preferences synchronize subscription state
		Given the user is on the notification preferences page
		When the user <preference_action> text message updates
		Then the CRM messaging preference equals "<expected_state>" within 5000 ms
		And the Braze subscription state equals "<expected_state>" within 5000 ms

		Examples:
			| preference_action | expected_state |
			| opts in to        | subscribed     |
			| opts out of       | unsubscribed   |

	@automation
	@error
	Scenario: Messaging preference error preserves existing subscription state
		Given the CRM messaging preference equals "subscribed"
		And the Braze subscription state equals "subscribed"
		And the user is unable to save messaging preference changes
		When the user opts out of text message updates
		Then the user sees a recoverable messaging preference error
		And the CRM messaging preference equals "subscribed" within 5000 ms
		And the Braze subscription state equals "subscribed" within 5000 ms
