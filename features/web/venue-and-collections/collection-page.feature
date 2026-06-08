# cspell:words Blackhawks
@collections
@e2e
@web
Feature: Web collection page discovery

	Background:
		Given the user opens the the app website

	@automation
	@smoke
	Scenario: Collection page gives the user event choices
		When the user opens the "Popular Events" collection page
		Then the user sees the "Popular Events" collection route
		And the user sees collection page title "Popular Events"
		And the user sees the collection subtitle
		And the user sees the collection event count label
		And the user sees the collection date range label
		And the user sees at least 1 event card
		And each collection event card shows event name
		And each collection event card shows date
		And each collection event card shows venue
		And each collection event card shows price

	@automation
	@navigation
	Scenario: User opens an event from a collection page
		Given the user opens the "Popular Events" collection page
		And the user sees at least 1 event card
		When the user chooses the first collection event card
		Then the user sees the event listing page within 1000 ms
		And the user sees the event listing page title matching the chosen collection event

	@automation
	@navigation
	Scenario: Collection page keeps category navigation available
		When the user opens the "Sports" collection page
		Then the user sees the "Sports" collection route
		And the user sees collection page title "Sports"
		And the user sees category navigation
		And the user sees a "Sports" navigation item
		And the user sees a "Music" navigation item
		And the user sees a "Comedy" navigation item

	@automation
	@filters
	Scenario: User filters collection events by date
		Given the user opens the "Popular Events" collection page
		When the user chooses the date filter
		And the user chooses the "This Weekend" date filter
		Then the user sees date filter choices
		And each collection event card date falls within the selected date range

	@automation
	@mobile-web
	@smoke
	Scenario: Mobile web collection page preserves event discovery
		Given the user opens the mobile web Home Feed
		And the mobile web Home Feed "Popular Events" section is visible
		When the user presses the "See All" button for the mobile web Home Feed "Popular Events" section
		Then the user sees the mobile web "Popular Events" collection route and heading within 1000 ms
		And the user sees at least one mobile web event card in the list
		And each mobile web event card shows the event name, date, venue, and price

	@automation
	@mobile-web
	Scenario: Mobile web collection page opens event details
		Given the user opens the mobile web Home Feed
		And the mobile web Home Feed "Popular Events" section is visible
		And the user presses the "See All" button for the mobile web Home Feed "Popular Events" section
		When the user presses an event card inside the mobile web Home Feed "Popular Events" section
		Then the mobile web event detail route and event heading appear within 1000 ms
		And the mobile web event name is visible
		And the mobile web event date is visible

	@automation
	@error
	Scenario: Collection page without events gives the user recovery choices
		When the user opens a collection page with no available events
		Then the user sees the collection no events message
		And the user sees at least 1 related collection recommendation card
		And the user sees a link back to Discover events

	@automation
	@error
	Scenario: User retries after collection event retrieval error
		Given the user sees a collection event load error
		And the user opens the "Popular Events" collection page
		And the user sees the collection load error message
		When the user chooses the collection "Try Again" button
		Then the collection load error message isn't visible
		And the user sees at least 1 event card
