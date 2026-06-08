@sell
@e2e
@native
@resale-dashboard
Feature: Resale Listing Dashboard

	Background:
		Given the native user is on the mobile app
		And the native user completes authentication
		And the native user opens the sell tab

	@automation
	@smoke
	Scenario: Resale dashboard navigation scaffolding renders from the Sell feed
		Then the native user sees the resale dashboard navigation scaffolding

	@manual
	# Manual: deterministic active listing fixtures aren't seeded.
	Scenario: Dashboard renders with event card, pricing hero for active listing
		Given the native user owns one or more active listings
		When the native user opens the resale listing dashboard for an active listing
		Then the native user sees the resale event card
		And the native user sees the pricing hero card
		And the native user sees the listed tickets section

	@manual
	# Manual: deterministic active listing price-state fixtures aren't seeded.
	Scenario: Hero card shows green gradient for OPTIMAL pricing
		Given the native user owns a listing with an optimal price
		When the native user opens the resale listing dashboard for the listing
		Then the native user sees the hero card show a green gradient
		And the native user sees the hero card show the Great Price label

	@manual
	# Manual: deterministic active listing price-state fixtures aren't seeded.
	Scenario: Hero card shows yellow gradient for CAUTION pricing
		Given the native user owns a listing with a caution-level price
		When the native user opens the resale listing dashboard for the listing
		Then the native user sees the hero card show a yellow gradient
		And the native user sees the hero card show the Consider Adjusting label

	@manual
	# Manual: deterministic active listing price-state fixtures aren't seeded.
	Scenario: Hero card shows red gradient for WARNING pricing
		Given the native user owns a listing with a warning-level price
		When the native user opens the resale listing dashboard for the listing
		Then the native user sees the hero card show a red gradient
		And the native user sees the hero card show the Price Too High label

	@manual
	# Manual: deterministic sold listing fixtures aren't seeded.
	Scenario: Sold listing shows payout amount in hero
		Given the native user owns a sold listing
		When the native user opens the resale listing dashboard for the sold listing
		Then the native user sees the hero card show the payout amount
		And the native user sees the hero card show the Sold status

	@manual
	# Manual: deterministic active listing fixtures aren't seeded.
	Scenario: Listed tickets section shows active seats
		Given the native user owns one or more active listings
		When the native user opens the resale listing dashboard for an active listing
		Then the native user sees the listed tickets section
		And the native user sees each listed ticket show the section, seat number
		And the native user sees each listed ticket show the listing price

	@manual
	# Manual: deterministic sold listing fixtures aren't seeded.
	Scenario: Sold tickets section shows after sale
		Given the native user owns a sold listing
		When the native user opens the resale listing dashboard for the sold listing
		Then the native user sees the sold tickets section
		And the native user sees each sold ticket show the section, seat number

	@manual
	# Manual: deterministic active listing fixtures for edit-price flow aren't seeded.
	Scenario: User presses "Edit Price" to open price adjustment screen
		Given the native user owns one or more active listings
		When the native user opens the resale listing dashboard for an active listing
		And the native user presses the Edit Price button
		Then the native user sees the adjust ticket price screen

	@manual
	# Manual: deterministic active listing fixtures for payout flow aren't seeded.
	Scenario: User presses "Payout Method" to open payout screen
		Given the native user owns one or more active listings
		When the native user opens the resale listing dashboard for an active listing
		And the native user presses the Payout Method option
		Then the native user sees the payout method screen

	@manual
	# Manual: deterministic active listing fixtures for help flow aren't seeded.
	Scenario: User presses "Help" to open FAQ
		Given the native user owns one or more active listings
		When the native user opens the resale listing dashboard for an active listing
		And the native user presses the Help option
		Then the native user sees the FAQ screen

	@manual
	# Manual: deterministic active listing fixtures for unlist flow aren't seeded.
	Scenario: User presses "Unlist" to start unlist flow
		Given the native user owns one or more active listings
		When the native user opens the resale listing dashboard for an active listing
		And the native user presses the Unlist button
		Then the native user sees the unlist survey screen
