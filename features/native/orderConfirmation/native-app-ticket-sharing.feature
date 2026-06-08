@account
@e2e
@native
@ticket
Feature: Native App Ticket Sharing

	Background:
		Given the user completes authentication
		And the user is on the "Account" screen
		And the user is on the My Tickets page

	@automation
	@smoke
	Scenario Outline: The user shares tickets with a valid <contact_type>
		Given upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "SHARE TICKETS" button
		And the user chooses the "SHARE TICKETS" button
		And the user sees the ticket sharing screen
		And the user enters a valid <contact_type> "<contact_value>"
		And the user chooses the "Send" button
		And the user closes the ticket sharing screen
		And the user sees the "Tickets sent" prompt
		And the user sees "1 TICKET SHARED" with a circle verification mark

		Examples:
			| contact_type | contact_value        |
			| email        | sgaur.contractor+1@example.com     |
			| phone number | 4704650611          |

	@automation
	@smoke
	Scenario Outline: Send button remains disabled with invalid <contact_type> in ticket sharing
		Given upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "SHARE TICKETS" button
		And the user chooses the "SHARE TICKETS" button
		And the user sees the ticket sharing screen
		And the user enters an invalid <contact_type> "<contact_value>"
		And the "Send" button remains disabled

		Examples:
			| contact_type | contact_value      |
			| email        | example@example.com     |
			| phone number | 123                |

	@automation
	@smoke
	Scenario: Ticket sharing cancel returns to order confirmation
		Given upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "SHARE TICKETS" button
		And the user chooses the "SHARE TICKETS" button
		And the user sees the ticket sharing screen
		And the user closes the ticket sharing screen
		And the Order Confirmation page appears within 1000 ms
		And at least one ticket in the order remains unshared

	@automation
	@smoke
	Scenario: Ticket sharing back control keeps the order unshared
		Given upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "SHARE TICKETS" button
		And the user chooses the "SHARE TICKETS" button
		And the user sees the ticket sharing screen
		And the user enters a valid email "sgaur.contractor+1@example.com"
		And the user presses the back control from ticket sharing
		And the Order Confirmation page appears within 1000 ms
		And at least one ticket in the order remains unshared

	@automation
	@smoke
	Scenario: Post-purchase sharing shows the share tickets action
		Given the user purchased the mobile delivery ticket
		And the ticket configuration enables "External Transfer Sharing"
		And the user receives the ticket
		And at least one ticket in the order remains unshared
		When the user is on the Order Confirmation page
		And the user sees the "SHARE TICKETS" button

	@automation
	@smoke
	Scenario: Post-purchase sharing hides the share tickets action when disabled
		Given the user purchased the mobile delivery ticket
		And the ticket configuration disables "External Transfer Sharing"
		And the user receives the ticket
		And at least one ticket in the order remains unshared
		When the user is on the Order Confirmation page
		And the user doesn't see the "SHARE TICKETS" button

	@automation
	@transfer
	Scenario Outline: Provider-specific tickets explain sharing restrictions
		Given the user owns a <provider> ticket
		And the ticket configuration restricts in-app ticket sharing
		When the user is on the Order Confirmation page
		Then the user doesn't see the "SHARE TICKETS" button
		And the user sees the <provider> ticket access instructions
		And the user returns to My Tickets from Order Confirmation

		Examples:
			| provider             |
			| Ticketmaster         |
			| Major League Baseball |
			| SeatGeek             |

	@automation
	@smoke
	Scenario: The user accesses and views a ticket shared with the user
		Given another user shares a ticket with the user
		When the user opens the shared ticket card
		Then the Order Confirmation page appears within 1000 ms
		And the user sees:
			| element                 |
			| Event name              |
			| Venue name              |
			| Event date and time     |
			| Seat information        |

	@automation
	@smoke
	Scenario: My Tickets blocks unshared ticket access
		Given another user owns a ticket and doesn't share it with the user
		When the user attempts to access the ticket
		Then the ticket doesn't appear on the My Tickets page
		And the user doesn't view the ticket details

	@automation
	Scenario: Ticket sharing failure shows the not-sent error
		Given upcoming events exist for the user
		And the ticket sharing request fails
		And the user chooses the "Share Tickets" button
		And the user enters the receiver's email address
		When the user chooses the "Send" button
		Then the user sees the "Tickets Not Sent" modal with the message:
		"""
		Double-check the contact info for this ticket, and try again
		"""
