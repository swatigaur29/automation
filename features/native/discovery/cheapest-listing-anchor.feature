@e2e
@native
@listing
@event
Feature: Cheapest listing anchor helps users find the lowest event price

	@automation
	@smoke
	Scenario: User finds the cheapest listing at the top of list view
		Given the user is on an event screen with listings
		And the user opens list view
		Then the cheapest listing anchor is visible at the top of list view
		And the cheapest listing anchor price matches the lowest listing price in the list
		And the cheapest listing anchor shows:
			| element            |
			| Lowest price label |
			| Section name       |
			| Section & Row      |
			| Ticket quantity    |
			| Price              |
			| Includes Fees      |
		And the remaining listings keep the default list order below the anchor

	@automation
	@android
	Scenario Outline: User sees the cheapest listing anchor by authentication state
		Given the user is "<auth_state>"
		And the user is on an event screen with listings
		And the user opens list view
		Then the cheapest listing anchor is visible at the top of list view
		And the anchor price matches the lowest listing price for the event
		And the anchor action shows "<action_text>"

		Examples:
			| auth_state      | action_text |
			| authenticated   | Continue    |
			| unauthenticated | Continue    |

	@automation
	Scenario: User compares the anchored listing to the full list
		Given the user is on an event screen with listings
		And the user opens list view
		Then the first listing in list view is the cheapest listing anchor
		And the next listing begins the standard list results
		And the cheapest listing card also appears in its normal sorted position when list sorting includes it
		And all listing prices use the same fee presentation

	@automation
	@android
	Scenario Outline: User continues from the cheapest listing anchor to buy tickets
		Given the user is "<auth_state>"
		And the user is on an event screen with listings
		And the user opens list view
		When the user presses the cheapest listing anchor
		Then the user is on the <destination>
		And the selected listing details match the cheapest listing anchor
		And the user sees the cheapest listing details:
			| element            |
			| Event name         |
			| Venue name         |
			| Event date & time  |
			| Section name       |
			| Section & Row      |
			| Ticket quantity    |
			| Price              |
			| Includes Fees      |

		Examples:
			| auth_state      | destination             |
			| authenticated   | checkout path           |
			| unauthenticated | listing details screen  |

	@automation
	Scenario: User returns to list view after opening the cheapest listing
		Given the user is on an event screen with listings
		And the user opens list view
		And the user presses the cheapest listing anchor
		And the user is on the listing details screen
		When the user presses back
		Then the user returns to list view
		And the cheapest listing anchor remains visible at the top
		And the selected listing remains the lowest priced listing

	@manual
	@edge
	Scenario: List view omits the anchor when no listings remain for sale
		Given no listings remain for sale for the event
		When the user opens list view
		Then the cheapest listing anchor is absent
		And the user sees an empty listings message
		And the event information remains visible

	@manual
	@error
	Scenario: List view handles listing inventory failure
		Given listing inventory fails
		When the user opens list view
		Then the cheapest listing anchor is absent
		And the user sees an error state
			"""
			Can't connect
			You appear to be offline.
			"""
		And the user sees a retry option
