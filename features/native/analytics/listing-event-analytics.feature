@native
@event
@e2e
Feature: Analytics tracking on listing selection

	Background:
		Given the user is on an event page

	@smoke
	Scenario Outline: Analytics events fire with correct properties when a user opens a listing details page
		When the user opens a listing details page
		Then the user sees the listing details page within 5 seconds
		And the app emits a "click" event with the following properties:
			| property         | value   |
			| source_page_type | event   |
			| target_page_type | listing |
		And the app emits a "view" event with the following properties:
			| property        | value             |
			| page_type       | listing           |
			| listing_id      | <listing_id>      |
			| event_id        | <event_id>        |
			| displayed_price | <displayed_price> |

		Examples:
			# Replace placeholder values with deterministic native fixture data before automation.
			| listing_id | event_id | displayed_price |
			| 98765      | 12345    | 49.00           |

	@manual
	@error
	Scenario: Navigation proceeds normally when the tracking service is unavailable
		Given the tracking service is unavailable
		When the user opens a listing details page
		Then the user sees the listing details page within 5 seconds
		And the app queues the "click" and "view" events for later delivery
		And the app delivers and acknowledges the queued events within 10 seconds of reconnecting
