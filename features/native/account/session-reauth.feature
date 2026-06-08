@account
@auth
@native
Feature: Native Session Re-Auth

	@manual
	@p1
	Scenario: Expired native session sends protected account access through Log In
		Given the native user starts with an authenticated account session
		And the native session expires before protected account access
		When the native user opens My Tickets with the expired session
		Then the native user sees the Log In flow
		And the native user completes re-authentication for the expired session
		And the native user returns to My Tickets after re-authentication
