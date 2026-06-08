# cspell:words VCN cutover

@checkout
@e2e
@payment
@web
Feature: Payment Orchestrator cutover web checkout parity

	Background:
		Given the user selected tickets
		And the user is on the checkout page

	@automation
	@smoke
	Scenario Outline: Saved card checkout reaches order confirmation in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user completes the authentication flow
		And the user sees a stored credit card in the list of payment options
		And the user chooses the stored credit card option
		And the user sees the stored credit card option selected with a tick mark
		And the user submits the payment-orchestrator checkout order
		And the user sees the loading screen with the message:
			"""
			hang tight We're securing your tickets
			"""
		Then the user sees the order confirmation page within 1000 ms

		Examples:
			| gate_state |
			| off        |
			| on         |

	@automation
	Scenario Outline: New card checkout reaches order confirmation in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user completes authentication with a new account
		And the "Saved Cards" list shows no saved cards
		When the user opens the "Add Credit Card" modal
		And the user adds the following card:
			"""
			Card Number: 4111111111111111
			Expiration: 12/29
			CVV: 123
			Postal Code: 92010
			First Name: John
			Last Name: David
			Street Address: Americana Way
			City: Glendale
			State: CA
			Country: United States
			Card Type: Visa
			"""
		And the user sees the added credit card option selected with a tick mark
		And the user sees the new card listed under "Saved Payment Methods"
		And the user submits the payment-orchestrator checkout order
		Then the user sees the order confirmation page within 1000 ms

		Examples:
			| gate_state |
			| off        |
			| on         |

	@manual
	@p1
	Scenario Outline: Wallet and financing methods preserve checkout outcome in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user completes the authentication flow
		And the user is on the checkout page
		When the user chooses the <payment_method> payment option
		And the user completes the payment provider flow
		Then the user sees the order confirmation page

		Examples:
			| gate_state | payment_method |
			| off        | Apple Pay      |
			| on         | Apple Pay      |
			| off        | Google Pay     |
			| on         | Google Pay     |
			| off        | PayPal         |
			| on         | PayPal         |
			| off        | Affirm Direct  |
			| on         | Affirm Direct  |
			| off        | Affirm VCN     |
			| on         | Affirm VCN     |

	@manual
	@p1
	Scenario Outline: CVV challenge preserves behavior in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user is checking out on a new device
		And the user sees a valid credit card in the list of payment options
		And the user chooses the valid credit card option
		When the user presses the "Place Order" button
		And the user sees the card verification value modal within 750 ms
		And the user enters a valid card verification value
		And the user submits the card verification value
		Then the user sees the order confirmation page within 1000 ms

		Examples:
			| gate_state |
			| off        |
			| on         |

	@automation
	Scenario Outline: Invalid new card shows inline errors in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user completes authentication with a new account
		And the user opens the "Add Credit Card" modal
		When the user enters the following invalid card details:
			"""
			Card Number: 4000111111111115
			Expiration: 12/29
			CVV: 000
			Postal Code: 92010
			First Name: John
			Last Name: David
			Street Address: Americana Way
			City: Glendale
			State: CA
			Country: United States
			Card Type: Visa
			"""
		And the user submits the credit card form
		Then the user sees the following error message within 5000 ms:
			"""
			Please try again or use a different payment method.
			"""
		And the user stays on the payment-orchestrator checkout page

		Examples:
			| gate_state |
			| off        |
			| on         |

	@manual
	@p1
	Scenario Outline: Google Pay ticket protection conflict keeps both choices in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user completes the authentication flow
		And the user is on the checkout page
		And the user sees a "Make My Purchase Reimbursable" section
		When the user chooses the Google Pay payment option
		And the user chooses to add ticket protection
		Then the user sees the following choices:
			"""
			Continue without Protection
			Go Back
			"""

		Examples:
			| gate_state |
			| off        |
			| on         |

	@automation
	@p2
	Scenario Outline: Edit payment method delete clears selection in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user completes the authentication flow
		And the user sees a stored credit card in the list of payment options
		And the user opens payment editing from the payment-orchestrator checkout
		And the "Edit Payment Method" modal becomes visible
		When the user presses the delete button for the card ending in 1111
		Then the "Edit Payment Method" modal is no longer visible
		And the deleted card ending in 1111 no longer appears in the payment selection list within 1000 ms
		And the user sees no payment method selected by default on the checkout page
		And the user sees the empty-card credit card call to action

		Examples:
			| gate_state |
			| off        |
			| on         |

	@manual
	@p1
	Scenario Outline: Contact information routing preserves order-confirmation flow in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user chooses mobile transfer of type <transfer_type> ticket
		And the user completed authentication using <email_address>
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Your Contact Information
			"""
		And the user's contact fields are pre-populated
		And the user presses the "Continue" button
		And the user sees the "Order Confirmation" page
		And the route includes:
			"""
			/order/:transactionId
			"""

		Examples:
			| gate_state | transfer_type       | payment_method | email_address                |
			| off        | TicketMaster        | Credit Card    | qa+qa356@example.com         |
			| on         | TicketMaster        | Credit Card    | qa+qa356@example.com         |
			| off        | MajorLeagueBaseball | Credit Card    | qa+qa356+mlb@example.com     |
			| on         | MajorLeagueBaseball | Credit Card    | qa+qa356+mlb@example.com     |
			| off        | SeatGeek            | Credit Card    | qa+qa356+seatgeek@example.com |
			| on         | SeatGeek            | Credit Card    | qa+qa356+seatgeek@example.com |
			| off        | TomorrowXTogether   | Credit Card    | qa+qa356+txt@example.com     |
			| on         | TomorrowXTogether   | Credit Card    | qa+qa356+txt@example.com     |
			| off        | Access              | Credit Card    | qa+qa356+access@example.com  |
			| on         | Access              | Credit Card    | qa+qa356+access@example.com  |
			| off        | Paciolan            | Credit Card    | qa+qa356+paciolan@example.com |
			| on         | Paciolan            | Credit Card    | qa+qa356+paciolan@example.com |

	@manual
	@p1
	Scenario Outline: MLB opt-in preserves order-confirmation flow in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user picks an MLB ticket
		And the user <disclosure_action> the MLB opt-in checkbox
		When the user chooses <payment_method> as the payment method
		And the user places the order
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

		Examples:
			| gate_state | disclosure_action | payment_method |
			| off        | checks            | Credit Card    |
			| on         | checks            | Credit Card    |
			| off        | leaves unchecked  | Credit Card    |
			| on         | leaves unchecked  | Credit Card    |

	@manual
	@p1
	Scenario Outline: Unavailable listing recovery matches each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user completed the checkout process
		And the user is on the order confirmation page
		When the user goes back using back navigation
		Then the user arrives on the checkout page
		And the alert message includes
			"""
			Seats No Longer Available
			"""
		And the user presses the "Back to Event" button
		And the user arrives on the event page

		Examples:
			| gate_state |
			| off        |
			| on         |

	@manual
	@p1
	Scenario Outline: Network failure after place order remains retryable in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user completed the authentication flow
		And the user sees a valid credit card in the list of payment options
		And the user chooses the valid credit card option
		And the user sees the valid credit card option selected with a tick mark
		And the user disables the network connection
		When the user presses the "Place Order" button
		Then the user sees the following error message within 1000 ms:
			"""
			Something went wrong, and we couldn't process your information. Let's give it another shot.
			"""
		And the network connection works again
		And the user goes back using back navigation
		And the user remains on the checkout page
		And the user sees the valid credit card option selected with a tick mark
		And the user presses the "Place Order" button
		And the user sees the order confirmation page within 1000 ms

		Examples:
			| gate_state |
			| off        |
			| on         |

	@manual
	@p2
	Scenario Outline: Repeated invalid CVV removes stored card in each gate state
		Given the payment-orchestrator Statsig gate is <gate_state>
		And the user is checking out on a new device
		And the user sees a valid credit card in the list of payment options
		And the user chooses the valid credit card option
		When the user presses the "Place Order" button
		And the user sees the card verification value modal
		And the user enters an invalid card verification value 10 consecutive times
		And the user submits the card verification value each time
		Then the user sees the following error message within 1000 ms:
			"""
			You have exceeded 10 attempts to verify this device. Please select another payment method or add a new one.
			"""
		And the user no longer sees the credit card in the list of payment options
		And no other payment method appears selected
		And the user remains on the checkout page

		Examples:
			| gate_state |
			| off        |
			| on         |
