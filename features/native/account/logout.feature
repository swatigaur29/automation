@logout
@e2e
@native
Feature: Native User Log Out

	Background:
		Given the user completed authentication

	@automation
	@smoke
	Scenario: User logs out from the native app
		Given the user is on the native profile page
		When the user chooses the native "Sign out" option
		Then the "Log in" button is visible within 1000 ms
		And the "View Profile" button isn't visible within 1000 ms

	@automation
	@smoke
	Scenario Outline: User logs out and doesn't see content in section
		Given the user is on the native profile page
		And the user chooses the native "Sign out" option
		When the user goes to the native "<section>" section
		Then the user doesn't see <target> within 1000 ms

		Examples:
			| section    | target          |
			| My Tickets | tickets         |
			| Sell       | resale listings |

	@manual
	@smoke
	Scenario: User logs out and still sees previously accessed shared tickets
		Given the user is on the native profile page
		And the user previously accessed shared tickets
		And the user chooses the native "Sign out" option
		When the user goes to the native "My Tickets" section
		Then the user still sees previously accessed shared tickets within 1000 ms

	@automation
	@smoke
	Scenario: User logs out and email is pre-filled on login page
		Given the user is on the native profile page
		And the user chooses the native "Sign out" option
		When the user goes to the native "Profile" section
		Then the email address field is pre-filled with the user's email address within 1000 ms

	@automation
	@smoke
	Scenario: User logs out from the native app and reopens the app
		Given the user is on the native profile page
		And the user chooses the native "Sign out" option
		And the user closes the app
		When the user reopens the app
		And the user goes to the native profile page
		Then the "Log in" button is visible within 1000 ms
		And the "View Profile" button isn't visible within 1000 ms

	@manual
	Scenario: User logs out from the native app during network failure
		Given the user is on the native profile page
		And the network connection becomes unavailable
		When the user chooses the native "Sign out" option
		Then the "Log in" button is visible within 1000 ms
		And the "View Profile" button isn't visible within 1000 ms

	@manual
	Scenario: User reopens the native app after network restoration
		Given the network connection becomes unavailable
		And the user is on the native profile page
		And the user chooses the native "Sign out" option
		And the user closes the app
		When the network connection becomes available
		And the user reopens the app
		And the user is on the native profile page
		Then the "Log in" button is visible within 1000 ms
		And the "View Profile" button isn't visible within 1000 ms
