@account
@e2e
@native
@ticket
Feature: Native App Ticket List Authentication Guard

	Background:
		Given the native user opens the the app app

	@automation
	@smoke
	Scenario: Signed-out user opens the Tickets tab
		Given the user starts signed out
		When the user chooses the "Tickets" icon from the bottom navigation
		Then the "Log In" screen becomes visible within 5000 ms
		And the user sees the "Log In" prompt
