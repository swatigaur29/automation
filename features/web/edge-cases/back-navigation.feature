# cspell:words MWEB
# vale off
@edge
@e2e
@navigation
@regression
@web
Feature: Back Navigation from Listing to Performer Page

	# Regression coverage for MWEB-6943.
	# Bug: pressing back from the listing page returns to the event page correctly,
	# but pressing back again from the event page goes to the homepage instead of the performer page.
	# Root cause: handleBack() called router.navigate(getRootRoute()) without replace: true,
	# corrupting the browser history stack.

	Background:
		Given the user opens the the app web app
		And the user is on a performer page
		And the user presses on the first event in the list
		And the user arrives on the event page
		And the user presses on the first available listing
		And the user arrives on the listing details page

	@automation
	@smoke
	Scenario: user navigates back from listing details to event page
		When the user goes back to previous page using back navigation
		Then the user arrives on the event page

	@automation
	@smoke
	Scenario: user navigates back from event page to performer page
		When the user goes back to previous page using back navigation
		And the user arrives on the event page
		And the user goes back to previous page using back navigation
		Then the user arrives on the performer page

	@automation
	@smoke
	Scenario: back navigation from listing doesn't redirect to homepage
		When the user goes back to previous page using back navigation
		And the user arrives on the event page
		And the user goes back to previous page using back navigation
		Then the user arrives on the performer page
		And the user isn't on the homepage

	@automation
	Scenario: user navigates back using browser navigation controls
		When the user goes back to previous page using browser navigation
		And the user arrives on the event page
		And the user goes back to previous page using browser navigation
		Then the user arrives on the performer page

	@automation
	@mobile
	Scenario: user navigates back from listing to performer page on mobile web
		When the user goes back to previous page using back navigation
		And the user arrives on the event page
		And the user goes back to previous page using back navigation
		Then the user arrives on the performer page
