@native
@discovery
@navigation
Feature: Native Ask tab

  Background:
    Given the Ask tab user opens the native app

  @automation
  @smoke
  @p1
  Scenario: User opens Ask from the tab bar
    Given the Ask tab user is on the Discover screen
    And the Ask tab user sees "Ask" in the tab bar
    When the Ask tab user presses "Ask" in the tab bar
    Then the Ask tab user sees the Ask screen within 1000 ms
    And the Ask tab user sees the tab bar with Ask active

  @manual
  @p1
  Scenario: User submits an Ask request and sees ticket recommendations
    # Blocker: native Ask composer, response, recommendation field selectors, and a deterministic recommendation service hook are missing.
    Given the user is on the Ask screen
    And the user's next request will show matching recommendations
    When the user enters "Find Warriors tickets this weekend"
    And the user submits the Ask request
    Then the user sees an Ask response within 5 seconds
    And the user sees ticket recommendations
    And each ticket recommendation includes:
      | Event name |
      | Date       |
      | Venue      |
      | Price      |

  @manual
  @p2
  Scenario: User sees a no-result response for an unsupported Ask request
    # Blocker: no deterministic native service hook exists to force a no-result Ask response, and no-result UI selectors are missing.
    Given the user is on the Ask screen
    And the user's next request will show no matching recommendations
    When the user enters "Find tickets for a private rehearsal tonight"
    And the user submits the Ask request
    Then the user sees a no-result message within 5 seconds
    And the user sees a suggestion to broaden the request within 5 seconds
    And the user remains on the Ask screen within 5 seconds

  @manual
  @p2
  @error
  Scenario: User sees an error when Ask returns an error
    # Blocker: no deterministic native service hook exists to force an Ask error, and error/retry UI selectors are missing.
    Given the user is on the Ask screen
    And the user's next request will show an Ask error
    When the user enters "Find Yankees tickets this week"
    And the user submits the Ask request
    Then the user sees an Ask error message within 5 seconds
    And the user sees retry guidance within 5 seconds
    And the user remains on the Ask screen within 5 seconds

  @automation
  @p1
  Scenario: User returns from Ask to another native tab
    Given the Ask tab user is on the Ask screen
    And the Ask tab user sees the Ask screen within 1000 ms
    When the Ask tab user presses "Discover" in the tab bar
    Then the Ask tab user sees the Discover screen within 1000 ms
    And the Ask tab user sees the tab bar with Discover active
