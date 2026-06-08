@account
@profile
@web
Feature: Web CRM verification

	Background:
		Given the user completes authentication

	@p1
	Scenario: New account identity appears in the account menu after authentication
		Given the user registers with a unique email address
		When the user opens the account menu
		Then the user sees the signed-in email in the account menu
		And the user sees the "My Account" menu item
		And the user sees the "My Tickets" menu item

	@p1
	Scenario: Profile details match the authenticated account
		Given the user previously registered with the following details:
			"""
			First Name: QA
			Last Name: Tester
			Email Address: qa.tester@example.test
			Phone Number: (707) 563-1200
			"""
		When the user opens the Profile section
		Then the Profile section becomes visible within 1000 ms
		And the user sees "First Name" input field pre-filled with "QA"
		And the user sees "Last Name" input field pre-filled with "Tester"
		And the user sees "Email Address" input field pre-filled with "qa.tester@example.test"
		And the user sees "Phone Number" input field pre-filled with "(707) 563-1200"

	@p1
	Scenario: Profile updates persist after returning to My Account
		Given the user is on the Profile section
		When the user saves updated profile details:
			"""
			First Name: QA
			Last Name: Customer
			Email Address: qa.persist@example.test
			Phone Number: (707) 563-1267
			"""
		And the user leaves the My Account page
		And the user returns to the Profile section
		Then the Profile section becomes visible within 1000 ms
		And the user sees "First Name" input field pre-filled with "QA"
		And the user sees "Last Name" input field pre-filled with "Customer"
		And the user sees "Email Address" input field pre-filled with "qa.persist@example.test"
		And the user sees "Phone Number" input field pre-filled with "(707) 563-1267"

	@checkout
	@p1
	Scenario: Checkout contact fields use the signed-in profile
		Given the user's profile includes:
			"""
			First Name: QA
			Last Name: Buyer
			Email Address: qa.buyer@example.test
			Phone Number: (707) 563-1267
			"""
		And the user chooses a mobile transfer ticket
		When the user reaches the checkout contact information page
		Then the checkout contact information page becomes visible within 1500 ms
		And the user sees "First Name" input field pre-filled with "QA"
		And the user sees "Last Name" input field pre-filled with "Buyer"
		And the user sees "Email Address" input field pre-filled with "qa.buyer@example.test"
		And the user sees "Phone Number" input field pre-filled with "(707) 563-1267"

	@checkout
	@p1
	Scenario: Checkout contact changes synchronize to the profile
		Given the user chooses a mobile transfer ticket
		And the user reaches the checkout contact information page
		When the user submits checkout contact details:
			"""
			First Name: Updated
			Last Name: Buyer
			Email Address: updated.buyer@example.test
			Phone Number: (707) 563-1268
			"""
		And the user completes the order
		And the user returns to the Profile section
		Then the Profile section becomes visible within 1000 ms
		And the user sees "First Name" input field pre-filled with "Updated"
		And the user sees "Last Name" input field pre-filled with "Buyer"
		And the user sees "Email Address" input field pre-filled with "updated.buyer@example.test"
		And the user sees "Phone Number" input field pre-filled with "(707) 563-1268"

	@notifications
	@p2
	Scenario Outline: Email preference <preference_action> persists for the signed-in account
		Given the user's marketing email preference is <starting_state>
		And the user is on the Profile section
		When the user opts <toggle_direction> to marketing email
		And the user leaves the My Account page
		And the user returns to the Profile section
		Then the Profile section becomes visible within 1000 ms
		And the user sees marketing email preference <expected_state>

		Examples:
			| preference_action | starting_state | toggle_direction | expected_state |
			| opt-in            | opted out      | in               | opted in       |
			| opt-out           | opted in       | out              | opted out      |

	@notifications
	@p2
	Scenario: SMS preference follows the saved phone number
		Given the user is on the Profile section
		When the user saves updated profile details:
			"""
			First Name: QA
			Last Name: Subscriber
			Email Address: qa.subscriber@example.test
			Phone Number: (707) 563-1299
			"""
		And the user opts in to SMS messages
		And the user leaves the My Account page
		And the user returns to the Profile section
		Then the Profile section becomes visible within 1000 ms
		And the user sees "Phone Number" input field pre-filled with "(707) 563-1299"
		And the user sees SMS preference opted in

	@p2
	Scenario: Profile save shows validation error for invalid phone format
		Given the user is on the Profile section
		When the user saves updated profile details:
			"""
			First Name: QA
			Last Name: Invalid
			Email Address: qa.invalid@example.test
			Phone Number: 123-abc
			"""
		Then the user sees the profile phone validation error within 1000 ms
		And the saved profile phone number remains unchanged

	@checkout
	@p2
	Scenario: Checkout contact sync failure leaves the profile unchanged
		Given the user's profile includes:
			"""
			First Name: QA
			Last Name: Buyer
			Email Address: qa.buyer@example.test
			Phone Number: (707) 563-1267
			"""
		And checkout contact sync is unavailable
		And the user chooses a mobile transfer ticket
		And the user reaches the checkout contact information page
		When the user submits checkout contact details:
			"""
			First Name: Failed
			Last Name: Sync
			Email Address: failed.sync@example.test
			Phone Number: (707) 563-1271
			"""
		And the user completes the order
		And the user returns to the Profile section
		Then the user sees the checkout contact sync error within 1000 ms
		And the user sees "First Name" input field pre-filled with "QA"
		And the user sees "Last Name" input field pre-filled with "Buyer"
		And the user sees "Email Address" input field pre-filled with "qa.buyer@example.test"
		And the user sees "Phone Number" input field pre-filled with "(707) 563-1267"
