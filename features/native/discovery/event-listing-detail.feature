@e2e
@event
@listing
@native
Feature: Native Event Listing and Detail

	Background:
		Given the native user opens the the app app
		And the native Discover feed is visible

	@automation
	@smoke
	@p0
	Scenario: User opens an event listing from native discovery
		When the native user chooses an event from the Discover feed
		Then the native event listing page appears within 2000 ms

	@automation
	@smoke
	@p0
	Scenario: User opens a ticket listing from the native event listing page
		Given the native user is on an event listing page with available tickets
		When the native user chooses the first available listing
		Then the native listing detail page appears within 2000 ms
		And the native user sees the continue action

	# Manual: native map/list controls and listing metadata don't have confirmed selectors in this harness.
	@manual
	@p1
	Scenario: User switches from map view to list view
		Given the native user is on an event listing page with available tickets
		When the native user opens list view from the event listing page
		Then the native list view appears within 1000 ms
		And each native visible listing shows a section or row
		And each native visible listing shows the available ticket quantity
		And each native visible listing shows a price

	@automation
	@smoke
	@p1
	Scenario: User returns from listing detail to the event listing page
		Given the native user opened a ticket listing detail page
		When the native user presses back
		Then the native event listing page appears within 1000 ms

	# Manual: there is no non-mutating native Discover feed assertion available through the current allowed pages.
	@manual
	@p1
	Scenario: User returns from event listing to native discovery
		Given the native user opened an event listing page from Discover
		When the native user presses back from the event listing page
		Then the native Discover feed appears within 1000 ms
		And the previously chosen event remains visible in the feed

	# Manual: deterministic sold-out event inventory isn't seeded.
	@manual
	@edge
	Scenario: Sold-out event listing prevents ticket selection
		Given the native user opens a sold-out event listing page
		Then the native user sees the sold-out state
		And the native user doesn't see available listings
		And the native user doesn't see the continue action

	# Manual: deterministic empty-listing inventory isn't seeded.
	@manual
	@edge
	Scenario: Event listing handles empty inventory
		Given the native user opens an event listing page with no available tickets
		Then the native user sees the empty listing state
		And the native user sees these event details:
			| detail        |
			| event title   |
			| date and time |
			| venue name    |
		And the native user sees a back action to return to the Discover feed

	# Manual: deterministic native network controls aren't available in this harness.
	@manual
	@error
	@resilience
	Scenario: Event listing handles inventory failure
		Given the native user is on an event listing page with failure controls
		And the native user experiences a listing inventory load failure
		Then the native user sees a recoverable listing error
		And the native user sees a retry action
