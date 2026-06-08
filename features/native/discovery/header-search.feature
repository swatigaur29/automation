# cspell:words canucks,atla
@search
@e2e
@native
Feature: Header Search Feature on Discover Page

	Background:
		Given the native user opens the the app app
		And the native user is on the Discover screen
		And the native search bar labeled "Team, performer or venue" appears
		And the native Discover screen renders within 1000 ms

	@manual
	Scenario: The user accesses the search bar
		When the user presses the search bar
		Then the search overlay appears
		And the on-screen virtual keyboard appears
		And the user sees the below default message:
		"""
		Search in your own words…
		Enter any combination of artist, genre, team, league, city, date, price, and number of tickets.
		"""
		And the section "Teams Near You" appears
		And the section "Popular Events Near You" appears

	@automation
	Scenario Outline: Search for valid results in header search bar
		When the native user presses on the search bar
		And the native user enters "<search_query>" in the search bar
		Then native search results related to "<search_query>" appear within 1000 ms

		Examples:
			| search_query    |
			| Canucks         |
			| Charlie Wilson  |
			| Coca-Cola Roxy  |

	@automation
	Scenario: Search for an invalid or non-existent term
		Given the native user presses on the search bar
		And the native user enters "invalid search query" in the search bar
		And the native below message appears within 750 ms
			"""
			There were no results for your search, here are some popular events near you…
			"""
		When the native user clears the search bar
		Then the native user returns to the default search screen

	@automation
	Scenario: Close the search bar
		Given the native user presses on the search bar
		When the native user cancels the search
		Then the native user returns to the Discover screen

	@manual
	Scenario: Handle network failure during events search
		Given the user presses on the search bar
		And the user is on the default search screen
		And the network connection interrupts
		When the user enters "Canucks" in the search bar
		Then no search results appear

	@automation
	Scenario: Update real-time search results as user types for events search
		When the native user presses on the search bar
		And the native user enters "C" in the search bar
		Then native search suggestions related to "C" appear within 1000 ms
		And the native user types "a" in the search bar
		And the native search suggestions update to show results related to "Ca" within 1000 ms
		And the native user types "nucks" in the search bar
		And the native search suggestions update to show results related to "Canucks" within 1000 ms

	@automation
	Scenario: Handle empty search input
		When the native user presses on the search bar
		And the native user leaves the search bar empty
		And the native user presses the "Search" key
		And the native user dismisses the virtual keyboard
		Then the native search overlay appears

	@automation
	Scenario Outline: Show search results in correct sections based on the user's search type
		When the native user presses on the search bar
		And the native user enters "<search_query>" in the search bar
		Then native search suggestions related to "<search_query>" appear within 1000 ms
		And "<search_query>" appears under the native "<expected_section>" section
		And related native events for "<search_query>" appear in the events section

		Examples:
			| search_query    | expected_section |
			| Taylor Swift    | Performers        |
			| Coca-Cola Roxy  | Venues            |

	@automation
	Scenario: Show Recently Viewed Events section after viewing events
		Given the native user viewed at least one event
		When the native user presses on the search bar
		Then the native section "Recently Viewed Events" appears
		And the native section shows the most recent events viewed by the user
		And each native event shows date, time, location

	@automation
	Scenario: Show Teams Near You section feature
		Given the native search bar appears
		When the native user presses the search bar to open the overlay
		Then the native "Teams Near You" section lists teams relevant to the user's selected metro
		And each native team appears as a pill
		And the native user presses on a team pill
		And the native user arrives at that performer's schedule screen

	@manual
	Scenario: Update location-based personalization
		When the user changes the metro city to "Atlanta" on the Discover screen
		And the user presses on the search bar
		Then the search overlay appears
		And the "Teams Near You" section updates based on the "Atlanta" metro

	@automation
	Scenario: Show Popular Events Near You section
		When the native user presses on the search bar
		Then the native "Popular Events Near You" section lists trending local events
		And each native card shows event name
		And each native card shows date
		And each native card shows time
		And each native card shows location

	@automation
	Scenario Outline: Search query with location and date range filters applied with tags
		Given the native user presses the filter icon on the search bar
		And the native filters overlay appears
		And the native user chooses "<location>" as the location filter
		And the native user chooses "<date_range>" as the date range filter
		When the native user applies the filters by pressing the "Apply" button
		Then the native Discover screen appears
		And the native location "<location>" appears in the Discover screen
		And the native date range "<date_range>" appears in the Discover screen
		And native events related to "<location>" appear within 1000 ms

		Examples:
			| location     | date_range |
			| Baltimore    | This week  |
			| New York     | This month |
			| Los Angeles  | Today      |

	@automation
	Scenario: Search query without filters after clearing applied filters
		Given the native user presses the filter icon on the search bar
		And the native Filters overlay appears
		And the native user chooses "Baltimore" as the location filter
		And the native user chooses "This week" as the date range filter
		And the native user applies the filters
		And the native search bar shows the selected filters
		And the native user presses the filter icon on the search bar
		And the native Filters overlay appears
		And the native user clears the filters
		And the native user applies the filters
		And the native user presses on the search bar
		When the native user searches for "unlikely search term xyz" in the search bar
		Then the native search bar no longer shows filter tags
		And the native no-results message appears:
		"""
			There were no results for your search, here are some popular events near you…
			"""
		And native search results aren't restricted by location or date range

	@manual
	Scenario: Truncate long metro title to one line
		Given the user chooses a "Jacksonville/Gainesville" metro
		Then the metro title appears truncated to a single line
		And the metro title appears in the search bar header
		And the metro title doesn't wrap to more than one line
		And the header layout remains aligned without overlapping the filter icon

	@manual
	Scenario: Long query string stays within search box border
		When the user presses on the search bar
		And the user enters a long query string that spans more than one line
		Then the query text stays within the search box border
		And the search box border remains intact without clipping

	@automation
	Scenario: Discover screen shows cycling search suggestions
		Given the native search bar appears
		Then a native cycling list of discovery search suggestions appears
		And the native cycling suggestions appear on the Discover screen

	@automation
	Scenario: Searching state shows suggestions and explanation text with empty input
		When the native user presses on the search bar
		And the native user leaves the search input empty
		Then the native search overlay appears
		And native suggested search terms appear
		And native explanation text appears
		And the native "Teams Near You" section appears
		And the native "Popular Events Near You" section appears
		And the native suggestions and explanation text appear in the searching state

	@automation
	Scenario: Hide suggestions when user types in search bar
		When the native user presses on the search bar
		And the native suggested search terms appear
		And the native explanation text appears
		And the native user types "cats" into the search bar
		Then the native suggestions hide
		And the native explanation text hides
		And only the native search results related to the typed content appear

	@automation
	Scenario: Show skeleton loader while searching
		When the native user presses on the search bar
		And the native user enters "red shoes" in the search bar
		Then a native skeleton loader appears while search results are loading
		And the native skeleton loader disappears when search results appear
		And the native search results appear within 1000 ms

	@automation
	Scenario: The user sees the location tag in the search bar
		When the native user presses on the search bar
		And the native user enters a search query "Events near atla" in the search bar
		Then the native location tag "Atlanta" appears below the search bar
		And the native metro picker doesn't appear

	@automation
	Scenario: The user sees the date range tag in the search bar
		When the native user presses on the search bar
		And the native user enters a search query "Events in this week" in the search bar
		Then the native date range tag appears below the search bar
