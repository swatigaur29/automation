@sell
@e2e
@native
@transfer
Feature: Transfer Tickets to Buyer

	Background:
		Given the native user is on the mobile app
		And the native user completes authentication
		And the native user opens the sell tab

	@automation
	@smoke
	Scenario: Native sell feed exposes transfer source navigation scaffolding
		Then the native user sees the sell feed screen
		And the native user sees the resale dashboard navigation scaffolding

	# Manual: deterministic sold listing inventory with buyer transfer details isn't seeded.
	@smoke
	@manual
	Scenario: Transfer screen renders with event card, buyer info
		Given the native user owns a sold listing that requires transfer
		When the native user opens the transfer tickets screen
		Then the native user sees the transfer event card
		And the native user sees the buyer name
		And the native user sees the buyer email

	# Manual: deterministic sold listing inventory with buyer transfer details isn't seeded.
	@manual
	Scenario: Buyer name, email are visible with copy option
		When the native user opens the transfer tickets screen
		Then the native user sees the buyer name visible
		And the native user sees the buyer email visible
		And the native user sees the Copy button next to the buyer email

	# Manual: clipboard verification requires deterministic sold listing inventory and native clipboard state.
	@manual
	Scenario: User copies buyer email to clipboard
		When the native user opens the transfer tickets screen
		And the native user presses the Copy button next to the buyer email
		Then the native user sees the clipboard message

	# Manual: URL validation requires deterministic sold listing inventory with a transfer URL form.
	@smoke
	@manual
	Scenario Outline: User enters transfer URL to see validation result
		When the native user opens the transfer tickets screen
		And the native user enters "<url>" in the Transfer URL input field
		Then <expected_result>

		Examples:
			| url                                           | expected_result                                                             |
			| https://transfer.example.com/tickets/123      | the transfer URL passes                                       |
			| https://www.axs.com/transfer/abc-456           | the transfer URL passes                                       |
			| not-a-valid-url                                | the inline error message "Please enter a valid HTTPS URL" is visible |
			| http://insecure.example.com/tickets/789        | the inline error message "Please enter a valid HTTPS URL" is visible |
			| ftp://files.example.com/ticket                 | the inline error message "Please enter a valid HTTPS URL" is visible |

	# Manual: multiple-seat transfer requires deterministic sold listing inventory with exact seat count.
	@manual
	Scenario: User adds multiple transfer URLs up to seat count
		Given the native user owns a sold listing with multiple seats that requires transfer
		When the native user opens the transfer tickets screen
		And the native user enters a valid transfer URL for each seat
		Then the native user sees a transfer URL field for each seat
		And each transfer URL field shows the entered URL

	# Manual: transfer URL editing requires deterministic sold listing inventory with a transfer URL form.
	@manual
	Scenario: User removes an added transfer URL
		When the native user opens the transfer tickets screen
		And the native user enters "https://transfer.example.com/tickets/123" in the Transfer URL input field
		And the native user presses the Remove button on the transfer URL
		Then the transfer URL field clears

	# Manual: submitting transfer URLs mutates ticket ownership and requires disposable sold listing inventory.
	@smoke
	@manual
	Scenario: User presses "Submit Transfer" after entering URLs
		When the native user opens the transfer tickets screen
		And the native user enters a valid transfer URL for each seat
		And the native user presses the transfer agreement checkbox
		And the native user presses the Submit Transfer button
		Then the native user sees the success message:
			"""
			Transfer complete. The buyer now owns the tickets.
			"""

	# Manual: successful transfer mutates ticket ownership and requires disposable sold listing inventory.
	@manual
	Scenario: Successful transfer returns to dashboard
		When the native user opens the transfer tickets screen
		And the native user enters a valid transfer URL for each seat
		And the native user presses the transfer agreement checkbox
		And the native user presses the Submit Transfer button
		And the native user sees the success message
		Then the native user sees the resale listing dashboard screen

	# Manual: help navigation requires deterministic sold listing inventory with transfer screen access.
	@manual
	Scenario: User presses "Need Help" button
		When the native user opens the transfer tickets screen
		And the native user presses the Need Help button
		Then the native user sees the help screen

	# Manual: service failure simulation and transfer submission require disposable sold listing inventory.
	@manual
	Scenario: Service failure during transfer shows error alert
		When the native user opens the transfer tickets screen
		And the native user enters a valid transfer URL for each seat
		And the native user presses the transfer agreement checkbox
		And the native transfer service becomes unavailable
		And the native user presses the Submit Transfer button
		Then the native user sees the error alert:
			"""
			Something went wrong. Please try again.
			"""
