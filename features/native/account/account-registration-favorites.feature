@account
@auth
@e2e
@native
Feature: Account Registration via Favoriting
	Background:
		Given the user opens the the app app
		And the user isn't authenticated

	@automation
	@smoke
	Scenario: Sign up by favoriting an event card from Discover screen
		Given the user is on the Discover screen
		When the user presses the heart icon on an event card
		And the "Never miss a beat." bottom sheet becomes visible within 1500 ms
		And the user enters a new email address
		And the user presses the "Continue with email" button in the favoriting sheet
		Then the "Added to your Favorites!" toast becomes visible within 2000 ms
		And the user becomes authenticated within 2000 ms
	@automation
	Scenario: Sign up by favoriting a performer card from Discover screen
		Given the user is on the Discover screen
		When the user presses the heart icon on a performer card
		And the "Never miss a beat." bottom sheet becomes visible within 1500 ms
		And the user enters a new email address
		And the user presses the "Continue with email" button in the favoriting sheet
		Then the "Added to your Favorites!" toast becomes visible within 2000 ms
		And the user becomes authenticated within 2000 ms
	@automation
	Scenario Outline: Sign up by favoriting from a <page_type> page
		Given the native user is on the <page_name> <page_type> page
		When the user presses the heart icon
		And the "Never miss a beat." bottom sheet becomes visible within 1500 ms
		And the user enters a new email address
		And the user presses the "Continue with email" button in the favoriting sheet
		Then the "Added to your Favorites!" toast becomes visible within 2000 ms
		And the user becomes authenticated within 2000 ms
		Examples:
			| page_type | page_name             |
			| performer | Taylor Swift          |
			| performer | Boston Celtics        |
			| venue     | Madison Square Garden |
			| venue     | TD Garden             |
			| event     | Beyoncé               |
			| event     | Jets @ Rangers        |
	@automation
	Scenario: Show error for invalid email when signing up via favoriting
		Given the user is on the Discover screen
		When the user presses the heart icon on an event card
		And the "Never miss a beat." bottom sheet becomes visible within 1500 ms
		And the user enters an invalid email address
		And the user presses the "Continue with email" button in the favoriting sheet
		Then the invalid email error becomes visible within 1000 ms
