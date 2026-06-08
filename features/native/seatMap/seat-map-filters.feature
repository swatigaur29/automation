@e2e
@native
@seat-map
@filters
Feature: Mobile Seat Map Filters and Ticket Drawer Synchronization

	Background:
		Given the native user is on the Discover screen
		And the native user chooses an event
		And the native user is on the event screen
		And the native user sees the seat map with ticket pins
		And the native user sees the ticket drawer in peeking state

	@automation
	@smoke
	Scenario Outline: Applying quantity filter updates map pins and ticket drawer on app
		Given the native seat map shows all available ticket pins
		When the native user presses on the Quantity filter
		And the native Quantity filter modal is visible
		And the native user chooses "<quantity>" tickets
		Then the native seat map shows pins only for sections with <quantity> seats together within 5000 ms
		And the native ticket drawer shows only tickets where <quantity> seats are together within 5000 ms
		And the native ticket drawer reflects the quantity filter for "<quantity>" seats within 5000 ms

		Examples:
			| quantity |
			| 1        |
			| 2        |
			| 3        |
			| 4        |

	@automation
	Scenario: No tickets match the filter selection when navigating between events on mobile app
		Given the native user views an event with ticket quantity filter set to 20
		And the native seat map shows tickets available for quantity 20
		And another native event exists that lacks listings available for quantity 20
		When the native user presses on the back button to return to the event list
		And the native user chooses another event
		Then the native seat map shows all listings with default ticket quantity of 2 within 5000 ms
		And the native ticket drawer shows tickets with quantity 2 within 5000 ms

	@manual
	Scenario: Filters FAIL due to network issue on mobile app
		Given the native user applies a filter to the seat map
		And the filter results appear
		When the network connection becomes unavailable
		Then the user sees an error message:
			"""
			Can't connect
			You appear to be offline.
			"""
		And the filter results don't update
