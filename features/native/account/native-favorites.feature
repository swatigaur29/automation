# cspell:words favorited unfavorites unfavoriting relaunch
@account
@e2e
@favorites
@native
Feature: Native Favorites Management

	Background:
		Given the user opens the the app app

	@automation
	@smoke
	Scenario: User favorites an event from the native home feed
		Given the user completes native authentication
		And the user is on the Discover screen
		When the user presses the heart icon on a seeded event card
		Then the user sees the "Added to your Favorites!" toast message
		And the heart icon appears filled

	@automation
	Scenario: User unfavorites an event from the native home feed
		Given the user previously favorited a native event
		And the user is on the Discover screen
		When the user presses the filled heart icon on the event card
		Then the user sees the "Removed from Favorites" toast message
		And the heart icon appears unfilled

	@automation
	@smoke
	Scenario: Guest favorite attempt opens the native auth gate
		Given the user isn't authenticated
		And the user is on the Discover screen
		When the user presses the heart icon on a seeded event card
		Then the user sees the "Never miss a beat." bottom sheet
		And the pending favorite remains selected behind the auth gate

	@automation
	Scenario: Authenticated guest favorite returns to the original event
		Given the user isn't authenticated
		And the user is on a native event detail page
		When the user presses the heart icon
		And the user completes native authentication from the bottom sheet
		Then the user returns to the original event detail page
		And the user sees the "Added to your Favorites!" toast message

	@automation
	Scenario: Favorite state refreshes after native app relaunch
		Given the user previously favorited a native performer
		When the user relaunches the the app app
		And the user opens that performer page
		Then the heart icon appears filled
		And the favorited performer appears in the Your Favorites section

	@automation
	Scenario: Favorites synchronize from another native device
		Given the user favorited an event on another native device
		When the user opens the Discover screen on this device
		Then the event appears in the Your Favorites section
		And the event card heart icon appears filled

	@automation
	@retry
	Scenario: Offline favorite action shows a recoverable error
		Given the user completes native authentication
		And the user is on a native event detail page
		And the network connection is unavailable
		When the user presses the heart icon
		Then the user sees the favorites network error message
		And the user sees the retry action for favorites
		And the heart icon remains unfilled

	@automation
	@retry
	Scenario: Retry favorite action after connection recovery
		Given the user saw the favorites network error message
		And the network connection works again
		When the user presses the heart icon
		Then the user sees the "Added to your Favorites!" toast message
		And the heart icon appears filled

	@automation
	Scenario Outline: Native favorite returns to origin surface
		Given the user completes native authentication
		And the user starts on the <origin_surface> surface
		When the user favorites the seeded <entity_type>
		And the user opens the favorited item from Your Favorites
		And the user presses the back navigation button
		Then the user returns to the <origin_surface> surface

		Examples:
			| origin_surface | entity_type |
			| Discover       | event       |
			| Performer      | performer   |
			| Venue          | venue       |
