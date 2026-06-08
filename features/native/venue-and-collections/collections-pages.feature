# cspell:words Blackhawks
# Timeouts: use milliseconds only, for example 5000 ms. Tier: normal 2000 ms, slow 5000 ms.
@collections
@e2e
@native
Feature: Collections Pages for Teams and Performers
#	Browse team and performer schedule and event listings from Discover. Ensures fans can find events by team, see correct tabs and event cards, and recover from errors.

	Background:
		Given the native user opens the the app app
		And the Discover page appears

	@automation
	@smoke
	Scenario Outline: Schedule page includes default navigation tabs for <league> team
		Given the user is on the schedule page for "<team_name>"
		When the user views the schedule page
		Then the "All Events" tab appears within 5000 ms
		And the "Parking" tab appears within 5000 ms
		Examples:
			| league | team_name            |
			| NFL    | Dallas Cowboys       |
			| MLB    | San Francisco Giants |
			| NBA    | Los Angeles Lakers   |
			| NHL    | Chicago Blackhawks   |
			| MLS    | LA Galaxy            |

	@manual
	@smoke
	Scenario Outline: Schedule page includes Nearby tab for <league> team in matching metro
		Given the user's metro matches "<metro>"
		And the user is on the schedule page for "<team_name>"
		When the user views the schedule page
		Then the "Nearby" tab appears within 5000 ms
		Examples:
			| league | team_name            | metro         |
			| NFL    | Dallas Cowboys       | Dallas        |
			| MLB    | San Francisco Giants | San Francisco |
			| NBA    | Los Angeles Lakers   | Los Angeles   |
			| NHL    | Chicago Blackhawks   | Chicago       |
			| MLS    | LA Galaxy            | Los Angeles   |

	@automation @smoke
	Scenario Outline: Schedule page shows event cards for <league> team
		Given the user is on the schedule page for "<team_name>"
		When the user views the event list
		Then the "All Events" tab appears selected within 5000 ms
		And at least one event card appears within 5000 ms
		And each event card shows a date within 5000 ms
		And each event card shows a weekday within 5000 ms
		And each event card shows a name within 5000 ms
		And priced cards show a price within 5000 ms
		And each event card shows a time within 5000 ms
		And each event card shows a location within 5000 ms

		Examples:
			| league | team_name            |
			| NFL    | Dallas Cowboys       |
			| MLB    | San Francisco Giants |
			| NBA    | Los Angeles Lakers   |
			| NHL    | Chicago Blackhawks   |
			| MLS    | LA Galaxy            |

	@automation
	Scenario Outline: Schedule page includes events sorted by date for <league> team
		Given the user is on the schedule page for "<team_name>"
		And the "All Events" tab appears selected within 5000 ms
		When the user views the event list
		Then the events appear sorted chronologically by date within 5000 ms
		And the earliest upcoming event appears first within 5000 ms
		Examples:
			| league | team_name            |
			| NFL    | Dallas Cowboys       |
			| MLB    | San Francisco Giants |
			| NBA    | Los Angeles Lakers   |
			| NHL    | Chicago Blackhawks   |
			| MLS    | LA Galaxy            |

	@manual
	Scenario Outline: Schedule page retries loading events after transient failure for <league> team
		Given the user is on the schedule page for "<team_name>"
		And the "All Events" tab appears selected within 5000 ms
		When a transient network failure occurs
		Then an error message appears within 5000 ms
		And retry appears within 5000 ms
		And the user presses retry
		And events appear within 5000 ms

		Examples:
			| league | team_name      |
			| NFL    | Dallas Cowboys |

	@manual
	Scenario Outline: Schedule page behavior when device is offline for <league> team
		Given the user is on the schedule page for "<team_name>"
		And the "All Events" tab appears selected within 5000 ms
		When the device goes offline
		Then an offline error message appears within 5000 ms
		And retry appears within 5000 ms
		And the user presses retry
		And the device goes online
		And events appear within 5000 ms

		Examples:
			| league | team_name      |
			| NFL    | Dallas Cowboys |

	@automation
	Scenario Outline: Deep link to schedule page for <league> team
		Given the user opens a deep link to the schedule page for "<team_name>"
		When the schedule page appears
		Then the schedule page appears within 5000 ms
		And the team name appears prominently in the schedule page header within 5000 ms
		And at least one event card appears within 5000 ms

		Examples:
			| league | team_name            |
			| NFL    | Dallas Cowboys       |
			| MLB    | San Francisco Giants |
			| NBA    | Los Angeles Lakers   |
			| NHL    | Chicago Blackhawks   |
			| MLS    | LA Galaxy            |

	@automation
	Scenario: Schedule page includes league badge for MLB team
		Given the user is on the schedule page for "San Francisco Giants"
		When the user views the schedule page
		Then the "MLB" league badge appears within 5000 ms
		And the correct league name appears on the league badge within 5000 ms

	@manual
	Scenario Outline: Schedule page handles empty state when no events available for <league> team
		Given the user is on the schedule page for "<team_name>"
		And no events are available for the team
		When the user views the schedule page
		Then the empty state message appears within 5000 ms
		And the empty state message indicates no events are available within 5000 ms
		And a call-to-action to return later appears within 5000 ms

		Examples:
			| league | team_name            |
			| NFL    | Dallas Cowboys       |
			| MLB    | San Francisco Giants |
			| NBA    | Los Angeles Lakers   |
			| NHL    | Chicago Blackhawks   |
			| MLS    | LA Galaxy            |

	@automation
	Scenario Outline: Schedule page includes curated grouping header for <league> team
		Given the user is on the schedule page for "<team_name>"
		When the user views the schedule page
		Then the team logo or image appears in the schedule page header within 5000 ms
		And the team name appears prominently in the schedule page header within 5000 ms
		And the league name appears in the schedule page header within 5000 ms

		Examples:
			| league | team_name            |
			| NFL    | Dallas Cowboys       |
			| MLB    | San Francisco Giants |
			| NBA    | Los Angeles Lakers   |
			| NHL    | Chicago Blackhawks   |
			| MLS    | LA Galaxy            |
