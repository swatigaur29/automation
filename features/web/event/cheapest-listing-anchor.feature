@event
@e2e
@web
@mobile-web
Feature: Mobile web cheapest listing anchor

  Background:
    Given the user opens a mobile web event with listings
    And the user opens mobile web list view

  @automation
  @smoke
  Scenario: Mobile web cheapest listing anchor appears before the standard list
    Then the mobile web cheapest listing anchor is visible at the top of list view
    And the mobile web cheapest listing anchor price matches the lowest listing price in the list
    And the mobile web cheapest listing anchor shows:
      | element            |
      | Lowest price label |
      | Section name       |
      | Section and row    |
      | Ticket quantity    |
      | Price              |
      | Includes Fees      |

  @automation
  @smoke
  Scenario: Mobile web cheapest listing anchor opens the lowest priced listing
    Given the mobile web cheapest listing anchor is visible
    When the user presses the mobile web cheapest listing anchor
    Then the listing page opens
    And the listing page shows the price shown in the cheapest listing anchor
