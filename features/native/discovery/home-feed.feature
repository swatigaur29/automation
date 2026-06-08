@e2e
@discovery
@native

Feature: Home Feed on Discover Page

  Background:
    Given the native user opens the the app app
    And the native user is on the Discover screen
    And the native Home Feed appears within 5 seconds

  @automation
  Scenario: Home Feed shows core event sections
    Then the user sees the following native Home Feed sections:
      | Popular Events        |
      | Teams Nearby          |
      | Top Artists           |
      | Events Under $50      |
      | This Weekend          |
      | Just Announced        |
      | Other Categories      |
    And each visible native Home Feed section shows content

  @automation
  Scenario Outline: Tap See All for a Home Feed section
    Given the native Home Feed "<section>" section is visible
    When the native user presses the "See All" button for the Home Feed "<section>" section
    Then the native Home Feed "<section>" destination appears within 1000 ms
    And at least one native event card appears in the list
    Examples:
      | section               |
      | Recently viewed        |
      | Popular Events        |
      | Events Under $50      |
      | This Weekend          |
      | Just Announced        |

  @automation
  Scenario Outline: Open an event from an event collection section
    Given the native Home Feed "<section>" section is visible
    When the native user presses an event card inside the Home Feed "<section>" section
    Then the native event screen opens within 1000 ms
    And the native event name is visible
    And the native event date is visible

    Examples:
      | section               |
      | Recently viewed        |
      | Popular Events        |
      | Events Under $50      |
      | This Weekend          |
      | Just Announced        |

  @automation
  Scenario: Open an event from Your Favorites section
    Given the native user completes authentication
    And the native user added at least one event to favorites
    And the native Home Feed "Your Favorites" section is visible
    When the native user presses an event card inside the Home Feed "Your Favorites" section
    Then the native event screen opens within 1000 ms
    And the native event name is visible
    And the native event date is visible

  @automation
  Scenario Outline: Open an other category section
     Given the native Home Feed "Other Categories" section is visible
     When the native user presses the "<category>" category
     Then the native "<category>" category screen appears within 1000 ms
     And native event listings for "<category>" are visible

     Examples:
      | category      |
      | Sports        |
      | Music         |
      | Shows         |

  @automation
  @smoke
  Scenario: Top Artists section shows event count for each performer
    Given the native Home Feed "Top Artists" section is visible
    Then each native performer card shows the performer name
    And each native performer card shows the event count

  @automation
  @smoke
  Scenario: Teams Nearby section shows event count for each team
    Given the native Home Feed "Teams Nearby" section is visible
    Then each native team card shows the team name
    And each native team card shows the event count

  @automation
  Scenario Outline: Open a card from collection section
    Given the native Home Feed "<section>" section is visible
    When the native user presses a <card_type> card inside the Home Feed "<section>" section
    Then the native <destination_screen> opens within 1000 ms
    And the native <name_type> is visible
    And the native event list for the <card_type> is visible
    Examples:
      | section      | card_type | destination_screen        | name_type      |
      | Top Artists  | performer | performer schedule screen | performer name |
      | Teams Nearby | team      | team screen                 | team name      |

  @automation
  @smoke
  Scenario Outline: Your Favorites section visibility based on auth state
    Given the native Home Feed user is <auth_state>
    And the native user <favorites_state>
    Then the native Home Feed "Your Favorites" section is <visibility_state>
    Examples:
      | auth_state      | favorites_state                    | visibility_state |
      | authenticated   | added at least one item to favorites | visible          |
      | authenticated   | didn't add any items to favorites  | not visible      |
      | unauthenticated | didn't add any items to favorites  | not visible      |

  @automation
  @smoke
  Scenario: Your Favorites section shows content when visible
    Given the native user completes authentication
    And the native user added at least one event or team to favorites
    Then the native Home Feed "Your Favorites" section is visible
    And the native heading "Your Favorites" is visible
    And at least one native favorite card appears
    And each native favorite card shows the favorite item name

  @automation
  @smoke
  Scenario: Your Favorites section shows event count for each performer
    Given the native user completes authentication
    And the native user added at least one performer to favorites
    When the native user presses the "Your Favorites" section "See All" link
    Then the native "Your Favorites" screen is visible
    And the native user sees a performer favorite card
    And the native performer favorite card shows the event count

  @automation
  @smoke
  Scenario: Recently viewed section appears with content
    Given the native user viewed at least one event
    Then the native Home Feed "Recently viewed" section is visible
    And the native heading "Recently viewed" is visible
    And at least one native event card appears in "Recently viewed"
    And each native event card shows event name, date, venue, and price
    And at least one native event card matches a viewed event

  @automation
  Scenario: Recently viewed section shows most recent events first
    Given the native user viewed at least two events
    And the native Home Feed "Recently viewed" section is visible
    Then the events in the native "Recently viewed" section appear in order by most recently viewed first

  @automation
  @smoke
  Scenario Outline: Section appears with content
    Then the native Home Feed "<section>" section is visible
    And the native heading "<section>" is visible
    And at least one native event card appears in "<section>"
    And each native event card shows event name, date, venue, and price
    Examples:
      | section               |
      | Popular Events        |
      | Events Under $50      |
      | Just Announced        |

  @automation
  Scenario: Scroll through Popular Events section
    Given the native Home Feed "Popular Events" section is visible
    When the native user scrolls horizontally in the Home Feed "Popular Events" section
    Then more native event cards become visible
    And no duplicate native events appear

  @automation
  @smoke
  Scenario: the app Guarantee UI elements are visible
    Then the native the app Guarantee icon is visible
    And the native "Lowest Price Guarantee" badge is visible
    And the native "Event Cancellation Protection" badge is visible
    And the native "On-time ticket delivery" badge is visible

  @automation
  @smoke
  Scenario: This Weekend section appears with event cards
    Then the native Home Feed "This Weekend" section is visible
    And the native heading "This Weekend" is visible
    And at least one native weekend event card appears
    And each native event card falls within the weekend date range

  @automation
  Scenario: This Weekend section shows only weekend events
    Given the native Home Feed "This Weekend" section is visible
    Then all events in the native "This Weekend" section occur on Friday, Saturday, or Sunday of the current week
    And each native event card shows event name, date, time, and venue

  @automation
  Scenario: Just Announced section shows newly announced events
    Given the native Home Feed "Just Announced" section is visible
    Then each event in the native "Just Announced" section shows an announcement date within the last 7 days
    And each native event card shows an announcement badge

  @automation
  @smoke
  Scenario: Other Categories section appears
    Then the native Home Feed "Other Categories" section is visible
    And the native heading "Other Categories" is visible
    And at least one native category card or tag appears
    And each native category shows the category name

  @automation
  Scenario: Other Categories section shows category options
    Given the native Home Feed "Other Categories" section is visible
    Then the following native categories are visible:
      | Sports |
      | Music  |
      | Shows  |

  @manual
  Scenario: Handle network failure when loading Home Feed
    Given the user opens the Home Feed
    When the tester disables network connectivity
    Then the user sees an error state:
      """
      Can't connect
      You appear to be offline
      """
    And the user sees offline placeholders instead of event cards
    And the tester re-enables network connectivity
    And the user presses the "Retry" button
    And the Home Feed appears successfully within 1000 ms

  @manual
  Scenario: Scroll through Home Feed sections
    When the user scrolls down the Home Feed
    Then new sections load progressively as the user scrolls
    And no layout shifting or overlapping occurs
