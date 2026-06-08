@e2e
@native
@seat-map
Feature: Native Seat Map & Ticket Drawer Behavior

	Background:
		Given the native user opens the the app app
		And the native user is on the Discover screen
		And the native user chooses an event
		And the native user is on the event screen
		And the seat map exists
		And the user sees the seat map with ticket pins
		And the ticket drawer is visible in peaking state

	@automation
	@smoke
	Scenario Outline: Seat map updates ticket pins as the user zooms in the map on mobile app
		When the user <action> the seat map
		Then the ticket pins are visible in the updated positions within 500 milliseconds
		And the user sees the ticket pins updated for the visible map region
		And the ticket drawer shows only default listings

		Examples:
			| action |
			| zooms in |
			| zooms out   |

	@automation
	Scenario Outline: User interacts with the ticket drawer in multiple states on mobile app
		Given the ticket drawer is in "<initial_state>" state
		When the user drags the drawer to the "<target_state>" position
		Then the drawer transition completes
		And the drawer reaches the "<target_state>" state
		And the seat map dimensions match the expected layout for "<target_state>" state
		And the seat map shows no overflow

		Examples:
			| initial_state  | target_state   |
			| minimized      | peaking        |
			| peaking        | fully expanded |
			| fully expanded | minimized      |

	@automation
	@smoke
	Scenario Outline: User chooses a ticket pin on the map on mobile app
		Given the native user is <auth_state>
		When the user presses a map ticket pin
		Then a ticket preview card appears in the drawer
		And the preview card shows:
			| element          |
			| Section name     |
			| Section & Row    |
			| Seat perks icons |
			| Total price      |
			| Includes Fees    |
			| Ticket thumbnail |
			| Close button     |

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario: User moves the drawer up and down
		Given the user presses a map ticket pin
		And a ticket preview card appears in the drawer
		And the user moves the drawer up
		And the drawer moves smoothly up
		When the user moves the drawer down
		Then the drawer reaches the collapsed state
		And the seat map is visible as before

	@automation
	Scenario Outline: Tapping another map pin updates the gallery view card on mobile app
		Given the native user is <auth_state>
		And a gallery view card is visible in the drawer
		When the user presses a different map pin
		Then the ticket preview card updates to show the new ticket details

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario: User sees deal indicators on ticket pins on mobile app
		Given the seat map shows ticket pins
		Then the user sees regular ticket pins with prices
		And the user sees deal ticket pins with green background
		And the user sees deal ticket pins with a star icon
		And the user sees the lowest price indicator with flame icon

	@automation
	@smoke
	Scenario Outline: User sees ticket deals in the drawer on mobile app
		Given the native user is <auth_state>
		And the ticket drawer is visible
		Then the user sees "Tickets from 🔥" text with a dynamically loaded starting price
		And the user sees deal cards in a horizontal scrollable list
		And each deal card shows:
			| element          |
			| Deal badge       |
			| Section name     |
			| Section & Row    |
			| Seat perks icons |
			| Price            |
			| Includes Fees    |
			| Ticket thumbnail |
		And all prices shown are dynamically loaded

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@smoke
	Scenario Outline: User chooses a ticket from the ticket drawer on mobile app
		Given the native user is <auth_state>
		And the ticket drawer is visible
		When the user presses a ticket deal card in the drawer
		Then the user is on the event details screen
		And the event details screen shows:
			| element              |
			| event name           |
			| venue name           |
			| stadium view image   |
			| delivery method      |
			| price with fees      |
			| payment plan info    |
			| event date & time    |
			| seat details         |
			| seat perks           |
			| CONTINUE button      |

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario Outline: User opens event details from ticket preview card on mobile app
		Given the native user is <auth_state>
		And a ticket preview card is visible in the drawer
		When the user presses the ticket preview card
		Then the user is on the event details screen
		And the user sees the same seat information

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario: User closes the ticket preview card on mobile app
		Given a ticket preview card is visible in the drawer
		When the user presses the close button on the preview card
		Then the ticket preview card disappears
		And the drawer returns to showing the deal cards list

	@automation
	Scenario: No tickets available in visible map region on mobile app
		When the user zooms the map into an empty region
		Then the map shows no ticket pins
		And the ticket drawer shows only the cheapest ticket available
		And the user sees the cheapest ticket with its price and details

	@manual
	Scenario Outline: Network failure during map updates on mobile app
		Given the native user is <auth_state>
		When the user zooms or moves the map
		And the network connection becomes unavailable
		Then the user sees an error message:
			"""
			Can't connect
			You appear to be offline.
			"""
		And the map pins don't update
		And the ticket drawer doesn't refresh

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	Scenario Outline: Map + drawer recover after network reconnects on mobile app
		Given the native user is <auth_state>
		And the user previously saw a network error
		When the network becomes available
		And the user moves or zooms the map again
		Then the map pins reload within 1000 milliseconds
		And the ticket drawer refreshes with updated ticket results

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario Outline: User switches from map view to list view on mobile app
		Given the native user is <auth_state>
		And the user is viewing the seat map
		When the user presses the drawer handle
		Then the list view shows all available tickets
		And each ticket card shows:
			| element          |
			| Deal tag         |
			| Section name     |
			| Section & Row    |
			| Seat perks icons |
			| Price            |
			| Includes Fees    |
			| Ticket thumbnail |

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario Outline: User switches from list view back to map view on mobile app
		Given the native user is <auth_state>
		And the user is viewing the ticket list
		When the native seat map user presses the "BACK TO MAP" button
		Then the user sees the seat map view
		And the ticket drawer is visible

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@smoke
	Scenario Outline: User proceeds to checkout from event details on mobile app
		Given the native user is <auth_state>
		And the native user opens the event details screen
		When the native seat map user presses the "CONTINUE" button
		Then the checkout screen is visible within 2000 milliseconds

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |
