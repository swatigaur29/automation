# cspell:ignore AVINASHPROMOQA checkout-with-promocode haspopup
@account
@e2e
@web
Feature: My Account Management

	Background:
		Given the user completes authentication

	@automation
	Scenario: My Account page renders within 5 seconds
		Given the user is on the Discover screen
		When the user chooses "My Account" option from the account menu
		Then the "My Account" page appears within 5 seconds

	@automation
	Scenario: The My Account sidebar shows the correct elements on the Desktop app
		Given the user is on the My Account page of the Desktop app
		Then the user sees "My Account" title in the sidebar
		And the user sees the signed-in email in the sidebar
		And the user sees the "Profile" navigation option
		And the user sees the "Profile" navigation option with green highlighting
		And the user sees the "Promo Codes" navigation option with promo code icon
		And the user sees the "Have A Question?" navigation option with question mark icon
		And the user sees the "Log Out" navigation option with logout icon

	@automation
	@profile
	Scenario: Profile page shows correctly with user stored information
		Given the user previously registered with the following details:
			"""
			First Name
			Last Name
			Email Address
			Phone Number
			"""
		And the user is on the My Account page
		When the user chooses the "Profile" navigation option
		Then the user sees "Profile" section title
		And the user sees "First Name" input field pre-filled with user first name
		And the user sees "Last Name" input field pre-filled with user last name
		And the user sees "Email Address" input field pre-filled with user email
		And the user sees "Email Address" field with envelope icon
		And the user sees "Phone Number" input field pre-filled with user phone number
		And the user sees the "Phone Number" field with phone icon
		And the user sees "Save Changes" button
		And the user sees "Request Account Deletion" link

	@automation
	@profile
	@smoke
	Scenario: User successfully updates profile information
		Given the user is on the Profile section
		When the user enters the profile details:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			Email Address: <unique_email_address>
			Phone Number: <phone_number>
			"""
		And the user chooses "Save Changes" button
		Then the user sees the saved icon appears within 750 ms

	@automation
	@profile
	Scenario Outline: Show error for invalid input on profile page
		Given the user is on the Profile section
		When the user fills the profile form with:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			Email Address: <email_address>
			Phone Number: <phone_number>
			"""
		And the user chooses "Save Changes" button
		Then an inline error message "<expected_error_message>" appears within 750 ms

		Examples:
			| first_name | last_name | email_address        | phone_number   | expected_error_message             |
			|            | John      | user@example.com     | (707) 563-1267 | Please enter a first name.         |
			| David      |           | user@example.com     | (707) 563-1267 | Please enter a last name.          |
			| David      | John      |                      | (707) 563-1267 | Please enter an email address.     |
			| David      | John      | invalidUser@myapp | (707) 563-1267 | Invalid email address              |
			| David      | John      | user@example.com     |                | Please enter a phone number        |
			| David      | John      | user@example.com     | (707) 563-126  | Please enter a valid phone number. |

	# Manual test: submitting an email already in use should show a server-side profile update error.
	# The QA environment must have existing.user@example.com as an active user account.

	@automation
	@promo
	Scenario: Promo Codes screen shows correctly
		Given the user is on the My Account page
		When the user chooses the "Promo Codes" navigation option
		Then the user sees the "Promo Codes" navigation option with green highlighting
		And the user sees "Add Promo Code" section

	@automation
	@promo
	Scenario: Add Promo Code section shows correctly
		Given the user is on the Promo Codes section
		Then the user sees "Add Promo Code" title
		And the user sees "Promo Code" label
		And the user sees the promo code input field with placeholder "Enter Promo Code"
		And the user sees a price tag icon in the promo code input field
		And the user sees "Redeem" button

	# Note: Full promo code redemption flows (valid redeem, invalid/expired codes, duplicate codes,
	# active promos display). See features/web/checkout/checkout-with-promocode.feature

	@automation
	Scenario: User goes to Have A Question tab from My Account page
		Given the user is on the My Account page
		When the user chooses "Have A Question?" navigation option
		Then the user sees the help center page
		And the user sees the "Help Center" title

	@automation
	Scenario: User logs out from My Account page
		Given the user is on the My Account page
		When the user chooses "Log Out" navigation option
		Then the user arrives on the Home page
		And the My Account user sees the "Log In" button
