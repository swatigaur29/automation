@checkout
@web
Feature: Checkout mobile transfer tickets

	@automation
	@smoke
	Scenario Outline: Existing User purchases a mobile transfer ticket
		Given the user completed authentication
		And the user chooses mobile transfer of type <transfer_type> ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Your Contact Information
			"""
		And the user's contact fields are pre-populated
		And the user presses the "Continue" button
		And the user sees the "Order Confirmation" page
		And the user sees the "Mobile Transfer Ticket" section with the message:
			"""
			Due to restrictions set by the venue, you'll receive your tickets via <ticket_provider> (outside of the the app app).
			Check your email at <email_address> for instructions and a link to claim your tickets. You must accept the ticket transfer to scan in at the venue.
			"""
		And the user sees the "Mobile Transfer" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| transfer_type          | ticket_provider          | payment_method | email_address  |
			| TicketMaster           | TicketMaster             | Affirm         | qa@example.com |
			| TicketMaster           | TicketMaster             | Credit Card    | qa@example.com |
			| TicketMaster           | TicketMaster             | PayPal         | qa@example.com |
			| MajorLeagueBaseball    | Major League Baseball    | Affirm         | qa@example.com |
			| MajorLeagueBaseball    | Major League Baseball    | Credit Card    | qa@example.com |
			| MajorLeagueBaseball    | Major League Baseball    | PayPal         | qa@example.com |
			| SeatGeek               | SeatGeek                 | Affirm         | qa@example.com |
			| SeatGeek               | SeatGeek                 | Credit Card    | qa@example.com |
			| SeatGeek               | SeatGeek                 | PayPal         | qa@example.com |
			| TomorrowXTogether      | Tomorrow X Together      | Affirm         | qa@example.com |
			| TomorrowXTogether      | Tomorrow X Together      | Credit Card    | qa@example.com |
			| TomorrowXTogether      | Tomorrow X Together      | PayPal         | qa@example.com |
			| Access                 | Access                   | Affirm         | qa@example.com |
			| Access                 | Access                   | Credit Card    | qa@example.com |
			| Access                 | Access                   | PayPal         | qa@example.com |
			| Paciolan               | Paciolan                 | Affirm         | qa@example.com |
			| Paciolan               | Paciolan                 | Credit Card    | qa@example.com |
			| Paciolan               | Paciolan                 | PayPal         | qa@example.com |

	@manual
	@smoke
	Scenario Outline: Existing User purchases a mobile transfer ticket with biometric payment
		Given the user completed authentication
		And the user chooses mobile transfer of type <transfer_type> ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Your Contact Information
			"""
		And the user's contact fields are pre-populated
		And the user presses the "Continue" button
		And the user sees the "Order Confirmation" page
		And the user sees the "Mobile Transfer Ticket" section with the message:
			"""
			Due to restrictions set by the venue, you'll receive your tickets via <ticket_provider> (outside of the the app app).
			Check your email at <email_address> for instructions and a link to claim your tickets. You must accept the ticket transfer to scan in at the venue.
			"""
		And the user sees the "Mobile Transfer" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| transfer_type          | ticket_provider          | payment_method | email_address  |
			| TicketMaster           | TicketMaster             | Apple Pay      | qa@example.com |
			| TicketMaster           | TicketMaster             | Google Pay     | qa@example.com |
			| MajorLeagueBaseball    | Major League Baseball    | Apple Pay      | qa@example.com |
			| MajorLeagueBaseball    | Major League Baseball    | Google Pay     | qa@example.com |
			| SeatGeek               | SeatGeek                 | Apple Pay      | qa@example.com |
			| SeatGeek               | SeatGeek                 | Google Pay     | qa@example.com |
			| TomorrowXTogether      | Tomorrow X Together      | Apple Pay      | qa@example.com |
			| TomorrowXTogether      | Tomorrow X Together      | Google Pay     | qa@example.com |
			| Access                 | Access                   | Apple Pay      | qa@example.com |
			| Access                 | Access                   | Google Pay     | qa@example.com |
			| Paciolan               | Paciolan                 | Apple Pay      | qa@example.com |
			| Paciolan               | Paciolan                 | Google Pay     | qa@example.com |

	@automation
	@smoke
	Scenario Outline: New User purchases a mobile transfer ticket
		Given the user chooses mobile transfer of type <transfer_type> ticket
		And the user completed authentication using <email_address>
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Your Contact Information
			"""
		And the user provides the details:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			"""
		And the user presses the "Continue" button
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the "Order Confirmation" page
		And the user sees the "Mobile Transfer Ticket" section with the message:
			"""
			Due to restrictions set by the venue, you'll receive your tickets via <ticket_provider> (outside of the the app app).
			Check your email at <email_address> for instructions and a link to claim your tickets. You must accept the ticket transfer to scan in at the venue.
			"""
		And the user sees the "Mobile Transfer" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| transfer_type          | ticket_provider          | payment_method | first_name | last_name | email_address               | phone_number |
			| TicketMaster           | TicketMaster             | Affirm         | New        | User      | qa+<unique_id>@example.com |              |
			| TicketMaster           | TicketMaster             | Credit Card    | New        | User      | qa+<unique_id>@example.com |              |
			| TicketMaster           | TicketMaster             | PayPal         | New        | User      | qa+<unique_id>@example.com |              |
			| MajorLeagueBaseball    | Major League Baseball    | Affirm         | New        | User      | qa+<unique_id>@example.com |              |
			| MajorLeagueBaseball    | Major League Baseball    | Credit Card    | New        | User      | qa+<unique_id>@example.com |              |
			| MajorLeagueBaseball    | Major League Baseball    | PayPal         | New        | User      | qa+<unique_id>@example.com |              |
			| SeatGeek               | SeatGeek                 | Affirm         | New        | User      | qa+<unique_id>@example.com |              |
			| SeatGeek               | SeatGeek                 | Credit Card    | New        | User      | qa+<unique_id>@example.com |              |
			| SeatGeek               | SeatGeek                 | PayPal         | New        | User      | qa+<unique_id>@example.com |              |
			| TomorrowXTogether      | Tomorrow X Together      | Affirm         | New        | User      | qa+<unique_id>@example.com |              |
			| TomorrowXTogether      | Tomorrow X Together      | Credit Card    | New        | User      | qa+<unique_id>@example.com |              |
			| TomorrowXTogether      | Tomorrow X Together      | PayPal         | New        | User      | qa+<unique_id>@example.com |              |
			| Access                 | Access                   | Affirm         | New        | User      | qa+<unique_id>@example.com |              |
			| Access                 | Access                   | Credit Card    | New        | User      | qa+<unique_id>@example.com |              |
			| Access                 | Access                   | PayPal         | New        | User      | qa+<unique_id>@example.com |              |
			| Paciolan               | Paciolan                 | Affirm         | New        | User      | qa+<unique_id>@example.com |              |
			| Paciolan               | Paciolan                 | Credit Card    | New        | User      | qa+<unique_id>@example.com |              |
			| Paciolan               | Paciolan                 | PayPal         | New        | User      | qa+<unique_id>@example.com |              |

@manual
	@smoke
	Scenario Outline: New User purchases a mobile transfer ticket (with biometric payment)
		Given the user chooses mobile transfer of type <transfer_type> ticket
		And the user completed authentication using <email_address>
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Your Contact Information
			"""
		And the user provides the details:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			"""
		And the user presses the "Continue" button
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the "Order Confirmation" page
		And the user sees the "Mobile Transfer Ticket" section with the message:
			"""
			Due to restrictions set by the venue, you'll receive your tickets via <ticket_provider> (outside of the the app app).
			Check your email at <email_address> for instructions and a link to claim your tickets. You must accept the ticket transfer to scan in at the venue.
			"""
		And the user sees the "Mobile Transfer" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| transfer_type          | ticket_provider          | payment_method | first_name | last_name | email_address               | phone_number |
			| TicketMaster           | TicketMaster             | Apple Pay      | New        | User      | qa+<unique_id>@example.com |              |
			| TicketMaster           | TicketMaster             | Google Pay     | New        | User      | qa+<unique_id>@example.com |              |
			| MajorLeagueBaseball    | Major League Baseball    | Apple Pay      | New        | User      | qa+<unique_id>@example.com |              |
			| MajorLeagueBaseball    | Major League Baseball    | Google Pay     | New        | User      | qa+<unique_id>@example.com |              |
			| SeatGeek               | SeatGeek                 | Apple Pay      | New        | User      | qa+<unique_id>@example.com |              |
			| SeatGeek               | SeatGeek                 | Google Pay     | New        | User      | qa+<unique_id>@example.com |              |
			| TomorrowXTogether      | Tomorrow X Together      | Apple Pay      | New        | User      | qa+<unique_id>@example.com |              |
			| TomorrowXTogether      | Tomorrow X Together      | Google Pay     | New        | User      | qa+<unique_id>@example.com |              |
			| Access                 | Access                   | Apple Pay      | New        | User      | qa+<unique_id>@example.com |              |
			| Access                 | Access                   | Google Pay     | New        | User      | qa+<unique_id>@example.com |              |
			| Paciolan               | Paciolan                 | Apple Pay      | New        | User      | qa+<unique_id>@example.com |              |
			| Paciolan               | Paciolan                 | Google Pay     | New        | User      | qa+<unique_id>@example.com |              |

	@automation
	@smoke
	Scenario Outline: Existing User receives mobile transfer tickets after purchase
		Given the user completed authentication
		And the user chooses mobile transfer ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Your Contact Information
			"""
		And the user's contact fields are pre-populated
		And the user presses the "Continue" button
		And the user sees the "Order Confirmation" page
		And the user sees the tickets delivered
		And the user sees the "Mobile Transfer Ticket" section with the message:
			"""
			1. Look for an email at <email_address> with a link to claim your tickets via <ticket_provider>.
			2. Click the link in the transfer email to accept your tickets.
			3. Log in or create an account on <ticket_provider>.
			4. Follow the prompt to accept your mobile tickets.
			"""
		And the user sees the "Mobile Transfer" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| ticket_provider | payment_method | email_address             |
			| TicketMaster    | Affirm         | qa@example.com |
			| TicketMaster    | Credit Card    | qa@example.com |
			| TicketMaster    | PayPal         | qa@example.com |
			| SeatGeek        | Affirm         | qa@example.com |
			| SeatGeek        | Credit Card    | qa@example.com |
			| SeatGeek        | PayPal         | qa@example.com |
			| Access             | Affirm         | qa@example.com |
			| Access             | Credit Card    | qa@example.com |
			| Access             | PayPal         | qa@example.com |
			| Paciolan        | Affirm         | qa@example.com |
			| Paciolan        | Credit Card    | qa@example.com |
			| Paciolan        | PayPal         | qa@example.com |

			@manual
	@smoke
	Scenario Outline: Existing User receives mobile transfer tickets after purchase (with biometric payment)
		Given the user completed authentication
		And the user chooses mobile transfer ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Your Contact Information
			"""
		And the user's contact fields are pre-populated
		And the user presses the "Continue" button
		And the user sees the "Order Confirmation" page
		And the user sees the tickets delivered
		And the user sees the "Mobile Transfer Ticket" section with the message:
			"""
			1. Look for an email at <email_address> with a link to claim your tickets via <ticket_provider>.
			2. Click the link in the transfer email to accept your tickets.
			3. Log in or create an account on <ticket_provider>.
			4. Follow the prompt to accept your mobile tickets.
			"""
		And the user sees the "Mobile Transfer" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| ticket_provider | payment_method | email_address             |
			| TicketMaster    | Apple Pay      | qa@example.com |
			| TicketMaster    | Google Pay     | qa@example.com |
			| SeatGeek        | Apple Pay      | qa@example.com |
			| SeatGeek        | Google Pay     | qa@example.com |
			| Access             | Apple Pay      | qa@example.com |
			| Access             | Google Pay     | qa@example.com |
			| Paciolan        | Apple Pay      | qa@example.com |
			| Paciolan        | Google Pay     | qa@example.com |

	@automation
	@smoke
	Scenario Outline: New User receives mobile transfer tickets after purchase
		Given the user chooses mobile transfer ticket
		And the user completed authentication using <email_address>
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Your Contact Information
			"""
		And the user provides the details:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			"""
		And the user presses the "Continue" button
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the "Order Confirmation" page
		And the user sees the tickets delivered
		And the user sees the "Mobile Transfer Ticket" section with the message:
			"""
			1. Look for an email at <email_address> with a link to claim your tickets via <ticket_provider>.
			2. Click the link in the transfer email to accept your tickets.
			3. Log in or create an account on <ticket_provider>.
			4. Follow the prompt to accept your mobile tickets.
			"""
		And the user sees the "Mobile Transfer" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| ticket_provider | payment_method | first_name | last_name | email_address            | phone_number|
			| TicketMaster    | Affirm         | New        | User      | qa+<unique_id>@example.com||
			| TicketMaster    | Credit Card    | New        | User      | qa+<unique_id>@example.com||
			| TicketMaster    | PayPal         | New        | User      | qa+<unique_id>@example.com||
			| SeatGeek        | Affirm         | New        | User      | qa+<unique_id>@example.com||
			| SeatGeek        | Credit Card    | New        | User      | qa+<unique_id>@example.com||
			| SeatGeek        | PayPal         | New        | User      | qa+<unique_id>@example.com||
			| Access          | Affirm         | New        | User      | qa+<unique_id>@example.com||
			| Access          | Credit Card    | New        | User      | qa+<unique_id>@example.com||
			| Access          | PayPal         | New        | User      | qa+<unique_id>@example.com||
			| Paciolan        | Affirm         | New        | User      | qa+<unique_id>@example.com||
			| Paciolan        | Credit Card    | New        | User      | qa+<unique_id>@example.com||
			| Paciolan        | PayPal         | New        | User      | qa+<unique_id>@example.com||

@manual
	@smoke
	Scenario Outline: New User receives mobile transfer tickets after purchase (with biometric payment)
		Given the user chooses mobile transfer ticket
		And the user completed authentication using <email_address>
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Your Contact Information
			"""
		And the user provides the details:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			"""
		And the user presses the "Continue" button
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the "Order Confirmation" page
		And the user sees the tickets delivered
		And the user sees the "Mobile Transfer Ticket" section with the message:
			"""
			1. Look for an email at <email_address> with a link to claim your tickets via <ticket_provider>.
			2. Click the link in the transfer email to accept your tickets.
			3. Log in or create an account on <ticket_provider>.
			4. Follow the prompt to accept your mobile tickets.
			"""
		And the user sees the "Mobile Transfer" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| ticket_provider | payment_method | first_name | last_name | email_address            | phone_number|
			| TicketMaster    | Apple Pay      | New        | User      | qa+<unique_id>@example.com||
			| TicketMaster    | Google Pay     | New        | User      | qa+<unique_id>@example.com||
			| SeatGeek        | Apple Pay      | New        | User      | qa+<unique_id>@example.com||
			| SeatGeek        | Google Pay     | New        | User      | qa+<unique_id>@example.com||
			| Access          | Apple Pay      | New        | User      | qa+<unique_id>@example.com||
			| Access          | Google Pay     | New        | User      | qa+<unique_id>@example.com||
			| Paciolan        | Apple Pay      | New        | User      | qa+<unique_id>@example.com||
			| Paciolan        | Google Pay     | New        | User      | qa+<unique_id>@example.com||
