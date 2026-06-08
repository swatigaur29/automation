@navigation
@native
Feature: Mobile Change Metro Selection

  Background:
    Given the native user opens the the app app
    And the native user is on the Discover screen

  @automation
  @smoke
  Scenario: Metro is automatically selected when the user opens the app
    Given the native user opens the app for the first time after installing the app
    Then the native user sees the closest metro near the location automatically selected
    And the native user sees the Discover screen sections show events for the selected metro

  @automation
  @smoke
  Scenario: The user opens the metro picker in the filters drawer
    Given the native user opens the filters drawer
    Then the native user sees the metro picker within 500 ms
    And the native user sees the title "Where?"
    And the native user sees:
      | Use Current Location button |
      | CANCEL button |
      | List of available metros   |

  @automation
  Scenario Outline: The user changes metro by scrolling to a city
    Given the native user opens the filters drawer
    And the native metro picker is visible
    When the native user scrolls to and chooses "<metro>"
    And the native user closes the filters modal
    Then the native user sees the metro at the top update to "<metro>" within 500 ms
    And the native user sees all Discover screen sections refresh for "<metro>" within 1 second:
      | Popular Events     |
      | Teams Nearby       |
      | Top Artists        |
      | Events Under $50   |
      | This Weekend       |
      | Just Announced     |

    Examples:
      | metro        |
      | Atlanta      |
      | Nashville    |
      | Knoxville    |
      | Austin       |

  @automation
  Scenario: The user presses Use Current Location and grants permission
    Given the native user opens the filters drawer
    And the native user sees the metro picker
    When the native user presses the metro picker "Use Current Location" button
    And the native user chooses "Allow"
    Then the native user sees the metro update based on the device location

  @automation
  Scenario: The user denies location permission - metro remains unchanged
    Given the native user opens the filters drawer
    And the native user sees the metro picker
    And the native user sees the current metro at the top
    When the native user presses the metro picker "Use Current Location" button
    And the native user chooses "Deny"
    Then the native user sees the metro remains unchanged

  @automation
  Scenario Outline: The user closes the metro picker without changes
    Given the native user opens the filters drawer
    And the native metro picker is visible under the title "Where?"
    When the native user presses on the current metro label
    And the native user <gesture>
    Then the native user returns to the Discover screen within 500 ms
    And the native user sees the metro remains unchanged

    Examples:
      | gesture                       |
      | presses on the "CANCEL" button |
      | swipes down                   |

  @automation
  Scenario Outline: The user switches back using "Return to <previous_metro>"
    Given the native user had metro set to "<previous_metro>"
    And the native user opens the filters drawer
    And the native metro picker is visible
    And the native "Return to <previous_metro>" option is visible
    When the native user presses on the "Return to <previous_metro>" option
    And the native user closes the filters modal
    Then the native user sees the metro update to "<previous_metro>" within 500 ms
    And the native user sees the Discover screen sections refresh for "<previous_metro>" within 1 second

    Examples:
      | previous_metro |
      | Seattle        |
      | Atlanta        |
      | Nashville      |

  @automation
  Scenario Outline: Metro persists when navigating through the app
    Given the native user sets the metro to "<metro>"
    When the native user goes to an event details screen
    And the native user returns to the Discover screen
    Then the native user sees the metro remains "<metro>"
    And the native user sees all Discover screen sections show events for "<metro>"

    Examples:
      | metro      |
      | Knoxville  |
      | Nashville  |
      | Austin     |

  @automation
  Scenario Outline: Metro persists after minimizing the app
    Given the native user sets the metro to "<metro>"
    And the native user puts the app in the background
    When the native user returns to the app
    Then the native user sees the Discover screen still shows "<metro>" within 1 second
    And the native user sees all Discover screen sections show events for "<metro>"

    Examples:
      | metro     |
      | Atlanta   |
      | Knoxville |
      | Austin    |

  @manual
  Scenario Outline: The user sets metro via deep link
    # cspell:ignore myapp
    Given the user opens the app via deep link "myapp:///metros/<metro_slug>"
    Then the user sees the metro at the top update to "<metro>" within 500 ms
    And the user sees all Discover screen sections show events for "<metro>" within 1 second:
      | Popular Events     |
      | Teams Nearby       |
      | Top Artists        |
      | Events Under $50   |
      | This Weekend       |
      | Just Announced     |

    Examples:
      | metro      | metro_slug  |
      # cspell:ignore losangeles newyork
      | Los Angeles| losangeles  |
      | New York   | newyork     |
      | Seattle    | seattle     |

  @manual
  Scenario Outline: Network fails when fetching events after metro change
    Given the user opens the filters drawer
    And the metro picker is visible
    And the network connection becomes unavailable
    When the user presses on "<target_metro>"
    Then the user sees the metro update to "<target_metro>" at the top within 500 ms
    And the user sees an error screen on the Discover page with:
      | Offline message |
      | Retry button    |
    And the user sees the metro remains "<target_metro>"

    Examples:
      | target_metro |
      | Seattle      |
      | Nashville    |
      | Austin       |

  @manual
  Scenario Outline: Retry fetching events after network reconnects
    Given the user changes metro to "<target_metro>"
    And the Discover screen shows an offline error
    And the network connection becomes available
    When the user presses the Retry button
    Then the user sees the Discover screen sections show events for "<target_metro>" within 2 seconds
    And the user sees the metro remains "<target_metro>"

    Examples:
      | target_metro |
      | Seattle      |
      | Nashville    |
      | Austin       |
