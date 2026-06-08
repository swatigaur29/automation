@venue
@e2e
@native
Feature: Venue Page Functionality

	Background:
		Given the native user opens the the app app
		And the native user is on the Discover screen

	@automation
	@smoke
	Scenario: Venue page renders within 5 seconds
		When the native user searches for "Sphere" in the search bar
		And the native user chooses "Sphere" from the native search results of venue options
		Then the native venue page renders within 5000 ms

	@automation
	Scenario: Venue page header includes venue information
		Given the native user is on a venue page
		Then the native venue name appears
		And the native back navigation button appears
		And the native favorite icon appears

	@automation
	Scenario: Venue page includes tab navigation
		Given the native user is on a venue page
		Then the "All Events" tab appears
		And the "All Events" tab appears selected by default

	@automation
	Scenario Outline: Venue page with Parking tab navigation
		When the native user searches for "<venue_name>" in the search bar
		And the native user chooses "<venue_name>" from the native search results of venue options
		And the "All Events" tab appears
		And the "Parking" tab appears
		And the native user presses on the "Parking" tab
		Then the "Parking" tab appears selected
		Examples:
			| venue_name   |
			| SoFi Stadium |

	@automation
	@smoke
	Scenario: All Events tab includes upcoming events list
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		Then the native upcoming events list appears
		And each native event card includes:
			"""
			Event Date
			Event Day
			Event Name
			Event Price
			Event Time
			Event Location
			"""

	@automation
	Scenario: Event card includes correct date format
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		And the native upcoming events list appears
		Then each native event card includes the date in "MM/DD" format
		And each native event card includes the day abbreviation

	@automation
	Scenario: Event card includes price with plus sign
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		And the native upcoming events list appears
		Then each native event card includes the price with a plus sign
		And the native price text appears in green color

	@automation
	Scenario: User presses on an event card from All Events tab
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		And the native upcoming events list appears
		When the native user presses on the first event card
		Then the native event page appears within 2000 ms

	@automation
	Scenario: User presses the back button from venue page
		Given the native user is on a venue page
		When the native user presses the native back navigation button
		Then the native user arrives on the Discover page

	@automation
	Scenario: User favorites a venue
		Given the native user is on a venue page
		And the venue doesn't appear as a favorite
		When the native user presses on the native favorite icon
		Then the native favorite icon appears filled
		And a confirmation message appears saying 'Added to favorites'

	@automation
	Scenario: User un-favorites a venue
		Given the native user is on a venue page
		And the venue appears as a favorite
		When the native user presses on the native favorite icon
		Then the native favorite icon appears unfilled
		And a confirmation message appears saying 'Removed from favorites'

	@automation
	@filters
	Scenario: Venue page events appear sorted by date
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		And the native upcoming events list appears
		Then the native events appear in chronological order
		And the native earliest event appears first

	@automation
	@filters
	Scenario: Venue page lists events for the selected venue only
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		And the native upcoming events list appears
		Then all events in the list belong to the selected venue

	@automation
	Scenario: Venue page handles empty events list
		Given the native user is on a venue page with no upcoming events
		And the "All Events" tab appears selected
		Then a native empty state message appears
		And the native empty state message reads "No upcoming events"

	@automation
	Scenario: Event card truncates long event names
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		And a native event with a long name exists
		Then the native event name runs to two lines of text before truncating with ellipsis

	@automation
	Scenario: Venue page scrolls to reveal more events
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		And the venue lists more than 10 upcoming events
		When the user swipes up on the native events list
		Then more native events appear
		And the native events list includes more events

	@automation
	@filters
	Scenario: Venue page lists today's events with "Tonight" label
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		And the native upcoming events list appears
		# cspell:ignore Tnght
		Then native events scheduled for today include "Tnght" as the day label

	@automation
	Scenario: Event card includes location information
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		And the native upcoming events list appears
		Then each native event card includes the venue location
		And the native location text includes the city and state

	@automation
	@smoke
	Scenario: User opens venue page from search results
		When the native user searches for "Sphere" in the search bar
		And the native search results include venue options
		And the native user chooses "Sphere" from the native search results
		Then the native venue page appears within 2000 ms
		And the native venue name matches "Sphere"

	@automation
	Scenario: Venue page resets to All Events tab on navigation return
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		When the native user presses on an event card
		And the native user presses the native back navigation button
		Then the native user returns to the native venue page
		And the "All Events" tab appears selected by default

	@automation
	Scenario: Event card includes correct time format
		Given the native user is on a venue page
		And the "All Events" tab appears selected
		And the native upcoming events list appears
		Then each native event card includes the time in "H:MM AM/PM" format

	@manual
	Scenario: Venue page handles network errors
		Given the native user is on a venue page
		And the device lacks a network connection
		When the native venue page attempts to load events
		Then an error message appears
		And the error message reads:
			"""
			Can't connect
			You appear to be offline.
			"""
		And the error message indicates a network issue
