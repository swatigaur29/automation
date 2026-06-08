@sell
@e2e
@native
@list-tickets
Feature: List Tickets for Sale

	Background:
		Given the native user is on the mobile app
		And the native user completes authentication
		And the native user opens the sell tab

	@automation
	@smoke
	Scenario: User opens the native sell listing entry point
		When the native user presses the Add Tickets button
		Then the native user sees the Eligible Tickets sheet

	# Manual: deterministic owned eligible ticket inventory.
	@manual
	Scenario: User sees event card with seat details on listing screen
		Given the native user starts a new listing flow
		Then the native user sees the event card with the event name
		And the native user sees the event card show the venue name
		And the native user sees the event card show the event date
		And the native user sees the event card show the section, row

	# Manual: deterministic price guidance test data.
	@manual
	Scenario: Price guidance renders with min/max range
		Given the native user starts a new listing flow
		Then the native user sees the price guidance section
		And the native user sees the minimum price in the price guidance range
		And the native user sees the maximum price in the price guidance range

	# Manual: deterministic owned eligible ticket inventory.
	@smoke
	@manual
	Scenario Outline: User enters price to toggle "Continue" button state
		Given the native user starts a new listing flow
		When the native user enters "<price>" in the "Price Per Ticket" input field
		Then the native "Continue" button <button_state>

		Examples:
			| price | button_state              |
			| 50    | becomes active            |
			| 100   | becomes active            |
			| 0     | appears disabled          |

	# Manual: deterministic price guidance test data.
	@manual
	Scenario: Default price is pre-populated from price guidance recommendation
		Given the native user starts a new listing flow
		Then the native user sees the "Price Per Ticket" input field pre-populated with the recommended price

	# Manual: deterministic picker seat geometry.
	@manual
	Scenario: User chooses contiguous tickets from picker
		Given the native user starts a new listing flow
		When the native user opens the ticket picker
		And the native user chooses contiguous seats from the available tickets
		Then the native user sees the selected ticket count update in the footer

	# Manual: deterministic non-contiguous seat inventory.
	@manual
	Scenario: User attempts to choose non-contiguous tickets to see gap alert
		Given the native user starts a new listing flow
		When the native user opens the ticket picker
		And the native user chooses non-contiguous seats from the available tickets
		Then the native user sees the gap alert message:
			"""
			You can only list tickets in consecutive seats.
			"""

	# Manual: deterministic picker seat geometry.
	@manual
	Scenario: User attempts to close picker with no tickets to see alert
		Given the native user starts a new listing flow
		When the native user opens the ticket picker
		And the native user deselects all tickets
		And the native user attempts to close the ticket picker
		Then the native user sees the alert message:
			"""
			Please select at least one ticket to continue.
			"""

	# Manual: deterministic picker seat geometry.
	@manual
	Scenario: User changes ticket count via footer
		Given the native user starts a new listing flow
		When the native user presses the ticket count selector in the footer
		And the native user chooses a different ticket count
		Then the native user sees the ticket picker update to reflect the new count

	# Manual: deterministic owned eligible ticket inventory.
	@smoke
	@manual
	Scenario: "Continue" button disabled until tickets chosen with price greater than zero
		Given the native user starts a new listing flow
		And the native "Price Per Ticket" input field is empty
		When the native user enters "50" in the "Price Per Ticket" input field
		And the native user chooses contiguous seats from the available tickets
		Then the native "Continue" button becomes active

	# Manual: deterministic payout-flow state.
	@smoke
	@manual
	Scenario: User presses "Continue" to go to PayPal email screen
		Given the native user starts a new listing flow
		When the native user enters "50" in the "Price Per Ticket" input field
		And the native user chooses contiguous seats from the available tickets
		And the native user presses the "Continue" button
		Then the native user sees the PayPal email screen
