# cspell:words wrigley
@venue
@e2e
@web
Feature: Web venue page discovery

	Background:
		Given the user opens the venue automation website

	@automation
	@smoke
	Scenario: Venue page gives the user upcoming event choices
		When the user opens the venue page "/sphere-tickets/venues/sphere_lv"
		Then the user sees venue page title "Sphere" within 1000 ms
		And the user sees venue metadata
		And the user sees venue upcoming events
		And the user sees at least 1 venue event card
		And each venue event card shows event name
		And each venue event card shows date
		And each venue event card shows time
		And each venue event card shows price

	@automation
	@navigation
	Scenario: User opens an event from a venue page
		Given the user opens the venue page "/sphere-tickets/venues/sphere_lv"
		And the user sees at least 1 venue event card
		When the user chooses the first venue event card
		Then the venue event listing page appears within 1000 ms
		And the event listing page title matches the chosen venue event

	@automation
	@filters
	Scenario: Venue page sorts upcoming events by date
		When the user opens the venue page "/sphere-tickets/venues/sphere_lv"
		Then the user sees venue upcoming events
		And the user sees at least 2 venue event cards
		And the user sees venue events in chronological order
		And the user sees the earliest upcoming venue event first

	@automation
	@filters
	Scenario: Venue page filters parking events
		Given the user opens the venue page "/los-angeles-dodgers-tickets/venues/dodger_stadium"
		And the user sees the "All Events" tab selected
		When the user chooses the "Parking" tab
		Then the user sees the "Parking" tab selected
		And the user sees at least 1 venue event card
		And each venue event card shows parking event text

	@automation
	@navigation
	Scenario: Venue page keeps venue and city navigation available
		When the user opens the venue page "/chicago-cubs-tickets/venues/wrigley_field"
		Then the user sees venue page title "Wrigley Field"
		And the user sees venue breadcrumb navigation
		And the user sees the city link "Chicago"
		And the user sees related venue recommendations

	@automation
	@mobile-web
	@smoke
	Scenario: Mobile web venue page preserves event discovery
		When the user opens the mobile web venue page "/sphere-tickets/venues/sphere_lv"
		Then the user sees venue page title "Sphere" within 1000 ms
		And the user sees at least 1 mobile web event card
		And each mobile web event card shows event name, date, venue, and price

	@automation
	@mobile-web
	Scenario: Mobile web venue page opens event details
		Given the user opens the mobile web venue page "/sphere-tickets/venues/sphere_lv"
		And the user sees at least 1 mobile web event card
		When the user presses the first mobile web venue event card
		Then the mobile web event screen opens within 1000 ms
		And the mobile web event name is visible
		And the mobile web event date is visible

	@automation
	@error
	Scenario: Venue page without events gives the user recovery choices
		When the user opens a venue page with no upcoming events
		Then the user sees the venue no events message
		And the user sees related venue recommendations
		And the user sees the venue link back to Discover events

	@automation
	@error
	Scenario: User retries after venue event retrieval error
		Given the user experiences a temporary venue page load error
		And the user opens the venue page "/sphere-tickets/venues/sphere_lv"
		And the user sees the venue load error message
		When the user retries loading venue events
		Then the user no longer sees the venue load error message within 1000 ms
		And the user sees venue page title "Sphere" within 1000 ms
		And the user sees at least 1 venue event card within 1000 ms
