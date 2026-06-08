@event @e2e @web
Feature: Event detail page

  Background:
    Given the user opens the the app app
    And the user is on an event detail page

  @automation @smoke
  Scenario: Event information matches the listing choice
    When the user chooses an event from the listing
    Then the event detail page appears within 1000 ms
    And the event title shows the chosen event title within 750 ms
    And the venue name shows the venue name for the chosen event within 750 ms
    And the event date shows the event date for the chosen event within 750 ms
    And the event time shows the event time for the chosen event within 750 ms
    And the displayed price shows the price for the chosen event within 750 ms

  @automation @smoke @seat-map
  Scenario: Seat map highlights the listing seat
    Then the event detail seating map appears within 1000 ms
    And the seat with data-testid='listing-seat' shows a highlighted state with a blue outline
    And the highlighted seat tooltip shows the listing price in USD format within 750 ms
    And the price appears in the format "$XX.XX" in the seat label

  @automation @smoke @seat-map
  Scenario: Seat map interaction updates the active seat
    Given the seating map is visible and fully loaded
    And one seat pin shows a highlighted state
    When the user presses a seat pin in a different price zone
    Then the new seat pin shows a highlighted state within 500 ms
    And the earlier seat pin shows a normal state within 500 ms
    And the ticket summary updates to show the new seat location and availability within 500 ms
    And the displayed price updates to match the new seat price within 500 ms
    # Edge case: Pressing the same seat pin doesn't trigger updates (no state change occurs)

  @automation @smoke
  Scenario: Continue button routes to checkout
    Given the user views a ticket breakdown on the event detail page
    When the user presses the Continue button
    Then the checkout page appears within 1000 ms

  @smoke @manual
  Scenario: Back navigation restores listing context
    When the user presses the event detail back button
    Then the event listing page from the Background appears within 500 ms
    And the event card for the previously selected event shows a selected indicator within 500 ms
    And the selected indicator appears as a checkmark icon or highlight

  @error @seat-map @manual
  Scenario: User attempts to select an unavailable seat
    Given the user views the seating map on the event detail page
    And a seat becomes unavailable
    When the user activates the unavailable seat pin
    Then an error message appears within 1000 ms
    And the error message indicates the seat is unavailable
    And the seat pin shows an unavailable state
    And the ticket breakdown panel doesn't appear

  @error @resilience @seat-map @manual
  Scenario: Seat map fails to load and shows error
    Given the user opens the event detail page from a listing
    And the seat map request fails
    Then an error message appears within 5000 ms
    And the error message indicates a loading failure
    And a retry button appears

  @error @resilience @seat-map @manual
  Scenario: Seat map retry succeeds after failure
    Given the user opens the event detail page from a listing
    And the seat map request fails
    And an error message appears
    And a retry button appears
    When the user presses the retry button
    Then the event detail seating map appears within 10000 ms
    And the seating map shows available seats

  @error @resilience @manual
  Scenario: Checkout page fails to load and shows error
    Given the user views a ticket breakdown on the event detail page
    And the checkout navigation request fails
    When the user presses the Continue button
    Then an error message appears within 2000 ms
    And the error message indicates a navigation failure
    And a retry button appears
    And the user remains on the event detail page

  @error @resilience @manual
  Scenario: Checkout page retry succeeds after failure
    Given the user views a ticket breakdown on the event detail page
    And the checkout navigation request fails
    And the user presses the Continue button
    And an error message appears
    And a retry button appears
    When the user presses the retry button
    Then the checkout page appears within 5000 ms
    And the checkout page shows the selected seat
    And the checkout page shows the selected price

  @error @navigation @manual
  Scenario: Back navigation when the listing context expires
    Given the user opens the event detail page from a listing
    And the listing context expires
    When the user presses the event detail back button
    Then the event listing page appears within 1000 ms
    And the listing choice doesn't show a selected state within 500 ms
    And the user sees the default listing view within 500 ms
