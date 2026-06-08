@ticket
@native
Feature: Native seat location

	Background:
		Given the user completes authentication
		And the user is on the My Tickets page

	@smoke
	@p1
	Scenario: User opens seat location from order confirmation
		Given the user owns an upcoming ticket with seat location data
		And the user opens the ticket order confirmation
		When the user chooses the seat location
		Then the Seat Location screen becomes visible within 1500 ms
		And the user sees the venue map
		And the user sees the purchase pin on the venue map

	@p1
	Scenario: Seat location map centers on the purchased seats
		Given the user owns an upcoming ticket with seat location data
		And the user opens the Seat Location screen
		When the Seat Location map is visible to the user
		Then the user sees the purchase pin selected
		And the user sees the purchased section label
		And the user sees the purchased row label

	@p1
	Scenario: User switches from seat location to venue location
		Given the user owns an upcoming ticket with seat location data
		And the user opens the Seat Location screen
		When the user chooses the venue location
		Then the user sees the venue location on the map
		And the user sees the venue pin selected on the map
		And the purchase pin remains visible on the map

	@p2
	Scenario: Seat location shows fallback state when map data is unavailable
		Given the user owns an upcoming ticket without seat map data
		And the user opens the ticket order confirmation
		When the user chooses the seat location
		Then the user sees the seat location fallback message within 1500 ms
		And the user sees the venue name
		And the user sees the seat details

	@p2
	Scenario: Seat location shows error state when map rendering fails
		Given the user owns an upcoming ticket with seat location data
		And the user opens the Seat Location screen
		And the Seat Location map is unavailable
		When the user refreshes the Seat Location screen
		Then the user sees the seat location error message within 1500 ms
		And the user sees the retry option

	@p1
	Scenario: User returns from seat location to order confirmation
		Given the user owns an upcoming ticket with seat location data
		And the user opens the Seat Location screen
		When the user presses the back arrow
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the original ticket status
