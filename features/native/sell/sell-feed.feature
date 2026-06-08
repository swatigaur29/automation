@sell
@e2e
@native
@sell-feed
Feature: Sell Tab Feed and Onboarding

	Background:
		Given the native user is on the mobile app
		And the native user completes authentication
		And the native user opens the sell tab

	@automation
	@smoke
	Scenario: Authenticated user sees the native Sell feed entry point
		Then the native user sees the Add Tickets entry point

	@automation
	@smoke
	Scenario: User opens eligible tickets from the native Sell feed
		When the native user presses the Add Tickets button
		Then the native user sees the Eligible Tickets sheet

	# Manual: deterministic authenticated seller with no active listings isn't seeded.
	@manual
	Scenario: Sell tab renders for authenticated user with no listings
		And the native user owns no active listings
		Then the native user sees the sell feed empty state
		And the native user sees the onboarding carousel

	# Manual: deterministic unauthenticated native session reset isn't available in this harness.
	@manual
	Scenario: User without authentication sees login prompt when pressing "Add Tickets"
		Given the native user didn't complete authentication
		When the native user presses the Add Tickets button without authentication
		Then the native user sees the Log In prompt

	# Manual: deterministic authenticated seller with active listing fixtures isn't seeded.
	@manual
	Scenario: Active listings show event info, seat range, status
		Given the native user owns one or more active listings
		Then the native user sees each active listing tile show the event name
		And the native user sees each active listing tile show the seat range
		And the native user sees each active listing tile show the listing status

	# Manual: deterministic active and historical listing fixtures aren't seeded.
	@manual
	Scenario: User switches between "Active Listings" tab to "History" tab
		Given the native user owns one or more active listings
		When the native user presses the History tab
		Then the native user sees the history listings section
		And the native user presses the Active Listings tab
		And the native user sees the active listings section

	# Manual: deterministic past-listing fixtures aren't seeded.
	@manual
	Scenario: Past listings appear in History tab
		Given the native user owns one or more past listings
		When the native user presses the History tab
		Then the native user sees past listing tiles
		And the native user sees each past listing tile show the event name
		And the native user sees each past listing tile show the final status

	# Manual: deterministic authenticated seller with active listing fixtures isn't seeded.
	@manual
	Scenario: User presses active listing tile to open dashboard
		Given the native user owns one or more active listings
		When the native user presses an active listing tile
		Then the native user sees the resale listing dashboard screen

	# Manual: deterministic eligible-ticket inventory isn't seeded.
	@manual
	Scenario: User chooses eligible ticket from bottom sheet to start listing
		Given the native eligible tickets sheet is open from the sell feed
		When the native user chooses an eligible ticket from the bottom sheet
		Then the native user sees the list tickets screen

	# Manual: deterministic active listing fixtures and listing-state refresh changes aren't seeded.
	@manual
	Scenario: Pull-to-refresh updates listing data
		Given the native user owns one or more active listings
		When the native user performs a pull-to-refresh gesture on the sell feed
		Then the native user sees the listing data refresh

	# Manual: deterministic authenticated seller with no active listings isn't seeded.
	@manual
	Scenario: Empty state shows onboarding carousel
		Given the native user owns no active listings
		Then the native user sees the onboarding carousel
		And the native user sees the Add Tickets button

	# Manual: deterministic onboarding carousel state for no-listing sellers isn't seeded.
	@manual
	Scenario: User swipes through onboarding carousel pages
		Given the native user owns no active listings
		And the native user sees the onboarding carousel
		When the native user swipes left on the onboarding carousel
		Then the native user sees the next onboarding page

	# Manual: deterministic native network-failure controls aren't available in this harness.
	@manual
	Scenario: Network failure shows error state with retry
		Given the native network connection becomes unavailable
		And the native user sees the sell feed error state
		And the native user sees the Retry button
		When the native network connection becomes available
		And the native user presses the Retry button
		Then the native user sees the sell feed screen

	# Manual: deterministic unauthenticated native session reset and post-login listing state aren't available in this harness.
	@manual
	Scenario: Sell feed refreshes after authentication state changes
		Given the native user didn't complete authentication
		And the native user sees the sell feed screen
		When the native user completes authentication from the sell feed
		Then the native user sees the sell feed update with the authenticated user's listings
