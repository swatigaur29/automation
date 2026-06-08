# cspell:words relaunch
@discovery
@e2e
@native
@search
Feature: Native Search Device Edge Coverage

	Background:
		Given the user opens the the app app
		And the user is on the Discover screen

	@manual
	Scenario: Native search keeps focus when the keyboard opens
		When the user presses on the search bar
		Then the search overlay appears
		And the on-screen virtual keyboard appears
		And the search field remains focused

	@manual
	Scenario: Native search keeps typed text after keyboard dismissal
		Given the user presses on the search bar
		And the user enters "Canucks" in the search bar
		When the user dismisses the virtual keyboard
		Then the search bar text equals "Canucks"
		And search results related to "Canucks" appear within 1000 ms

	@manual
	Scenario: Native search preserves results after device rotation
		Given the user uses a tablet-sized native device
		And the user presses on the search bar
		And the user enters "Taylor Swift" in the search bar
		When the device rotates to landscape orientation
		Then search results related to "Taylor Swift" appear within 1000 ms
		And the search field remains focused

	@manual
	Scenario: Native search history persists after app relaunch
		Given the user completed a native search for "Coca-Cola Roxy"
		When the user relaunches the the app app
		And the user presses on the search bar
		Then the recent search "Coca-Cola Roxy" appears

	@manual
	Scenario: Native zero-results state keeps recovery suggestions visible
		When the user searches for "unlikely search term xyz" in the search bar
		Then the no-results message appears:
			"""
			There were no results for your search, here are some popular events near you…
			"""
		And the "Popular Events Near You" section appears

	@manual
	Scenario: Native search recovers after connection interruption
		Given the user presses on the search bar
		And the network connection becomes unavailable
		When the user enters "Canucks" in the search bar
		Then no search results appear
		And the user sees a recoverable search error
		And the network connection works again
		And search results related to "Canucks" appear within 1000 ms

	@manual
	Scenario: Native tablet layout keeps filters reachable
		Given the user uses a tablet-sized native device
		When the user presses on the search bar
		Then the search overlay appears
		And the filter icon remains reachable
		And the search results list remains scrollable
