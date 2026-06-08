@checkout
@web
Feature: Checkout mobile delivery tickets

	@automation
	@smoke
	Scenario Outline: Existing User Purchases mobile delivery ticket and tickets pending for delivery
		Given the user completed authentication
		And the user chooses mobile delivery non-MajorLeagueBaseball ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		Then the user sees the "Order Confirmation" page
		And the user sees the order unfulfilled
		And the user sees the "Mobile Delivery" section with the message:
			"""
			Download and share your mobile tickets for quick scanning at the venue.
			"""
		And the user sees the "Mobile Delivery" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method |
			| Affirm         |
			| Credit Card    |
			| PayPal         |

			@manual
	@smoke
	Scenario Outline: Existing User Purchases mobile delivery ticket and tickets pending for delivery (with biometric payment)
		Given the user completed authentication
		And the user chooses mobile delivery non-MajorLeagueBaseball ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		Then the user sees the "Order Confirmation" page
		And the user sees the order unfulfilled
		And the user sees the "Mobile Delivery" section with the message:
			"""
			Download and share your mobile tickets for quick scanning at the venue.
			"""
		And the user sees the "Mobile Delivery" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method |
			| Apple Pay      |
			| Google Pay     |

	@automation
	@smoke
	Scenario Outline: New User Purchases mobile delivery ticket and tickets pending for delivery
		Given the user chooses mobile delivery ticket
		And the user completed authentication
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		Then the user sees the "Order Confirmation" page
		And the user sees the order unfulfilled
		And the user sees the "Mobile Delivery" section with the message:
			"""
			Download and share your mobile tickets for quick scanning at the venue.
			"""
		And the user sees the "Mobile Delivery" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method | phone_number|
			| Affirm         ||
			| Credit Card    ||
			| PayPal         ||

			@manual
	@smoke
	Scenario Outline: New User Purchases mobile delivery ticket and tickets pending for delivery (with biometric payment)
		Given the user chooses mobile delivery ticket
		And the user completed authentication
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		Then the user sees the "Order Confirmation" page
		And the user sees the order unfulfilled
		And the user sees the "Mobile Delivery" section with the message:
			"""
			Download and share your mobile tickets for quick scanning at the venue.
			"""
		And the user sees the "Mobile Delivery" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method | phone_number|
			| Apple Pay      ||
			| Google Pay     ||

	@automation
	@smoke
	Scenario Outline: Existing User Purchases mobile delivery ticket and order fulfills
		Given the user completed authentication
		And the user chooses mobile delivery non-MajorLeagueBaseball ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		Then the user sees the "Order Confirmation" page
		And the user sees the tickets delivered
		And the user doesn't see the "Mobile Delivery" section with the message:
			"""
			Download and share your mobile tickets for quick scanning at the venue.
			"""
		And the user sees the "Mobile Delivery" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method |
			| Affirm         |
			| Credit Card    |
			| PayPal         |

			@manual
	@smoke
	Scenario Outline: Existing User Purchases mobile delivery ticket and order fulfills (with biometric payment)
		Given the user completed authentication
		And the user chooses mobile delivery non-MajorLeagueBaseball ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		Then the user sees the "Order Confirmation" page
		And the user sees the tickets delivered
		And the user doesn't see the "Mobile Delivery" section with the message:
			"""
			Download and share your mobile tickets for quick scanning at the venue.
			"""
		And the user sees the "Mobile Delivery" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method |
			| Apple Pay      |
			| Google Pay     |

	@automation
	@smoke
	Scenario Outline: New User Purchases mobile delivery non-MajorLeagueBaseball ticket and order fulfills
		Given the user chooses mobile delivery non-MajorLeagueBaseball ticket
		And the user completed authentication
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		Then the user sees the "Order Confirmation" page
		And the user sees the tickets delivered
		And the user doesn't see the "Mobile Delivery" section with the message:
			"""
			Download and share your mobile tickets for quick scanning at the venue.
			"""
		And the user sees the "Mobile Delivery" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method | phone_number|
			| Affirm         ||
			| Credit Card    ||
			| PayPal         ||

			@manual
	@smoke
	Scenario Outline: New User Purchases mobile delivery non-MajorLeagueBaseball ticket and order fulfills (with biometric payment)
		Given the user chooses mobile delivery non-MajorLeagueBaseball ticket
		And the user completed authentication
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the page loader with "Hang tight, We're securing your tickets" message
		Then the user sees the "Order Confirmation" page
		And the user sees the tickets delivered
		And the user doesn't see the "Mobile Delivery" section with the message:
			"""
			Download and share your mobile tickets for quick scanning at the venue.
			"""
		And the user sees the "Mobile Delivery" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method | phone_number|
			| Apple Pay      ||
			| Google Pay     ||
