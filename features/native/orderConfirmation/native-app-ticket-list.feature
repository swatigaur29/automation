@account
@e2e
@native
@ticket
Feature: Native App Ticket List

	Background:
		Given the user completes authentication
		And the user is on the "Account" screen

	@automation
	@smoke
	Scenario: The user opens the Tickets tab from the bottom navigation
		When the user chooses the "Tickets" icon from the bottom navigation
		Then the My Tickets page appears within 5000 ms
		And the user sees the "My Tickets" title

	@automation-pending
	@smoke
	Scenario: The user sees the My Tickets loading state
		Given the user's ticket list takes longer than usual
		When the user opens the My Tickets page
		Then the user sees the My Tickets loading indicator
		And the user sees the "My Tickets" title

	@manual
	@smoke
	Scenario: The user sees the app rating prompt on the My Tickets page
		Given the user owns upcoming and past event tickets
		And the conditions trigger the app rating prompt
		And the user is on the My Tickets page
		And the app rating prompt appears
		When the user closes the app rating prompt
		Then the user sees the "Upcoming Events" section
		And the user sees the "Past Events" section

	@manual
	@smoke
	Scenario: The user rates the app
		Given the conditions trigger the app rating prompt
		And the user is on the My Tickets page
		And the app rating prompt appears
		When the user chooses the "Rate the app" button
		Then the App store page opens

	@automation
	@smoke
	Scenario Outline: The user sees <tab_name> event cards on the My Tickets page
		Given the user is on the My Tickets page
		And <tab_name> events exist for the user
		When the user scrolls to the "<tab_name> Events" section
		Then the user sees at least 1 ticket card
		And the user sees the following on each ticket card:
			| element            |
			| Event image        |
			| Event name         |
			| Venue name         |
			| Date and time      |
			| Ticket count badge |

		Examples:
			| tab_name |
			| Upcoming |
			| Past     |

	@automation
	@smoke
	Scenario Outline: The user opens a <tab_name> event and views the Order Confirmation details
		Given <tab_name> events exist for the user
		And the user is on the My Tickets page
		When the user opens the first ticket card under "<tab_name> Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees:
			| element                 |
			| Delivery status message |
			| Email                   |
			| Event name              |
			| Venue name              |
			| Event date and time     |
			| Seat information        |

		Examples:
			| tab_name |
			| Upcoming |
			| Past     |

	@automation
	@smoke
	Scenario: The user sees an empty state on the My Tickets page
		Given no tickets are available for the user
		When the user opens the My Tickets page
		Then the user sees the empty state message
			"""
			Easily access your tickets here for upcoming shows.
			"""
		And the user sees a "Discover Events" button

	@automation
	@smoke
	Scenario: The user goes to Discover Events from the empty state
		Given the user is on the My Tickets page
		And the user sees no tickets are available
		When the user chooses the "Discover Events" call-to-action button
		Then the Discover page appears within 1000 ms

	@automation
	@smoke
	Scenario: The user's tickets aren't visible after logout
		Given the user is on the My Tickets page
		And the user sees at least 1 ticket card
		When the user chooses the "Account" icon from the bottom navigation
		And the user logs out of the app
		Then the user is on the My Tickets page
		And the user sees the empty state message
			"""
			Easily access your tickets here for upcoming shows.
			"""

	@automation
	@smoke
	Scenario: The user sees shared tickets on the My Tickets page
		Given another user shares tickets with the user
		And the user is on the My Tickets page
		When the user scrolls to the shared ticket list
		Then the user sees at least 1 shared ticket card
		And the user sees the following on each shared ticket card:
			| element            |
			| Event image        |
			| Event name         |
			| Venue name         |
			| Date and time      |
			| Ticket count badge |
			| Shared indicator   |

	@automation
	@smoke
	Scenario Outline: The user sees the mobile transfer ticket instructions
		Given the user chooses the "Tickets" icon from the bottom navigation
		And the My Tickets page appears within 5000 ms
		When the user opens the <transfer_type> ticket card
		Then the user sees the "Order Confirmation" page
		And the user sees the "Mobile Transfer Ticket" section
		And the user sees the registered email address in the transfer instructions
		And the user sees the "Mobile Transfer" tag

		Examples:
			| transfer_type       |
			| TicketMaster        |
			| MajorLeagueBaseball |
			| SeatGeek            |
			| TomorrowXTogether   |
			| Access              |
			| Paciolan            |

	@error
	@automation-pending
	@smoke
	Scenario: The user sees an error when the My Tickets list request fails
		Given the My Tickets list request fails
		When the user opens the My Tickets page
		Then the user sees the My Tickets load error message
			"""
			We couldn't load your tickets. Please try again.
			"""

	@automation-pending
	@error
	@smoke
	Scenario: The user retries after ticket retrieval fails
		Given the My Tickets list request fails
		And the user is on the My Tickets page
		And the user sees the My Tickets load error message
			"""
			We couldn't load your tickets. Please try again.
			"""
		When the user chooses the "Try Again" button
		Then the user sees at least 1 ticket card
