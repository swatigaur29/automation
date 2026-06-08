# cspell:words mlblad mlbsfg musicjenniferlopez musicbadbunny parkingsfg broadway
@performer
@e2e
@web
Feature: Web performer and taxonomy discovery

	Background:
		Given the user opens the the app website

	@automation
	@smoke
	@navigation
	Scenario: Sports category performer page gives the user performer choices
		When the user opens the "Sports" category performer page
		Then the user sees category page title "Sports"
		And the user sees performer cards
		And the user sees performer names on the cards
		And the user sees event counts on the cards

	@automation
	@navigation
	Scenario: Music genre performer page gives the user artist choices
		When the user opens the "Concerts" genre performer page
		Then the user sees genre page title "Concerts"
		And the user sees performer cards
		And the user sees performer names on the cards
		And the user sees event counts on the cards

	@automation
	@smoke
	@navigation
	Scenario: Performer page gives the user upcoming ticket choices
		When the user opens the performer page "/san-francisco-giants-tickets/performers/mlbsfg"
		Then the user sees performer page title "San Francisco Giants"
		And the user sees upcoming events
		And the user sees event dates
		And the user sees venue names
		And the user sees ticket prices

	@automation
	@listing
	@navigation
	Scenario: User chooses an event from a performer page
		Given the user opens the performer page "/san-francisco-giants-tickets/performers/mlbsfg"
		When the user presses the first available performer event
		Then the user arrives at the event listing page
		And the listing page title includes "San Francisco Giants"

	@automation
	@event
	@navigation
	Scenario: Matchup performer page gives the user matchup inventory
		When the user opens the matchup performer page "/dodgers-giants-tickets/performers/mlblad/mlbsfg"
		Then the user sees both performer names
		And the user sees matchup events
		And the user sees event dates
		And the user sees venue names
		And the user sees ticket prices

	@automation
	@navigation
	Scenario: Parking performer page gives the user parking inventory
		When the user opens the performer page "/san-francisco-giants-parking-tickets/performers/parkingsfg"
		Then the user sees performer page title "San Francisco Giants Parking"
		And the user sees parking events
		And the user sees event dates
		And the user sees venue names
		And the user sees ticket prices

	@automation
	@error
	Scenario: Performer page without inventory gives the user recovery choices
		When the user opens the performer page "/san-francisco-giants-tickets/performers/mlbsfg" with no available events
		Then the user sees the no events message
		And the user sees related performer recommendations
		And the user sees a performer link back to Discover events

	@automation
	@seo
	@navigation
	Scenario Outline: Performer taxonomy pages preserve discoverable navigation
		When the user opens the performer taxonomy page "<path>"
		Then the user sees the canonical link tag
		And the user sees breadcrumb navigation
		And the user sees performer page title "<title>"
		And the user sees "<result_type>" taxonomy results

		Examples:
			| path                                                  | title                | result_type     |
			| /san-francisco-giants-tickets/performers/mlbsfg       | San Francisco Giants | upcoming events |
			| /jennifer-lopez-tickets/performers/musicjenniferlopez | Jennifer Lopez       | upcoming events |
			| /bad-bunny-tickets/performers/musicbadbunny           | Bad Bunny            | upcoming events |
			| /sports                                               | Sports               | performer cards |
			| /concerts                                             | Concerts             | performer cards |
