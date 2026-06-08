@auth
@web
Feature: Session Re-Auth

	Background:
		Given the user visits the website
		And the user possesses a the app account
		And the user completes web authentication

	@automation
	@p1
	Scenario: Expired web session sends My Tickets access through Log In
		Given the web session expires before protected account access
		When the user opens My Tickets with the expired session
		Then the user sees the "Log In" modal within 1000 ms
		And the user completes re-authentication for the expired session
		And the user sees the "My Tickets" dropdown at the top right corner of the page within 2000 ms
		And the user remains on the My Tickets page

	@automation
	@mobile-web
	@p1
	Scenario: Expired mobile web session sends My Tickets access through Log In
		Given the web session expires before protected account access
		When the user opens My Tickets with the expired session
		Then the user sees the "Log In" modal within 1000 ms
		And the user completes re-authentication for the expired session
		And the user sees the "My Tickets" dropdown at the top right corner of the page within 2000 ms
		And the user remains on the My Tickets page

	@automation
	@p1
	Scenario: Expired web session preserves destination after re-authentication
		Given the web session expires before protected account access
		When the user opens My Tickets with the expired session
		And the user completes re-authentication for the expired session
		Then the user returns to My Tickets after re-authentication
