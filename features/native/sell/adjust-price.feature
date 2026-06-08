@sell
@e2e
@native
@adjust-price
Feature: Adjust Ticket Price

	Background:
		Given the native user is on the mobile app
		And the native resale fixture user completes authentication
		And the native user owns an active listing
		And the native user opens the adjust ticket price screen

	@automation
	@smoke
	Scenario: Adjust price screen renders with current price, guidance
		Then the user sees the current listing price in the price input
		And the user sees the price guidance section

	@automation
	Scenario: Price input autofocuses on screen render
		Then the user sees the "Price Per Ticket" input field receive focus

	@automation
	Scenario: Price guidance shows min/max range with recommendation
		Then the user sees the minimum price in the price guidance range
		And the user sees the maximum price in the price guidance range
		And the user sees the recommended price in the price guidance section

	@automation
	Scenario Outline: Payout breakdown updates when user enters new price
		When the user clears the "Price Per Ticket" input field
		And the user enters "<price>" in the "Price Per Ticket" input field
		Then the user sees the payout breakdown update
		And the user sees the estimated payout amount reflect the new price

		Examples:
			| price |
			| 40    |
			| 75    |
			| 150   |

	# Manual until each scenario gets its own disposable resale listing fixture.
	@manual
	@smoke
	Scenario: User sets new valid price to see success message
		When the user clears the "Price Per Ticket" input field
		And the user enters "60" in the "Price Per Ticket" input field
		And the native sell user presses the "Set" button
		Then the user sees the success message:
			"""
			Price update successful.
			"""

	@automation
	Scenario: "Set" button disabled when price unchanged from current
		Then the native sell "Set" button appears disabled

	@automation
	Scenario: User sets price to $0 to keep "Set" button disabled
		When the user clears the "Price Per Ticket" input field
		And the user enters "0" in the "Price Per Ticket" input field
		Then the native sell "Set" button appears disabled

	# Manual until the test harness can force pricing service failure without mutating a real listing.
	@manual
	Scenario: Service failure during price update shows error alert
		When the user clears the "Price Per Ticket" input field
		And the user enters "80" in the "Price Per Ticket" input field
		And the native pricing service becomes unavailable
		And the native sell user presses the "Set" button
		Then the native sell user sees the error alert:
			"""
			Something went wrong. Please try again.
			"""
