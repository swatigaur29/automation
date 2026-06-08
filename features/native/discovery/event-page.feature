# cspell:words Beyoncé,Braden,Knicks
@e2e
@event
@native
Feature: Users navigate to team, performer, and venue pages to view related events.

  Background:
    Given the native user opens the the app app
    And the native user is on the Discover screen
    And the native search bar labeled "Team, performer or venue" appears
    And the native Discover screen renders within 1000 ms

  @automation
  Scenario Outline: User opens a Team page from search results
    When the native user searches for "<team_name>"
    And the native user chooses "<team_name>" from the search suggestions
    Then the native Team page for "<team_name>" is visible
    And the native header shows the team name "<team_name>"
    And a native background hero image for the team is visible
    # "Nearby" appears only when there are events in the user's current metro; "Parking" when parking events exist
    And the native tab "All Events" is visible
    And the native event list is visible within 1000 ms
    And each native event in the list shows:
      | date |
      | day  |
      | event title |
      | Get in price |
      | time |
      | city |
      | venue name |

    Examples:
      | team_name      |
      | Atlanta Hawks  |
      | LA Lakers      |
      | Chicago Bulls  |

  @automation
  Scenario Outline: Switch tabs on a Team page
    Given the native user is on the Team page for "<team_name>"
    And the native "Nearby" tab shows home team events only
    When the native user presses on the "<tab_name>" tab
    Then the native "<tab_name>" tab shows selected state within 500 ms
    And the native "<tab_name>" list is visible within 1000 ms
    And the native "<tab_name>" tab shows "<tab_content>"
    Examples:
      | team_name     | tab_name    | tab_content                        |
      | Atlanta Hawks | All Events  | both home and away team events    |
      | New York Yankees | Parking   | parking events                     |

  @automation
  Scenario Outline: Open an event from the Team page
    Given the native user is on the Team page for "<team_name>"
    When the native user presses on the first event in the list
    Then the native Event page opens within 1000 ms
    And the native Event page shows:
      | listings |
      | date |
      | time |
      | price |
      | venue |
      | seating map is visible when available for the event |
    And the native back button is visible

    Examples:
      | team_name     |
      | Atlanta Hawks |
      | Memphis Grizzlies |

  @automation
  Scenario Outline: User opens a Performer Schedule page from search results
    When the native user searches for "<performer>"
    And the native user chooses "<performer>" from search results
    Then the native Performer page for "<performer>" is visible
    And the native header shows "<performer>"
    And the native image of the performer or banner is visible
    # "Nearby" appears only when there are events in the user's current metro
    And the native tab "All Events" is visible

    Examples:
      | performer     |
      | Tyler Braden  |
      | Taylor Swift  |
      | Drake         |

  @automation
  Scenario Outline: User opens a Venue page from search results
    When the native user searches for "<venue>"
    And the native user chooses "<venue>" from the search suggestions
    Then the native Venue page shows the name "<venue>"
    And the native venue banner image is visible
    And the native tab "All Events" is visible
    And the native tab "All Events" shows selected state by default
    And the native list is visible within 1000 ms

    Examples:
      | venue         |
      | Madison Live  |
      | Staples Center |
      | Red Rocks Amphitheatre |

  @automation
  Scenario Outline: Venue page shows complete event information
    Given the native user is on the Venue page for "<venue>"
    Then each native event row shows:
      | date |
      | day |
      | event name |
      | time |
      | city |
      | venue name |
      | Get in price |

    Examples:
      | venue        |
      | Madison Live |
      | House of Blues |

  @automation
  Scenario Outline: Open an event from Venue page
    Given the native user is on the Venue page for "<venue>"
    When the native user presses an event
    Then the native Event page opens within 1000 ms
    And the native event title, listings, date, time, venue, and price match the selected event

    Examples:
      | venue        |
      | Madison Live |
      | The Fillmore |

  @automation
  Scenario Outline: Back navigation returns to previous page
    Given the native user is on the "<page_type>" page for "<entity>"
    When the native user presses the back button
    Then the native user returns to the "<previous_page>" within 500 ms

    Examples:
      | page_type | entity         | previous_page   |
      | team      | Atlanta Hawks  | Discover page   |
      | performer | Tyler Braden   | Discover page   |
      | venue     | Madison Live   | Discover page   |

  @automation
  Scenario Outline: Metro selection persists across entity pages
    Given the native user sets metro to "<metro>"
    And the native user opens the "<page_type>" page for "<entity>"
    Then all native listed events have metro equal to "<metro>"

    Examples:
      | metro     | page_type | entity         |
      | Atlanta   | team      | Atlanta Hawks  |
      | Nashville | performer | Tyler Braden   |
      | Austin    | venue     | Moody Center   |

  @manual
  Scenario Outline: Handle network failure when loading entity pages
    When the user opens the "<page_type>" page for "<entity>"
    And the network connection becomes unavailable
    Then the user sees an error state
      """
      Can't connect
      You appear to be offline
      """
    And the user sees a retry option
    And the network connection becomes available
    And the user retries
    And the "<page_type>" page for "<entity>" is visible

    Examples:
      | page_type | entity         |
      | team      | Atlanta Hawks  |
      | performer | Tyler Braden   |
      | venue     | Madison Live   |
