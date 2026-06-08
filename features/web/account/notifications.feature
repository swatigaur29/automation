# cspell:words promptable reprompt
@account
@e2e
@notifications
@web
Feature: Web notification preferences

	@automation
	@smoke
	@p1
	Scenario: User reviews notification preference state
		Given the user completes authentication
		And the user account starts with notifications enabled
		When the user opens account notification preferences
		Then the saved enabled preference appears in the preferences experience within 5000 ms
		And notification controls support changing the saved preference within 5000 ms

	@automation
	@p1
	Scenario: User opts in to notifications from account preferences
		Given the user completes authentication
		And the user account starts with notifications disabled
		And browser notifications are promptable
		When the user enables notifications from account preferences
		Then the account preference records notifications as enabled within 5000 ms
		And the notification preference remains enabled after refresh within 5000 ms

	@automation
	@p1
	Scenario: User opts out of notifications from account preferences
		Given the user completes authentication
		And the user account starts with notifications enabled
		When the user disables notifications from account preferences
		Then the account preference records notifications as disabled within 5000 ms
		And future marketing notification requests stop for the account within 5000 ms

	@automation
	@edge
	Scenario: Browser-blocked notifications route the user to settings
		Given the user completes authentication
		And the web harness seeds browser notification permission as blocked
		When the user tries enabling notifications from account preferences
		Then the account preference remains disabled
		And the user receives guidance to update browser notification settings

	@automation
	@p1
	Scenario: Welcome notification expectations after web account creation
		Given notification provider capture starts enabled
		And the user opts in to web notifications during registration
		When the user completes account creation
		Then the welcome notification request records against the user's account
		And the user receives the welcome notification within 30000 ms
		And the notification inbox message links to the user's account

	@automation
	@p1
	Scenario: Order confirmation notification expectations after web checkout
		Given the user completes authentication
		And the user account starts with notifications enabled
		And notification provider capture starts enabled
		When the user completes web checkout
		Then the order confirmation notification request records against the order
		And the user receives the order confirmation notification within 30000 ms
		And the notification inbox message links to the completed order

	@automation
	@edge
	Scenario: Notification opt-in reprompt respects the waiting period
		Given the web harness seeds notification reprompt eligibility for a dismissal fewer than 30 days ago
		When the user returns to account notification preferences
		Then the opt-in reprompt stays hidden within 5000 ms
		And the opt-in reprompt returns after the 30-day waiting period within 5000 ms
