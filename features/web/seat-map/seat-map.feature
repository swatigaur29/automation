@seat-map
@e2e
@web
Feature: Web seat map selection

	Background:
		Given the user opens the the app website
		And the user opens an event with seat map inventory

	@smoke
	Scenario: Seat map gives the user ticket choices
		Then the seating map appears on the listing page within 1000 ms
		And the user sees seat pins
		And the user sees listing cards
		And each listing card shows section
		And each listing card shows row
		And each listing card shows price

	@smoke
	Scenario: User chooses a section from the seat map
		When the user chooses an available seat map section
		Then the user sees listings for the selected section
		And the selected section appears active
		And listing cards show the selected section

	@p1
	Scenario: User zooms and pans the seat map
		Given the seating map appears on the listing page within 1000 ms
		When the user zooms the seat map to 150 percent
		And the user pans the seat map to the selected section
		Then the seating map shows 150 percent zoom
		And the seat map viewport centers the selected section
		And seat pins in the visible viewport remain available

	@filters
	Scenario: User filters seat map listings by quantity
		Given the seating map appears on the listing page within 1000 ms
		When the user chooses ticket quantity "2"
		Then the user sees listing cards with 2 tickets
		And the ticket quantity control shows "2"

	@filters
	Scenario: User filters seat map listings by price
		Given the seating map appears on the listing page within 1000 ms
		When the user sets the maximum ticket price to "$100"
		Then each listing card price is "$100" or lower
		And seat pins outside the selected price range are inactive

	@navigation
	Scenario: User opens listing details from the seat map
		Given the seating map appears on the listing page within 1000 ms
		And the user chooses an available seat map section
		When the user chooses the first matching listing card
		Then the user is on the listing detail route within 1000 ms
		And the ticket summary shows the selected section
		And the ticket summary shows the selected row
		And the ticket summary shows the selected price

	@navigation
	Scenario: Back navigation returns to selected seat map context
		Given the user opens listing details from the seat map
		When the user goes back
		Then the user is on the event listing route within 1000 ms
		And the selected section appears active
		And listing cards show the selected section

	@mobile-web
	@smoke
	Scenario: Mobile web seat map gives the user ticket choices
		Given the user opens a mobile web event with seat map inventory
		Then the mobile web seating map appears within 1000 ms
		And the user sees mobile web seat pins
		And the user sees mobile web listing cards
		And each mobile web listing card shows section, row, and price

	@mobile-web
	Scenario: Mobile web user opens listing details from the seat map
		Given the user opens a mobile web event with seat map inventory
		And the mobile web seating map appears within 1000 ms
		When the user chooses the first mobile web listing card
		Then the mobile web listing detail page appears within 1000 ms
		And the mobile web ticket summary shows the selected section
		And the mobile web ticket summary shows the selected price

	@error
	Scenario: Sold-out seat map gives the user recovery choices
		Given the user opens an event with sold-out seat map inventory
		Then the user sees the "Sold out" message
		And the user sees no listing cards
		And the user sees the "Related events" recommendations module

	@error
	Scenario: Seat map without matching listings gives the user recovery choices
		Given the seating map appears on the listing page within 1000 ms
		When the user applies filters with no matching listings
		Then the user sees the "No matching listings" message
		And the user sees the "Clear filters" button
		And the user sees the previously selected seat map section remains active
