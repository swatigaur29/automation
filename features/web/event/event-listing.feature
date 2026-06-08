@event @e2e @web
Feature: Event listing page
  Background:
    Given the user is on the home page
    And the user chooses an event from the "Popular Events" section
    And the user sees the event page for the selected event
    And the event page opens successfully

  @automation @smoke @seat-map
  Scenario: Seating map and top deals appear on the event page
    Given the user is on the event page
    Then the event title appears within 1000 ms
    And the seating map appears within 1000 ms
    And the "Top Deals on the app" list appears within 1000 ms
    And each deal shows a price and a section or row label

  @automation @smoke
  Scenario: Scroll right through top deals using horizontal slider
    Given the user is on the event page
    And the "Top Deals on the app" list shows at least one deals
    When the user scrolls the deals horizontally to the right
    Then at least 1 deals appear in the "Top Deals on the app" section
    And the initial deals scroll out of view

  @automation @smoke
  Scenario: Return to initial top deals after scrolling left
    Given the user is on the event page
    And the "Top Deals on the app" list shows two or more deals
    And the user scrolls the deals horizontally to the right
    When the user scrolls the deals horizontally to the left
    Then the initial deals appear again

  @automation @smoke
  Scenario: Select a listing from the horizontal slider and open the listing page
    Given the user is on the event page
    And the "Top Deals on the app" horizontal slider appears within 1000 ms
    When the user chooses a deal from the horizontal slider
    Then the listing page opens
    And the listing page shows the price shown in the slider
    And the seating map appears on the listing page within 1000 ms

  @automation @smoke @seat-map
  Scenario: Scroll seating map vertically to view all sections
    Given the user is viewing the seating map
    And the seating map shows distinct seat sections
    When the user scrolls the seating map downward
    Then the map reveals seat pins from lower sections

  @automation @smoke
  Scenario: Select a listing from vertical scroll and open the listing page
    Given the user is on the event page
    And the user scrolls down to view more listings
    When the user chooses a listing card from the event page
    Then the listing page opens
    And the event title shows the expected event name
    And the event price shows the expected price
    And the seating map shows the section labels and seat pin positions from the listing preview within 1000 ms

  @automation @smoke @seat-map
  Scenario: Review a deal and locate the matching seat on the map
    Given the user is on the event page
    And the "Top Deals on the app" list appears within 1000 ms
    When the user hovers over a deal in the list
    Then the matching seat pin highlights on the seating map
    And the deal price and seat location remain visible in the list

  @automation @smoke @seat-map
  Scenario: Display ticket details when viewing seat details on the map
    Given the user is viewing the seating map
    And two or more seat pins appear on the map within 1000 ms
    When the user views seat details on the map for a pin
    Then the ticket information appears
    And the ticket information includes the price
    And the ticket information includes the seat section and row
    And the ticket information includes any applicable fees
    And the ticket information includes available discounts if any

  @automation @smoke @seat-map
  Scenario: Interactive seat map pin selection shows detailed breakdown
    Given the user is viewing the seating map
    When the user activates a seat pin showing a price
    Then a detailed ticket breakdown appears
    And the breakdown shows the base ticket price
    And the breakdown shows applicable fees
    And the breakdown shows any discount applied
    And the breakdown shows the seat location including section, row, and seat number
    And the breakdown shows the total price

  @automation @smoke @seat-map
  Scenario: Seat pins appear across different sections
    Given the user is on the event page
    And the seating map fully renders
    When the user views the seating map
    Then two or more seat pins appear across different sections

  @automation @smoke @seat-map
  Scenario: Open a top deal and view details
    Given the "Top Deals on the app" list appears within 1000 ms
    When the user hovers over a deal in the list
    Then the seat map entry shows section, row, and price
    And the related seat pin on the map highlights

  @automation @smoke @seat-map
  Scenario: Seat pin selection from the event page map opens the listing page with selected seat
    Given the user is viewing the seating map
    When the user chooses a seat pin showing a price
    Then the listing page appears within 1000 ms
    And the ticket summary shows the selected seat location within 1000 ms
    And the ticket summary shows the ticket price and fees

  @automation @smoke
  Scenario: View schedule panel when selecting a date
    Given the user is on the event page
    When the user opens the schedule section
    Then the schedule panel appears
    And the schedule shows tickets for upcoming events
    And each match shows the date, time, venue, and price

  @automation @smoke
  Scenario: Open the listing page from the schedule panel
    Given the user is on the event page
    And the user opens the schedule section
    And the schedule panel appears
    When the user chooses a match from the schedule
    Then the listing page opens for that match

  @automation @smoke
  Scenario: Change ticket quantity from the seat selection
    Given the user chooses a seat with a price
    When the user activates the seat to view ticket options
    Then the "Ticket Quantity" panel appears
    And the panel shows quantity options
    And each option shows the ticket count label
    And one option appears selected by default

  @automation @smoke
  Scenario: Listing page shows header and key sections after selection
    Given the user chooses a listing from the event page
    When the listing page finishes loading
    Then the event title appears at the top of the page within 1000 ms
    And the venue name appears below the title within 1000 ms
    And the schedule section shows the selected date, time, and section/row information
    And the price shows an "Includes Fees" label

  @automation @smoke
  Scenario: Listing page shows Special Deal badge for qualifying offer
    Given the user chooses a listing from the event page
    And the chosen offer qualifies for a "Special Deal" badge
    When the listing page finishes loading
    Then a "Special Deal" badge appears within 1000 ms

  @automation @smoke
  Scenario: Listing page shows seating map and deal correspondence after selection
    Given the user chooses a listing from the event page
    When the listing page finishes loading
    Then the page shows a seats indicator with available ticket count
    And the seating map appears on the right side of the page within 1000 ms
    And the selected deal on the left corresponds to a highlighted seat pin on the map

  @automation @smoke @seat-map
  Scenario: Unavailable seats show as inactive on seating map
    Given the user is on the event page
    And the seating map appears within 1000 ms
    And test data marks at least one seat pin as unavailable
    When the user views that unavailable seat pin on the seating map
    Then those seat pins show as inactive
    And the user is unable to choose inactive seat pins
    And the user sees that the seat is unavailable

  @automation @smoke @seat-map
  Scenario: Seating map renders correctly with extreme price variations
    Given the user is on the event page
    And the seating map includes seats with different prices
    When the user views the seating map
    Then the highest visible seat price is greater than the lowest visible seat price
    And both price labels remain readable on the seating map

  @automation @smoke @seat-map
  Scenario: Seating map handles viewport resize
    Given the user is on the listing page and the seating map appears
    When the user resizes the browser window
    Then the seating map resizes to fit the viewport
    And all seat pins remain in view and clickable
    And the pricing labels remain readable
    And horizontal and vertical scrolling still works

  @automation @smoke
  Scenario: Horizontal slider shows empty state with no deals
    Given the user is on the event page
    And the "Top Deals on the app" slider shows no deals
    When the page finishes loading
    Then the message "No deals available" appears
    And no deal cards appear in the slider section

  @automation @smoke @seat-map
  Scenario: Debounced seat selection
    Given the user is on the event page and the seating map appears
    When the user chooses a seat pin showing a price
    And the user immediately chooses a different seat pin
    Then only the last chosen seat remains selected

  @automation @smoke @seat-map
  Scenario: Hovering over deal with no corresponding seat pin
    Given the user is on the event page
    And a data inconsistency exists where a deal exists but no seat pin exists
    When the user hovers over the orphaned deal
    Then no seat pin highlights
    And the page remains responsive
    And the orphaned deal remains visible
    And no seat selection appears for that deal

  @automation @smoke @seat-map
  Scenario: Map zoom in interactions update listings and seat pins
    Given the user is on the event page for an event with a large inventory
    And the event page finishes loading
    And the user switches to "Map" view
    And the seating map fully renders with many seat pins in view
    When the user performs a pinch-zoom gesture
    Then the map zooms in and shows more detailed seat pins in the zoomed area
    And listing pins appear for the zoomed area

  @automation @smoke @seat-map
  Scenario: Map zoom out interactions update listings after user zoomed in
    Given the user is on the event page for an event with a large inventory
    And the user already zoomed in on the seating map
    When the user presses the "-" zoom button
    Then the map zooms out and higher-level markers appear
    And some detailed listings disappear from view
    And new aggregated markers appear

  @automation @smoke
  Scenario: Back button redirects to previous page
    Given the user is on the event page
    When the user presses the back button
    Then the user returns to the previous Discover page
    And the page restores its previous state

  @automation @smoke @seat-map
  Scenario: Reset button resets seat map zoom to default
    Given the user is viewing the seating map
    And the user zoomed in on the seating map
    When the user presses the reset button
    Then the seating map zoom level returns to default
    And the user sees all seat pins
    And the user is able to zoom in again
    And the user is able to zoom out again

  @automation @smoke @seat-map
  Scenario: Map view toggle switch turns on map display and updates listings
    Given the event page opens successfully
    And the user sees the list view
    When the user moves the map toggle on
    Then the seating map appears
    And the visible listings change to match the current map area
    And visible seat pins appear on the map
    And the listings match the visible seat pins

  @automation @smoke @seat-map
  Scenario: Map view toggle switch returns to list-only view
    Given the event page opens successfully
    And the user sees the map view
    When the user moves the map toggle off
    Then the map hides
    And the list view returns to its previous state
    And the user still sees the displayed listings

  @automation @smoke @seat-map
  Scenario Outline: Seat perks show for applicable listings
    Given the user views listings on the seating map
    When the user views a listing with the <seat_perk> perk
    Then the <seat_perk> perk appears on the listing
    And the listing labels the perk as <seat_perk>

  # vale off
    Examples:
      | seat_perk                |
      | Aisle                    |
      | Club Access               |
      | First Row                 |
      | Food & Beverage Included  |
	      | Parking PASS Included     |
      | VIP Access                |
      | Wheelchair Accessible     |
  # vale on
