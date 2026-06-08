#cspell:ignore Ballpark SecureEntry tmqr
@account
@e2e
@native
@ticket
Feature: Native App Ticket Details

	Background:
		Given the user completes authentication
		And the user is on the "Account" screen
		And the user is on the My Tickets page

	@automation
	@smoke
	Scenario Outline: The user views ticket details with <order_status> status
		And <tab_name> events exist for the user with <order_status> status
		When the user opens the first ticket card under "<tab_name> Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "<order_status>" status
		And the user sees:
			| element                 |
			| Delivery status message |
			| Email                   |
			| Event name              |
			| Venue name              |
			| Event date and time     |
			| Seat information        |

		Examples:
			| order_status      | tab_name |
			| ORDER CONFIRMED   | Upcoming |
			| ORDER CONFIRMED   | Past     |
			| ORDER COMPLETED   | Upcoming |
			| ORDER COMPLETED   | Past     |
			| ORDER PENDING     | Upcoming |
			| ORDER CANCELLED   | Upcoming |
			| ORDER CANCELLED   | Past     |

	@automation
	@smoke
	Scenario Outline: The user sees order confirmation number when available for <order_status> status
		And <tab_name> events exist for the user with <order_status> status
		And the order includes a confirmation number
		When the user opens the first ticket card under "<tab_name> Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "<order_status>" status
		And the user sees the "Confirmation number" element

		Examples:
			| order_status    | tab_name |
			| ORDER CONFIRMED | Upcoming |
			| ORDER COMPLETED | Upcoming |
			| ORDER PENDING   | Upcoming |

	@automation
	@smoke
	Scenario: The user doesn't see confirmation number after receiving the app delivery ticket
		And upcoming app delivery ticket exist for the user
		And the user receives the app delivery ticket
		When the user opens the app delivery ticket card
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "ORDER COMPLETED" status
		And the user doesn't see the "Confirmation number" element

	@automation
	@smoke
	Scenario Outline: The user sees the <screen_title> screen title when swiping down for <order_status> status
		And upcoming events exist for the user with <order_status> status
		When the user opens the first ticket card under "Upcoming Events"
		And the user swipes down on the Order Confirmation page
		Then the user sees the "<screen_title>" title at the top

		Examples:
			| order_status    | screen_title      |
			| ORDER CONFIRMED | Order Confirmed   |
			| ORDER COMPLETED | Order Complete    |
			| ORDER PENDING   | Order Pending     |
			| ORDER CANCELLED | Order Cancelled   |

	@automation
	@smoke
	Scenario Outline: The user sees the Print required instructions
		Given the user completes checkout with a print required ticket using "<email_address>"
		When the user opens the ticket card
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "Print Your Tickets" tag
		And the user sees print required instructions sent to "<email_address>"

		Examples:
			| email_address  |
			| qa@example.com |

	@automation
	@smoke
	Scenario: The user sees the Shipping required instructions
		Given the user completes checkout with a shipping required ticket
		When the user opens the ticket card
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "Shipping required instructions" message:
		"""
		We ship your tickets to the address below. They arrive before the event.
		"""
		And the user sees the "Shipping address"

	@automation
	@smoke
	Scenario Outline: The user sees <detail_kind> "<detail_label>" on Order Confirmation
		And upcoming events exist for the user with <detail_kind> "<detail_label>"
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees:
			| element       |
			| <detail_label> |

		Examples:
			| detail_kind     | detail_label               |
			| seat attribute  | Aisle                      |
			| seat attribute  | Club Access                |
			| seat attribute  | First Row                  |
			| seat attribute  | Food & Beverage Included   |
			| seat attribute  | Parking PASS Included      |
			| seat disclosure | Category Listing           |
			| seat disclosure | food & drink not included  |
			| seat disclosure | general admission          |
			| seat disclosure | Home Team Fans Only        |
			| seat disclosure | Limited View Seats         |
			| seat disclosure | no alcohol                 |
			| seat disclosure | No View Seats              |
			| seat disclosure | over 21                    |
			| seat disclosure | package deal               |
			| seat disclosure | parking                    |
			| seat disclosure | Piggyback Seats            |
			| seat disclosure | print only                 |
			| seat disclosure | private suite              |
			| seat disclosure | promoted                   |
			| seat disclosure | separate rows              |
			| seat disclosure | shared suite               |
			| seat disclosure | split seats                |
			| seat disclosure | standing room only         |
			| seat disclosure | vaccine required           |
			| seat disclosure | wheelchair accessible      |
			| seat disclosure | zone deal                  |
			| seat disclosure | zone ticket                |

	@manual
	@smoke
	Scenario: The user sees the "In hand date" in the Order Confirmation page
		Given upcoming events exist for the user
		And the user makes a purchase with a ticket with an event date more than 48 hours from now
		And the ticket type is "tmqr"
		And the transfer type is "tm"
		When the user opens the ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "In hand date" element

	@manual
	@smoke
	Scenario: The user doesn't see the "In hand date" in the Order Confirmation page
		Given upcoming events exist for the user
		And the user makes a purchase with a ticket with an event date between 25 and 48 hours before the event
		And the ticket type is "tmqr"
		And the transfer type is "tm"
		When the user opens the ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user doesn't see the "In hand date" element

	@automation
	@smoke
	Scenario Outline: The user sees the "Delivery in Progress" message for <delivery_stage>
		And upcoming events exist for the user
		And the ticket delivery is in progress with <delivery_stage>
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "Delivery in Progress" delivery status message

		Examples:
			| delivery_stage                   |
			| transfer initiated               |
			| transfer pending acceptance      |
			| barcode generation in progress   |

	@automation
	@smoke
	Scenario Outline: The user sees the <ticket_source>-specific Order Confirmed copy
		And upcoming events exist for the user with a <ticket_source> ticket
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the <ticket_source>-specific delivery instructions

		Examples:
			| ticket_source   |
			| TicketMaster    |
			| AXS             |
			| MLB             |
			| SeatGeek        |

	@automation
	@smoke
	Scenario Outline: The user sees the <ticket_source>-specific Order Completed copy
		And past events exist for the user with a <ticket_source> ticket
		When the user opens the first ticket card under "Past Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the <ticket_source>-specific order completed message

		Examples:
			| ticket_source   |
			| TicketMaster    |
			| AXS             |
			| MLB             |
			| SeatGeek        |

	@automation
	@smoke
	Scenario: The user views a standard mobile ticket
		Given upcoming events exist for the user with a standard mobile ticket
		And the ticket delivery is complete
		When the user opens the first ticket card under "Upcoming Events"
		And the user chooses the "View Tickets" action
		Then the user sees the standard mobile ticket within 1000 ms
		And the user sees the ticket barcode within 1000 ms
		And the user sees the ticket seat information within 1000 ms

	@automation
	@smoke
	Scenario: The user views a PDF ticket
		Given upcoming events exist for the user with a PDF ticket
		And the ticket delivery is complete
		When the user opens the first ticket card under "Upcoming Events"
		And the user chooses the "View Tickets" action
		Then the user sees the PDF ticket viewer within 1000 ms
		And the user sees the ticket seat information within 1000 ms
		And the user sees the ticket transfer instructions within 1000 ms

	@automation
	@smoke
	Scenario: The user opens a wallet ticket handoff
		Given upcoming events exist for the user with a wallet ticket
		And the ticket delivery is complete
		When the user opens the first ticket card under "Upcoming Events"
		And the user chooses the "View Tickets" action
		Then the user sees the wallet ticket handoff within 1000 ms
		And the user sees the wallet ticket provider name within 1000 ms
		And the user sees the ticket seat information within 1000 ms

	@automation
	@smoke
	Scenario: The user opens an MLB Ballpark ticket handoff
		Given upcoming events exist for the user with an MLB Ballpark ticket
		And the ticket delivery is complete
		When the user opens the first ticket card under "Upcoming Events"
		And the user chooses the "View Tickets" action
		Then the user sees the MLB Ballpark ticket handoff within 1000 ms
		And the user sees the MLB Ballpark provider name within 1000 ms
		And the user sees the ticket seat information within 1000 ms

	@automation
	@smoke
	Scenario: The user opens a Ticketmaster SecureEntry ticket handoff
		Given upcoming events exist for the user with a Ticketmaster SecureEntry ticket
		And the ticket delivery is complete
		When the user opens the first ticket card under "Upcoming Events"
		And the user chooses the "View Tickets" action
		Then the user sees the Ticketmaster SecureEntry handoff within 1000 ms
		And the user sees the Ticketmaster provider name within 1000 ms
		And the user sees the ticket seat information within 1000 ms

	@automation
	@smoke
	Scenario: The original owner reclaims a shared ticket
		Given the user owns a ticket shared with another recipient
		And the recipient hasn't accepted the shared ticket
		When the user opens the first ticket card under "Upcoming Events"
		And the user chooses the shared ticket management action
		And the user chooses the reclaim ticket action
		Then the user sees the ticket returned to the order within 1000 ms
		And the ticket access remains under the user's account within 1000 ms

	@automation
	@error
	@smoke
	Scenario: The user sees an unavailable state when ticket access isn't ready
		Given upcoming events exist for the user with a ticket that isn't ready
		When the user opens the first ticket card under "Upcoming Events"
		And the user chooses the "View Tickets" action
		Then the user sees the ticket unavailable message within 1000 ms
		And the user remains on the Order Confirmation page within 1000 ms

	@automation
	@error
	@smoke
	Scenario: The user doesn't view a ticket from a different account
		Given the user attempts to open a ticket owned by a different account
		When the user opens the ticket access link
		Then the user sees the unauthorized ticket access message within 1000 ms
		And the user doesn't view the ticket barcode within 1000 ms

	@automation
	@error
	@smoke
	Scenario: The user retries ticket access after a temporary failure
		Given upcoming events exist for the user with a delivered ticket
		And the ticket access attempt fails temporarily
		When the user opens the first ticket card under "Upcoming Events"
		And the user chooses the "View Tickets" action
		Then the user sees the ticket access error message within 1000 ms
		And the user sees the retry ticket access action within 1000 ms
