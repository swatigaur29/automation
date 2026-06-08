@profile
@e2e
@native
@account
Feature: Profile Settings From Account Page

	Background:
		Given the user opens the account screen
		And the account page renders within 1000 ms

	@automation
	Scenario: Open and view profile details from profile page
		Given the user authenticates using magic link
		When the user presses on the "View Profile" link
		Then the profile screen is visible within 1000 ms
		And the Name, Phone, and email profile fields appear
		And the native profile "Save" button is visible

	@automation
	Scenario Outline: Edit and save valid profile details
		Given the user authenticates using magic link
		When the user presses on the "View Profile" link
		And the user updates the following fields:
			"""
			Name: <name>
			Phone: <phone>
			email: <email>
			"""
		And the user saves the native profile changes
		Then the profile page shows the name "<name>"
		And the profile page shows the phone "<phone>"
		And the profile page shows the email "<email>"

		Examples:
			| name   | phone          | email                       |
			| John D | (707) 563-1267 | cpatel.contractor@gmail.com |

	@automation
	Scenario Outline: User successfully updates email address to a new one
		Given the user authenticates using magic link
		When the user presses on the "View Profile" link
		And the user updates the following fields:
			"""
			email: <new_email>
			"""
		And the user saves the native profile changes
		Then the profile page shows the email "<new_email>"

		Examples:
			| new_email                    |
			| newemail.contractor@gmail.com |

	@automation
	Scenario Outline: User tries to change to an email which is already taken
		Given the user authenticates using magic link
		And another user already uses the target email "<existing_email>"
		When the user presses on the "View Profile" link
		And the user updates the following fields:
			"""
			email: <existing_email>
			"""
		And the user saves the native profile changes
		Then an error dialog appears with the message
			"""
			Whoops
			Something went wrong. Please try again later.
			"""
		And the "Okay" button appears in the error dialog

		Examples:
			| existing_email              |
			| existing.user@example.com |

	@automation
	Scenario: Navigate back to account page from profile
		Given the user authenticates using magic link
		When the user presses on the "View Profile" link
		And the user presses the back arrow
		Then the account page is visible within 1000 ms

	@automation
	Scenario: User creates account and requests account deletion from profile screen
		Given the user authenticates using magic link
		When the user presses on the "View Profile" link
		And the user requests native account deletion from the profile screen
		Then a confirmation modal appears with the message
			"""
			Confirm Your Request
			Choose 'Confirm' to sign out and delete your account and all associated data.
			"""
		And options "Cancel" and "Submit" button appear
		And the user submits the native profile deletion request
		And the "Account" screen is visible within 5 seconds

	@automation
	Scenario: Sign out from account page
		Given the user authenticates using magic link
		And the user is on the native account page
		When the user signs out from the native account screen
		Then the user goes to the "Account" screen within 1000 ms
		And the account section shows "Hello Log In"

	@manual
	Scenario: Network error during profile save
		Given the user authenticates using magic link
		When the user presses on the "View Profile" link
		And the internet connection becomes unavailable
		And the user saves the native profile changes
		Then an inline error message appears
			"""
			Whoops
			Something went wrong. Please try again later.
			"""

	@automation
	Scenario: User with no account creates a profile indirectly through checkout
		Given native profile checkout starts from the Log In entry point
		And the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the native profile Add New Card modal is open
		And the user adds a saved payment method for native profile setup
		And the user presses on the account tab
		Then the system creates a new empty profile automatically
		And the account tab shows the placeholder name "View Profile"

	@automation
	Scenario: Empty profile requires mandatory details before saving
		Given the user reaches an empty profile through native checkout
		When the user presses on the "View Profile" link from the account tab
		Then the native profile "Save" button isn't enabled
