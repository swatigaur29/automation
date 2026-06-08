@sell
@e2e
@native
@unlist
Feature: Unlist Tickets

	Background:
		Given the native user is on the mobile app
		And the native user completes authentication
		And the native user opens the sell tab

	@automation
	@smoke
	Scenario: Native sell feed exposes resale dashboard navigation scaffolding
		Then the native user sees the sell feed screen
		And the native user sees the resale dashboard navigation scaffolding

	# Manual: deterministic active resale listing inventory and cancellation reason fixtures.
	@smoke
	@manual
	Scenario: Survey screen shows list of cancellation reasons
		Given the native user owns an active listing
		When the native user starts the unlist flow for an active listing
		Then the native user sees the unlist survey screen
		And the native user sees one or more cancellation reason options

	# Manual: deterministic active resale listing inventory and cancellation reason fixtures.
	@smoke
	@manual
	Scenario: User chooses reason to go to unlist screen
		Given the native user owns an active listing
		When the native user starts the unlist flow for an active listing
		And the native user chooses a cancellation reason from the survey
		And the native user presses the "Continue" button
		Then the native user sees the unlist screen

	# Manual: deterministic active resale listing inventory and cancellation reason fixtures.
	@manual
	Scenario: Unlist screen shows event card with ticket count
		Given the native user owns an active listing
		When the native user starts the unlist flow for an active listing
		And the native user chooses a cancellation reason from the survey
		And the native user presses the "Continue" button
		Then the native user sees the event card on the unlist screen
		And the native user sees the ticket count on the unlist screen

	# Manual: destructive unlisting requires disposable active resale listing inventory.
	@smoke
	@manual
	Scenario: User presses "Unlist" to remove listing successfully
		Given the native user owns an active listing
		When the native user starts the unlist flow for an active listing
		And the native user chooses a cancellation reason from the survey
		And the native user presses the "Continue" button
		And the native user presses the "Unlist" button
		Then the native user sees the success alert:
			"""
			Listing removal successful.
			"""

	# Manual: deterministic active resale listing inventory and cancellation reason fixtures.
	@manual
	Scenario: User presses "Never mind" to return to dashboard
		Given the native user owns an active listing
		When the native user starts the unlist flow for an active listing
		And the native user chooses a cancellation reason from the survey
		And the native user presses the "Continue" button
		And the native user presses the "Never mind" button
		Then the native user sees the resale listing dashboard screen

	# Manual: destructive unlisting requires disposable active resale listing inventory.
	@manual
	Scenario: Success alert appears after unlisting with sell feed visible
		Given the native user owns an active listing
		When the native user starts the unlist flow for an active listing
		And the native user chooses a cancellation reason from the survey
		And the native user presses the "Continue" button
		And the native user presses the "Unlist" button
		Then the native user sees the success alert
		And the native user sees the sell feed screen

	# Manual: service failure simulation isn't deterministic in local native DRY runs.
	@manual
	Scenario: Service failure during unlist shows error alert
		Given the native user owns an active listing
		When the native user starts the unlist flow for an active listing
		And the native user chooses a cancellation reason from the survey
		And the native user presses the "Continue" button
		And the unlist service becomes unavailable
		And the native user presses the "Unlist" button
		Then the native user sees the error alert:
			"""
			Something went wrong. Please try again.
			"""

	# Manual: deterministic sold resale listing inventory.
	@manual
	Scenario: Sold listing doesn't show "Unlist" button
		Given the native user owns a sold listing
		When the native user opens the resale listing dashboard for the sold listing
		Then the native user doesn't see the "Unlist" button
