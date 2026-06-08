@checkout
@e2e
@mlb
@web
Feature: Checkout Major League Baseball MLB Ticket

	@automation
	@smoke
	Scenario: MLB data disclosure section appears within 1 second on web
		Given the user picks an MLB ticket
		Then the user sees the MLB data disclosure section within 1000 ms

	@automation
	@smoke
	Scenario: MLB opt-in checkbox shows in default state on web
		Given the user picks an MLB ticket
		And the user is on the checkout page
		Then the MLB opt-in checkbox appears unchecked by default

	@automation
	@smoke
	Scenario: MLB data disclosure section shows correct details on web
		Given the user picks an MLB ticket
		Then the user sees the MLB data disclosure section on the checkout page
		And the user sees the MLB webpage link in the email opt-in option
		And the user sees the MLB team webpage link as underlined text

	@automation
	@smoke
	Scenario: MLB data disclosure section excluded for non-MLB tickets on web
		Given the user picks a non-MLB ticket
		Then the MLB data disclosure section isn't visible
		And the user sees the checkout page with payment method selection

	Scenario Outline: Complete checkout with MLB ticket and opt-in option
		Given the user picks an <ticket_type> ticket
		And the user <disclosure_action> the MLB opt-in checkbox
		When the user initiates the checkout using <payment_method>
		And the web app shows "MLB Account Information" screen
		And the sub copy says
			"""
			We'll use this information to deliver your tickets from MLB to the the app app.
			"""
		And the note appears saying
			"""
			Note: If you already have an MLB Ballpark account, please use that email address.
			"""
		And the user enters the MLB email, first name and last name
		Then the user sees the order confirmation page within 2000 ms
		And the ticket detail section shows the "Verified MLB Tickets" badge on ticket summary panel

		@automation
		@smoke
		Examples: Automated
			| ticket_type | disclosure_action | payment_method |
			| MLB TM      | checks            | Credit Card    |
			| MLB TM      | checks            | PayPal         |
			| MLB TM      | leaves unchecked  | Credit Card    |
			| MLB TM      | leaves unchecked  | PayPal         |
			| MLB TDC     | checks            | Credit Card    |
			| MLB TDC     | checks            | PayPal         |
			| MLB TDC     | leaves unchecked  | Credit Card    |
			| MLB TDC     | leaves unchecked  | PayPal         |

		# cspell:ignore automatable
		# Google Pay requires a real Google account in the browser and Chrome's native
		# payment sheet—not automatable in standard Playwright. Affirm requires a
		# minimum order amount that QA fixture listings don't meet. Apple Pay requires
		# Safari with a valid Apple ID signed in. All three require manual verification.
		@manual
		Examples: Manual
			| ticket_type | disclosure_action | payment_method |
			| MLB TM      | checks            | Google Pay     |
			| MLB TM      | checks            | Affirm         |
			| MLB TM      | checks            | Apple Pay      |
			| MLB TM      | leaves unchecked  | Google Pay     |
			| MLB TM      | leaves unchecked  | Affirm         |
			| MLB TM      | leaves unchecked  | Apple Pay      |
			| MLB TDC     | checks            | Google Pay     |
			| MLB TDC     | checks            | Affirm         |
			| MLB TDC     | checks            | Apple Pay      |
			| MLB TDC     | leaves unchecked  | Google Pay     |
			| MLB TDC     | leaves unchecked  | Affirm         |
			| MLB TDC     | leaves unchecked  | Apple Pay      |

	@automation
	@smoke
	Scenario Outline: Complete checkout with non-MLB ticket
		Given the user picks a non-MLB ticket
		When the user chooses <payment_method> as the payment method
		And the user places the MLB order
		And the user sees contact information screen says
			"""
			Verify your Contact Information
			"""
		And the user sees the delivery information message:
			"""
			Due to restrictions set by the venue or the seller, these tickets delivered outside of the app to your contact email.
			"""
		Then the user sees the order confirmation page within 2000 ms
		And the MLB data disclosure section isn't visible
		And the ticket detail section doesn't show the "Verified MLB Tickets" badge on ticket summary panel

		Examples:
			| payment_method |
			| Affirm         |
			| Credit Card    |
			| PayPal         |

	@automation
	@smoke
	Scenario: MLB Account Information screen doesn't appear on subsequent purchases in same session
		Given the user picks an MLB TM or MLB TDC ticket
		When the user chooses Credit Card as the payment method
		And the user places the MLB order
		And the user enters the email, first name and last name associated with the MLB Ballpark account
		Then the user sees the order confirmation page within 2000 ms
		And the ticket detail section shows the "Verified MLB Tickets" badge on ticket summary panel
		And the user picks another MLB TM/MLB TDC ticket
		And the user reaches the checkout page
		And the user chooses Credit Card as the payment method
		And the user places the MLB order
		And the MLB Account Information screen doesn't appear
		And the user sees the order confirmation page within 2000 ms
		And the Order confirmation copy shows the same MLB account email that the user previously entered
		And the ticket detail section shows the "Verified MLB Tickets" badge on ticket summary panel
