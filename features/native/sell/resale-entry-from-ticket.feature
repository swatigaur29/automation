@sell
@ticket
@native
Feature: Native resale entry from purchased tickets

	Background:
		Given the user opens the native app
		And the user completes authentication

	@smoke
	@p1
	Scenario Outline: User starts resale from <entry_page>
		Given the user owns an upcoming ticket eligible for resale
		And the user is on the <entry_page_text>
		When the user presses the "Sell" option
		Then the list tickets for sale screen becomes visible within 2000 ms
		And the user sees the ticket event details pre-filled

		Examples:
			| entry_page         | entry_page_text                           |
			| my_tickets         | My Tickets page                           |
			| order_confirmation | Order Confirmation page for the ticket    |
			| ticket_receipt     | ticket receipt screen                     |

	@p1
	Scenario: Ineligible ticket hides resale entry
		Given the user owns a ticket not eligible for resale
		When the user opens the ticket details screen
		Then the user sees the ticket details content
		And the user doesn't see the "Sell" option

	@p1
	Scenario: Resale requires payout setup before listing
		Given the user owns an upcoming ticket eligible for resale
		And the user requires payout setup
		And the user opens resale from the ticket details screen
		When the user enters a valid ticket price
		And the user chooses contiguous seats from the available tickets
		And the user submits the resale entry
		Then the user sees the payout setup screen
		And the user sees the selected ticket count remains in the footer

	@p1
	Scenario: Resale handoff opens the list-for-sale flow with selected seats
		Given the user owns an upcoming ticket eligible for resale
		And the user opens resale from the ticket details screen
		When the user chooses contiguous seats from the available tickets
		And the user enters a valid ticket price
		Then the user sees the "Continue" button active
		And the user sees the selected ticket count in the footer

	@p2
	Scenario: User cancels resale entry and returns to ticket details
		Given the user owns an upcoming ticket eligible for resale
		And the user opens resale from the ticket details screen
		When the user presses the back arrow
		Then the ticket details screen becomes visible within 1000 ms
		And the user sees the original ticket status

	@p2
	Scenario: Existing active resale listing opens the resale dashboard
		Given the user owns a ticket with an active resale listing
		When the user opens the ticket details screen
		And the user presses the "Manage Listing" option
		Then the resale listing dashboard becomes visible within 2000 ms
		And the user sees the pricing hero card
