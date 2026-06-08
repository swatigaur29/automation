@discovery
@automation-pending
@e2e
@mobile-web
@search
@web
Feature: Mobile Web Search Device Edge Coverage

	Background:
		Given the user opens the the app application

	@automation
	@smoke
	Scenario: Mobile web search keeps focus when the keyboard opens
		Given the user is on the home page
		When the user presses on the search bar
		Then the search overlay appears
		And the on-screen virtual keyboard appears
		And the search field remains focused

	@automation
	Scenario: Mobile web search keeps typed text after keyboard dismissal
		Given the user is on the home page
		And the user presses on the search bar
		And the user enters "Canucks" in the search bar
		When the user dismisses the virtual keyboard
		Then the search bar text equals "Canucks"
		And search suggestions related to "Canucks" are visible within 1000 ms

	@automation
	Scenario: Mobile web search history persists after page refresh
		Given the user completed a mobile web search for "Coca-Cola Roxy"
		When the user refreshes the page
		And the user presses on the search bar
		Then the recent search "Coca-Cola Roxy" appears

	@automation
	Scenario: Mobile web zero-results state keeps recovery suggestions visible
		Given the user is on the home page
		When the user searches for "unlikely search term xyz" in the search bar
		Then the no-results message appears:
			"""
			There were no results for your search, here are some popular events near you…
			"""
		And the "Popular Events Near You" section appears

	@automation
	Scenario: Mobile web tablet layout keeps filters reachable
		Given the user uses a tablet-sized mobile web viewport
		When the user presses on the search bar
		Then the search overlay appears
		And the filter icon remains reachable
		And the search results list remains scrollable
