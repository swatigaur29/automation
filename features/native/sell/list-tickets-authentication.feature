@sell
@e2e
@native
@list-tickets
Feature: List Tickets Authentication Guard

	Background:
		Given the user is on the mobile app

	@automation
	Scenario: User without authentication sees redirect away from listing screen
		Given the user didn't complete authentication
		When the user attempts to open the list tickets screen
		Then the user sees the "Log In" prompt
