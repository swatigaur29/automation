@api
@automation
@collections
@discovery
@event
@listing
@search
@seat-map
@venue
Feature: Discovery search and event service contracts

	Background:
		Given a non-production service environment exists
		And deterministic discovery fixtures exist

	@smoke
	@p0
	Scenario: Metro discovery returns release gate sections
		Given events, performers, venues, and collections exist for the fixture metro
		When the fixture client requests discovery content for the fixture metro
		Then discovery content returns populated event sections
		And each event summary includes title, venue, date, and price
		And each section links to an event, performer, venue, or collection detail

	@smoke
	@p0
	Scenario Outline: Search returns the expected entity type
		Given the fixture search index includes "<query>"
		When the fixture client requests search suggestions for "<query>"
		Then search suggestions return "<entity_type>"
		And the first suggestion includes a stable detail path

		Examples:
			| query          | entity_type |
			| Atlanta Hawks  | team        |
			| Taylor Swift   | performer   |
			| Madison Square | venue       |

	@p0
	Scenario: Event detail returns listing and venue context
		Given active listings exist for the fixture event
		When the fixture client requests event details for the fixture event
		Then event details return title, venue, date, and listing count
		And the cheapest listing references an available ticket group
		And the venue reference matches the fixture event venue

	@p0
	Scenario: Seat map data returns listing sections
		Given seat map inventory exists for the fixture event
		When the fixture client requests seat map data for the fixture event
		Then seat map data returns available sections
		And each section references matching listing data
		And unavailable sections remain excluded from purchasable listings

	@p1
	Scenario: Empty discovery metro returns an empty state contract
		Given no active events exist for the fixture metro
		When the fixture client requests discovery content for the fixture metro
		Then discovery content returns an empty state
		And no event summary references stale inventory

	@p1
	Scenario: Invalid search input returns validation feedback
		Given the fixture search index exists
		When the fixture client requests search suggestions with invalid input
		Then search suggestions return validation feedback
		And no fallback suggestion references unrelated inventory

	@p1
	Scenario: Unavailable event inventory leaves event detail stable
		Given the fixture event inventory becomes unavailable
		When the fixture client requests event details for the fixture event
		Then event details return the event shell
		And listing data returns unavailable inventory
		And checkout navigation data remains absent

	@p1
	Scenario: Venue and collection details preserve event ordering
		Given the fixture venue and collection contain related events
		When the fixture client requests venue and collection details
		Then each detail response returns related events
		And related events use deterministic date ordering
		And each related event includes a stable detail path

	@p2
	Scenario: Discovery dependency errors return a recoverable state
		Given discovery content persistence fails
		When the fixture client requests discovery content for the fixture metro
		Then discovery content returns a recoverable service error
		And no partial section links to missing event detail data
