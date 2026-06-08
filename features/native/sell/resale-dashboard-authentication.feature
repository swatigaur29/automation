@sell
@e2e
@native
@resale-dashboard
Feature: Resale Dashboard Authentication Guard

	Background:
		Given the user is on the mobile app

	@automation
	Scenario: User without authentication sees redirect from dashboard
		Given the user didn't complete authentication
		When the user attempts to open the resale listing dashboard
		Then the user sees the "Log In" prompt
