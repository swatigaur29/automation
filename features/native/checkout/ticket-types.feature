@checkout
@e2e
@native
@payment
Feature: Native checkout ticket types

	@automation
	@smoke
	Scenario Outline: Native existing user purchases transfer tickets
		Given the native user completed authentication
		And the native user opens checkout for a <transfer_type> transfer ticket
		When the native user chooses Credit Card as the payment method
		And the native user submits the order
		Then the native user sees the contact information page within 2000 ms
		And the native user's contact information matches the authenticated account
		And the native user continues from contact verification
		And the native user sees the "Order Confirmation" page within 2000 ms
		And the native checkout ticket summary shows the "Mobile Transfer" tag
		And the native checkout delivery instructions mention "<ticket_provider>"
		And the native checkout delivery instructions mention the authenticated email

		Examples:
			| transfer_type       | ticket_provider       |
			| Ticketmaster        | Ticketmaster          |
			| Major League Baseball | Major League Baseball |
			| SeatGeek            | SeatGeek              |
			| Paciolan            | Paciolan              |

	@automation
	@smoke
	Scenario Outline: Native new user purchases transfer tickets
		Given the native user opens checkout for a <transfer_type> transfer ticket
		And the native user completed authentication using "qa+<unique_id>@example.com"
		When the native user chooses Credit Card as the payment method
		And the native user submits the order
		Then the native user sees the contact information page within 2000 ms
		And the native user provides contact information for "New User"
		And the native user continues from contact verification
			And the native user sees the "Order Confirmation" page within 2000 ms
			And the native checkout ticket summary shows the "Mobile Transfer" tag
			And the native checkout delivery instructions mention "<ticket_provider>"
			And the native checkout delivery instructions mention the authenticated email

		Examples:
			| transfer_type         | ticket_provider         | unique_id |
			| Ticketmaster          | Ticketmaster            | tm_001    |
			| Major League Baseball | Major League Baseball   | mlb_001   |
			| SeatGeek              | SeatGeek                | sg_001    |
			| Paciolan              | Paciolan                | pac_001   |

	@automation
	@smoke
	Scenario Outline: Native user purchases mail delivery tickets
		Given the native user completed authentication
		And the native user opens checkout for a mail delivery ticket
		When the native user chooses Credit Card as the payment method
		And the native user submits the order
		Then the native user sees the billing address page within 2000 ms
		And the native user sees checkout copy matching:
			"""
			Before delivering your tickets, we need to verify your billing address.
			"""
		And the native user provides the billing name "<billing_name>"
		And the native user provides the billing address "<billing_address>"
		And the native user submits billing verification
		And the native user sees the "Order Confirmation" page within 2000 ms
		And the native checkout ticket summary shows the "Shipping Required" tag
		And the native checkout delivery instructions match:
			"""
			We will deliver your tickets before the event.
			"""

		Examples:
			| billing_name | billing_address                                |
			| John Doe     | American Way NW, Lawrenceville, GA 30043, USA |

	@automation
	@smoke
	Scenario: Native user purchases print required tickets
		Given the native user completed authentication
		And the native user opens checkout for a print required ticket
		When the native user chooses Credit Card as the payment method
		And the native user submits the order
		Then the native user sees the "Order Confirmation" page within 2000 ms
		And the native checkout ticket summary shows the "Print Required" tag
		And the native checkout ticket summary matches the cart event date
		And the native checkout ticket summary matches the cart event time
		And the native checkout ticket summary matches the cart seats

	@automation
	Scenario: Native user purchases pending mobile delivery tickets
		Given the native user completed authentication
		And the native user opens checkout for a pending mobile delivery ticket
		When the native user chooses Credit Card as the payment method
		And the native user submits the order
		Then the native user sees the "Order Confirmation" page within 2000 ms
		And the native checkout ticket summary shows the delivery pending state
		And the native checkout delivery instructions match:
			"""
			Your tickets aren't ready yet. We'll notify you when they're available.
			"""

	@automation
	Scenario: Native user purchases fulfilled mobile delivery tickets
		Given the native user completed authentication
		And the native user opens checkout for a fulfilled mobile delivery ticket
		When the native user chooses Credit Card as the payment method
		And the native user submits the order
		Then the native user sees the "Order Confirmation" page within 2000 ms
		And the native checkout ticket summary shows delivered tickets
		And the native checkout delivery instructions match:
			"""
			Your tickets are ready in the the app app.
			"""

	@automation
	Scenario Outline: Native contact validation blocks transfer checkout
		Given the native user completed authentication
		And the native user opens checkout for a <transfer_type> transfer ticket
		And the native user chooses Credit Card as the payment method
		And the native user submits the order
		And the native user sees the contact information page within 2000 ms
		When the native user submits contact verification with missing <contact_detail>
		Then the native checkout inline error reads "<expected_error_message>" within 750 ms
		And the native user remains on contact verification

		Examples:
			| transfer_type | contact_detail | expected_error_message    |
			| Ticketmaster  | first name     | Please fill in this field |
			| Ticketmaster  | last name      | Please fill in this field |
			| Ticketmaster  | email address  | Email address required    |

	@automation
	Scenario Outline: Native billing validation blocks mail delivery checkout
		Given the native user completed authentication
		And the native user opens checkout for a mail delivery ticket
		And the native user chooses Credit Card as the payment method
		And the native user submits the order
		And the native user sees the billing address page within 2000 ms
		When the native user submits billing verification with missing <billing_detail>
		Then the native checkout inline error reads "<expected_error_message>" within 750 ms
		And the native user remains on billing verification

		Examples:
			| billing_detail | expected_error_message    |
			| name           | Please fill in this field |
			| address        | Please fill in this field |

	@automation
	Scenario Outline: Native ticket type keeps checkout details consistent after purchase
		Given the native user completed authentication
		And the native user opens checkout for a <ticket_type> ticket
		When the native user chooses Credit Card as the payment method
		And the native user submits the order
		Then the native user sees the "Order Confirmation" page within 2000 ms
		And the native checkout ticket summary shows the "<expected_tag>" tag
		And the native checkout ticket summary matches the cart event date
		And the native checkout ticket summary matches the cart event time
		And the native checkout ticket summary matches the cart seats

		Examples:
			| ticket_type               | expected_tag      |
			| mobile transfer           | Mobile Transfer   |
			| mail delivery             | Shipping Required |
			| print required            | Print Required    |
			| pending mobile delivery   | Mobile Delivery   |
			| fulfilled mobile delivery | Mobile Delivery   |

	@automation-pending
	Scenario Outline: Native provider payment completes ticket type checkout
		Given the native user completed authentication
		And the native manual tester opens checkout for a <ticket_type> ticket
		When the native manual tester chooses <payment_method> as the payment method
		And the native manual tester authorizes the provider payment
		And the native manual tester completes any ticket type verification
		Then the native manual tester sees the "Order Confirmation" page within 2000 ms
		And the native checkout ticket summary shows the "<expected_tag>" tag

		Examples:
			| ticket_type      | payment_method | expected_tag       |
			| mobile transfer  | Apple Pay      | Mobile Transfer    |
			| mobile transfer  | Google Pay     | Mobile Transfer    |
			| mail delivery    | Apple Pay      | Shipping Required  |
			| mail delivery    | Google Pay     | Shipping Required  |
			| print required   | Apple Pay      | Print Required     |
			| print required   | Google Pay     | Print Required     |

	@automation-pending
	Scenario Outline: Native external ticket handoff instructions match the provider
		Given the native manual tester completed a purchase for a <ticket_provider> transfer ticket
		When the native manual tester follows the external claim instructions
		Then the native manual tester reaches the <ticket_provider> claim experience
		And the native manual tester accepts the ticket transfer
		And the native manual tester sees the transfer accepted state outside the app

		Examples:
			| ticket_provider       |
			| Ticketmaster          |
			| Major League Baseball |
			| SeatGeek              |
			| Paciolan              |

	@automation-pending
	Scenario: Native mail delivery fulfillment follows the shipping timeline
		Given the native manual tester completed a purchase for a mail delivery ticket
		When the native manual tester reviews the order before the event
		Then the native manual tester sees mail delivery instructions
		And the native manual tester verifies shipment through the delivery provider
