@native
@event
@e2e
Feature: Analytics tracking on Discover page navigation

	@smoke
	Scenario Outline: Analytics events fire with correct context when navigating from a Discover page to an event
		Given the user is on a Discover page
		When the user presses on event "<event_id>" from the Discover page
		Then the user sees the event page within 5 seconds
		And the app emits a "view" event with the following properties:
			| property  | value        |
			| page_type | metro        |
			| metro     | <metro_name> |
		And the app emits a "click" event with the following properties:
			| property         | value |
			| source_page_type | metro |
			| target_page_type | event |
		And the app emits a "view" event with the following properties:
			| property     | value         |
			| page_type    | event         |
			| event_id     | <event_id>    |
			| get_in_price | <price_value> |

		Examples:
			# Replace placeholder values with deterministic native fixture data before automation.
			| metro_name | event_id | price_value |
			| sf-bay     | 12345    | 49.00       |

	# Manual: network unavailability requires network-level interception or service mock
	@manual
	@error
	Scenario: Navigation proceeds normally when the network is unavailable
		Given the user is on a Discover page
		And the network connection becomes unavailable
		When the user presses on an event from the Discover page
		Then the user sees the event page within 5 seconds
