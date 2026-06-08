@e2e
@native
@home
@filters
Feature: Home Screen Category Filters and Event Refresh
	#Filter events by category on the Discover screen and keep selection across navigation.
	#Timeouts are explicit where the step asserts loading or appearance, for example "within 5000 ms."

	Background:
		Given the native user opens the the app app
		And the native user is on the Discover screen
		And the native Discover screen appears within 5000 ms

	@automation
	@smoke
	Scenario Outline: Category tab switch updates event feed
		When the native user presses the "<category>" category tab
		Then the native event feed refreshes within 5000 ms
		And the native event feed for category "<category>" appears
		And at least one native event appears

		Examples:
			# Main home categories; add rows if more categories ship
			| category |
			| Discover |
			| Sports   |
			| Music    |
			| Shows    |

	@manual
	Scenario Outline: Selected tab appears highlighted
		Given that the user is <auth_state>
		When the user presses the "Music" tab
		Then the Music tab appears as the active tab
		And the Music tab appears highlighted
		And other tabs aren't highlighted

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario Outline: Home category retains selection after navigation
		Given the native category filter user is <auth_state>
		And the native user presses the "Sports" category tab
		And the native user opens the Event details screen
		And the native user returns to the Home screen
		Then the native "Sports" tab remains selected

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	@error
	Scenario: Category feed shows error when request fails
		Given the user is on the Discover screen
		When the category feed request fails
		Then an error state appears
		And a retry option appears

	@manual
	@error
	Scenario Outline: Empty category shows empty state
		Given the user is on the Discover screen
		When the user presses the "<category>" tab
		And the category returns no events
		Then an empty state appears for the category
		And the list shows no events

		Examples:
			| category |
			| Sports   |
			| Music    |
