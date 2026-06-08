# cspell:words the app
@e2e
@discovery
@web
@mobile-web

Feature: Mobile web Home Feed on Discover Page

  Background:
    Given the user opens the mobile web Home Feed
    And the mobile web Home Feed appears within 5 seconds

  @automation
  @smoke
  Scenario: Home Feed shows core public event sections
    Then the user sees the following mobile web Home Feed sections:
      | Popular Events   |
      | Teams Nearby     |
      | Top Artists      |
      | Events Under $50 |
      | This Weekend     |
      | Categories       |
    And each visible mobile web Home Feed section shows content

  @automation
  Scenario Outline: Mobile web Home Feed opens an event from a collection section
    Given the mobile web Home Feed "<section>" section is visible
    When the user presses an event card inside the mobile web Home Feed "<section>" section
    Then the mobile web event screen opens within 1000 ms
    And the mobile web event name is visible
    And the mobile web event date is visible

    Examples:
      | section          |
      | Popular Events   |
      | Events Under $50 |
      | This Weekend     |

  @automation
  @smoke
  Scenario: Mobile web Home Feed Top Artists shows event count for each performer
    Given the mobile web Home Feed "Top Artists" section is visible
    Then each mobile web performer card shows the performer name
    And each mobile web performer card shows the event count

  @automation
  @smoke
  Scenario: Mobile web Home Feed Teams Nearby shows event count for each team
    Given the mobile web Home Feed "Teams Nearby" section is visible
    Then each mobile web team card shows the team name
    And each mobile web team card shows the event count

  @automation
  Scenario Outline: Mobile web Home Feed opens a performer or team card from a collection section
    Given the mobile web Home Feed "<section>" section is visible
    When the user presses a mobile web <card_type> card inside the "<section>" section
    Then the mobile web <destination_screen> opens within 1000 ms
    And the mobile web <name_type> is visible
    And the mobile web event list for the <card_type> is visible

    Examples:
      | section      | card_type | destination_screen        | name_type      |
      | Top Artists  | performer | performer schedule screen | performer name |
      | Teams Nearby | team      | team screen               | team name      |

  @automation
  @smoke
  Scenario: Mobile web Home Feed Recently Viewed appears with content
    Given the user viewed at least one mobile web event
    Then the mobile web Home Feed "Recently Viewed" section is visible
    And at least one mobile web event card appears in "Recently Viewed"
    And each mobile web event card shows event name, date, venue, and price
    And at least one mobile web event card matches a viewed event

  @automation
  Scenario: Mobile web Home Feed Recently Viewed shows most recent events first
    Given the user viewed at least two mobile web events
    And the mobile web Home Feed "Recently Viewed" section is visible
    Then the events in the mobile web Recently Viewed section appear in order by most recently viewed first

  @automation-pending
  Scenario: Mobile web Home Feed omits Recently Viewed without viewing history
    Given the user cleared mobile web recently viewed history
    When the user opens the mobile web Home Feed
    Then the mobile web Home Feed "Recently Viewed" section isn't visible

  @automation-pending
  @smoke
  Scenario Outline: Mobile web Home Feed controls Your Favorites by auth state
    Given the mobile web user is <auth_state>
    And the mobile web user <favorites_state>
    Then the mobile web Home Feed "Your Favorites" section is <visibility_state>

    Examples:
      | auth_state      | favorites_state                         | visibility_state |
      | authenticated   | added at least one item to favorites    | visible          |
      | authenticated   | didn't add any items to favorites       | not visible      |
      | unauthenticated | didn't add any items to favorites       | not visible      |

  @automation-pending
  @smoke
  Scenario: Mobile web Home Feed shows Your Favorites content
    Given the mobile web user completes authentication
    And the mobile web user added at least one event or team to favorites
    Then the mobile web Home Feed "Your Favorites" section is visible
    And at least one mobile web favorite card appears
    And each mobile web favorite card shows the favorite item name

  @automation-pending
  Scenario: Mobile web Home Feed opens events from Your Favorites
    Given the mobile web user completes authentication
    And the mobile web user added at least one event to favorites
    And the mobile web Home Feed "Your Favorites" section is visible
    When the user presses an event card inside the mobile web Home Feed "Your Favorites" section
    Then the mobile web event screen opens within 1000 ms
    And the mobile web event name is visible
    And the mobile web event date is visible

  @automation
  @smoke
  Scenario Outline: Mobile web Home Feed section appears with content
    Then the mobile web Home Feed "<section>" section is visible
    And at least one mobile web event card appears in "<section>"
    And each mobile web event card shows event name, date, venue, and price

    Examples:
      | section          |
      | Popular Events   |
      | Events Under $50 |

  @automation
  Scenario: Mobile web Home Feed scrolls through Popular Events
    Given the mobile web Home Feed "Popular Events" section is visible
    When the user scrolls horizontally in the mobile web Home Feed "Popular Events" section
    Then more mobile web event cards become visible
    And no duplicate mobile web events appear

  @automation
  @smoke
  Scenario: Mobile web Home Feed shows the app Guarantee UI elements
    Then the mobile web the app Guarantee icon is visible
    And the mobile web "No Hidden Fees" badge is visible
    And the mobile web "Lowest Price Guarantee" badge is visible
    And the mobile web "Zone Deals" badge is visible

  @automation
  @smoke
  Scenario: Mobile web Home Feed This Weekend appears with event cards
    Then the mobile web Home Feed "This Weekend" section is visible
    And at least one mobile web weekend event card appears
    And each mobile web event card falls within the weekend date range

  @automation
  Scenario: Mobile web Home Feed This Weekend shows only weekend events
    Given the mobile web Home Feed "This Weekend" section is visible
    Then all events in the mobile web "This Weekend" section occur on Friday, Saturday, or Sunday of the current week
    And each mobile web event card shows event name, date, time, and venue

  @automation
  @smoke
  Scenario: Mobile web Home Feed Categories appears
    Then the mobile web Home Feed "Categories" section is visible
    And at least one mobile web category card or tag appears
    And each mobile web category shows the category name

  @automation
  Scenario: Mobile web Home Feed Categories shows category options
    Given the mobile web Home Feed "Categories" section is visible
    Then the following mobile web categories are visible:
      | NFL Football |
      | Concerts     |
      | Comedy       |

  @manual
  Scenario: Mobile web Home Feed handles network failure when loading
    Given the user opens the mobile web Home Feed
    When the tester disables network connectivity
    Then the user sees an error state:
      """
      Can't connect
      You appear to be offline
      """
    And the user sees offline placeholders instead of event cards
    And the tester re-enables network connectivity
    And the user presses the "Retry" button
    And the mobile web Home Feed appears successfully within 1000 ms

  @automation-pending
  @error
  Scenario: Mobile web Home Feed recovers after service error
    Given the mobile web Home Feed service returns an error on the first request only
    When the user opens the mobile web Home Feed
    Then the user sees a mobile web Home Feed error state
    And the user presses "Retry"
    And the mobile web Home Feed appears successfully within 1000 ms

  @automation-pending
  Scenario: Mobile web Home Feed shows empty section messaging
    Given the mobile web Home Feed "Events Under $50" section returns no events
    When the user opens the mobile web Home Feed
    Then the mobile web Home Feed "Events Under $50" empty state is visible
    And the mobile web Home Feed "Events Under $50" empty state shows message "No events available right now"
    And no mobile web event cards appear in "Events Under $50"

  @manual
  Scenario: Mobile web Home Feed scrolls through sections
    When the user scrolls down the mobile web Home Feed
    Then new sections load progressively as the user scrolls
    And no layout shifting or overlapping occurs
