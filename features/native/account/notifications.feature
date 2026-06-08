@account
@e2e
@native
@notifications
Feature: Native notification preferences and delivery

	@automation
	@smoke
	@p1
	Scenario: User reviews native notification preference state
		Given the user completes native authentication
		And the native user opens account notification preferences
		Then the notification preference state reflects native device permission within 5000 ms
		And the notification preference state reflects saved account preference within 5000 ms

	@automation
	@p1
	Scenario: User accepts native notification permission from account preferences
		Given the user completes native authentication
		And native notification permission lacks a decision
		And the native user opens account notification preferences
		When the user enables native notifications
		And the user grants native notification permission
		Then the account allows native notifications within 5000 ms
		And native device permission allows notification delivery within 5000 ms

	@automation
	@p1
	Scenario: User opts out of native notifications from account preferences
		Given the user completes native authentication
		And the account allows native notifications
		And the native user opens account notification preferences
		When the user disables native notifications
		Then the account blocks native notifications within 5000 ms
		And native device permission remains unchanged within 5000 ms

	# The native harness should seed OS permission before this scenario runs.
	@automation
	@edge
	Scenario: Blocked native notifications route the user to device settings
		Given the user completes native authentication
		And the device blocks native notification permission
		And the native user opens account notification preferences
		When the user enables native notifications
		Then the app routes the user to native device settings
		And the account preference remains unchanged

	@automation
	@p1
	Scenario: Welcome notification expectations after native account creation
		Given the user completes native account creation
		And the account allows native notifications
		And native device permission allows notification delivery
		Then the native user receives the welcome notification within 30000 ms
		And the notification inbox message matches the newly created account

	@automation
	@p1
	Scenario: Order confirmation notification expectations after native checkout
		Given the user completes native authentication
		And the account allows native notifications
		And native device permission allows notification delivery
		When the user completes native checkout
		Then the native user receives the order confirmation notification within 30000 ms
		And the notification inbox message matches the completed order account

	# The native harness should trigger provider-backed notification delivery.
	@automation
	@deep-links
	@p1
	Scenario: Notification opens the native app to the intended screen
		Given the user completes native authentication
		And the account allows native notifications
		And native device permission allows notification delivery
		When the user opens a delivered native notification
		Then the native app opens to the notification target
		And the destination matches the notification payload

	# Deterministic notification eligibility setup should control re-prompt timing.
	@automation
	@edge
	Scenario Outline: Native notification opt-in prompt respects the waiting period
		Given the user completes native authentication
		And the user declines the native notification opt-in prompt
		And <elapsed_time> since the decline
		Then the native notification opt-in prompt is <prompt_state>

		Examples:
			| elapsed_time                  | prompt_state   |
			| less than 30 days have passed | suppressed     |
			| at least 30 days have passed  | eligible again |

	# The native harness should control first-open eligibility and device permission state.
	@automation
	@ios
	@p1
	Scenario: Eligible iOS user grants notification permission from first app open
		Given the user is a new eligible iOS user
		And native notification permission lacks a decision
		When the user opens the native app for the first time
		And the the app soft notification prompt isn't shown within 5000 ms
		And the native system notification permission prompt appears within 5000 ms
		And the user grants native notification permission
		Then the native system notification permission prompt isn't shown within 5000 ms

	# The native harness should control first-open eligibility and device permission state.
	@automation
	@ios
	@p1
	Scenario: Eligible iOS user declines notification permission from first app open
		Given the user is a new eligible iOS user
		And native notification permission lacks a decision
		When the user opens the native app for the first time
		And the the app soft notification prompt isn't shown within 5000 ms
		And the native system notification permission prompt appears within 5000 ms
		And the user declines native notification permission
		Then the native system notification permission prompt isn't shown within 5000 ms

	# The native harness should seed allowed permission before first app open.
	@automation
	@ios
	@p1
	Scenario: Eligible iOS user with allowed notification permission bypasses first-open prompts
		Given the user is a new eligible iOS user
		And native device permission allows notification delivery
		When the user opens the native app for the first time
		Then the the app soft notification prompt isn't shown within 5000 ms
		And the native system notification permission prompt isn't shown within 5000 ms
