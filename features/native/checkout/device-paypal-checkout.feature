@checkout
@e2e
@paypal
@native
@payment
Feature: PayPal Checkout native

	Background:
		Given the native user selected a mobile delivery ticket

	@automation
	Scenario Outline: PayPal payment option renders within 1 second
		Given the native checkout user is <auth_state>
		And the native user is on the checkout screen with selected tickets
		When the native user opens the payment method selection
		Then the native user sees the PayPal payment option within 1000 ms

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario Outline: Render PayPal text on "Place Order" button
		Given the native checkout user is <auth_state>
		And the native user is on the checkout screen with selected tickets
		When the native user opens the payment method selection
		And the native user chooses the PayPal payment option
		Then the native user sees the PayPal checkout CTA text "Pay with PayPal" within 1000 ms

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	@smoke
	# Deterministic gap: requires PayPal account auth, provider webview completion, and order placement outside repo control.
	Scenario: New User Completes checkout with PayPal payment option
		Given the user is on the "Checkout" page
		And the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user authorizes the payment in the "PayPal" modal
		And the user sees the "Almost Finished" page
		And the user provides details:
			| Field         | Value                         |
			| Email Address | cpatel.contractor@example.com |
			| Phone Number  | +1-707563-1267                |
		And the user presses on the "Complete Order" button
		And the user returns to the myapp app
		And the user sees 'Almost Done' screen
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	@smoke
	# Deterministic gap: requires PayPal account auth, provider webview completion, and order placement outside repo control.
	Scenario: Existing User Completes checkout with PayPal payment option
		Given the user completed authentication
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user authorizes the payment in the "PayPal" modal
		And the user returns to the myapp app
		And the user sees 'Almost Done' screen
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires PayPal account auth and provider-controlled cancellation state.
	Scenario Outline: User cancels PayPal payment flow
		Given the user is <auth_state>
		And the user is on the "Checkout" page
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user cancels the payment in the "PayPal" modal
		Then the user no longer sees the "PayPal" modal within 1000 ms
		And the user sees the "Checkout" page within 1000 ms

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	# Deterministic gap: requires PayPal account auth and provider-controlled Return to the app behavior.
	Scenario Outline: User cancels PayPal payment flow using "Return to the app"
		Given the user is <auth_state>
		And the user is on the "Checkout" page
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user presses on "Return to the app"
		Then the "PayPal" modal closes
		And the user sees the "Checkout" page within 1000 ms

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	# Deterministic gap: requires controlled device network failure during provider authorization.
	Scenario Outline: PayPal payment fails due to a network error on the mobile app
		Given the user is <auth_state>
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the network connection becomes unavailable
		And the user authorizes the payment in the "PayPal" modal
		Then the user sees an error message:
			"""
			Try again. Your payment didn't go through because something went wrong on our end.
			"""

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	# Deterministic gap: requires controlled device network failure and successful provider retry/order placement.
	Scenario: New User Retry PayPal after network failure
		Given the user previously experienced a network error message after payment attempt
		And the network connection becomes available
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user authorizes the payment in the "PayPal" modal
		And the user no longer sees an error message:
			"""
			Try again. Your payment didn't go through because something went wrong on our end.
			"""
		And the user sees the "Almost Finished" page
		And the user provides details:
			| Field         | Value             |
			| Email Address | buyer_email_value |
			| Phone Number  | buyer_phone       |
		And the user presses on the "Complete Order" button
		And the user returns to the myapp app
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires controlled device network failure and successful provider retry/order placement.
	Scenario: Existing User Retry PayPal after network failure
		Given the user completed authentication
		And the user previously saw a network error message after payment attempt
		And the network connection becomes available
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user authorizes the payment in the "PayPal" modal
		And the user no longer sees an error message:
			"""
			Try again. Your payment didn't go through because something went wrong on our end.
			"""
		And the user returns to the myapp app
		And the user sees 'Almost Done' screen
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires provider-controlled cancellation state, auth, and order placement after retry.
	Scenario: New User Retry after canceling previous PayPal attempt
		Given the user previously canceled the PayPal payment flow
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user authorizes the payment in the "PayPal" modal
		And the user sees the "Almost Finished" page
		And the user provides details:
			| Field         | Value             |
			| Email Address | buyer_email_value |
			| Phone Number  | buyer_phone       |
		And the user presses on the "Complete Order" button
		And the user returns to the myapp app
		And the user sees 'Almost Done' screen
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires provider-controlled cancellation state, auth, and order placement after retry.
	Scenario: Existing User Retry after canceling previous PayPal attempt
		Given the user completed authentication
		And the user previously canceled the PayPal payment flow
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user authorizes the payment in the "PayPal" modal
		And the user returns to the myapp app
		And the user sees 'Almost Done' screen
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires PayPal app installation, app switching, provider auth, and order placement outside repo control.
	Scenario: PayPal payment with mobile app integration
		Given the user possesses the PayPal mobile app installed
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user sees the "Open in PayPal App" button
		And the user presses on "Open in PayPal App"
		And the PayPal app launches successfully
		And the user authorizes the payment in the PayPal app
		And the user returns to the the app app
		And the user sees 'Almost Done' screen
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires provider webview/app-switching state outside repo control.
	Scenario: Handle app switching during PayPal payment flow
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user switches to another app
		And the user returns to the checkout screen
		Then the user sees the "PayPal" modal remains visible
		And the user continues the PayPal payment flow from the current state
		And the user returns to the myapp app
		And the user sees 'Almost Done' screen
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires PayPal provider invalid-credential validation state.
	Scenario: PayPal payment fails due to invalid credentials on the mobile app
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides invalid PayPal credentials
			| Email             | Password               |
			| valid_buyer_email | invalid_buyer_password |
		Then the user sees an error message:
			"""
			Check your info and try again.
			"""

	@manual
	# Deterministic gap: requires PayPal provider financing state and order placement outside repo control.
	Scenario: PayPal Pay in Full option completes checkout
		Given the user is on the "Checkout" page
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user chooses "Pay in full" option
		And the user presses on "Review Order" button
		And the user returns to the myapp app
		And the user sees 'Almost Done' screen
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires PayPal provider financing state, billing entry, and order placement outside repo control.
	Scenario: PayPal Pay in 4 option completes checkout
		Given the user is on the "Checkout" page
		And the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user chooses "Pay in 4" option
		When the user presses on "Continue to Pay in 4" button
		And the user provides the billing address
		And the user provides the credit card for auto pay
		And the user checks the loan agreement and payment authorization checkbox
		And the user chooses "6 month" option
		And the user checks the disclosure agreement checkbox and presses "agree & continue" button
		And the user presses on "Review Order" button
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires PayPal provider financing state, personal data entry, and order placement outside repo control.
	Scenario: PayPal Pay Monthly option completes checkout
		Given the user is on the "Checkout" page
		And the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user chooses "Pay Monthly" option
		When the user presses on "Continue to Pay Monthly" button
		And the user provides the billing address
		And the user provides the phone number
		And the user provides date of birth
		And the user provides SSN last 4 digits
		And the user presses "Agree & continue" button
		And the user presses on "Review Order" button
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires PayPal provider financing state after account auth.
	Scenario Outline: PayPal payment option selection for authenticated users
		Given the user completed authentication
		And the user is on the "Checkout" page
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user chooses "<payment_option>" option
		Then the user sees the primary CTA in the "PayPal" modal change to "<expected_button_text>"

		Examples:
			| payment_option | expected_button_text    |
			| Pay in Full    | Review Order            |
			| Pay in 4       | Continue to Pay in 4    |
			| Pay Monthly    | Continue to Pay Monthly |

	@manual
	# Deterministic gap: requires PayPal provider card-entry state and order placement outside repo control.
	Scenario: PayPal checkout with adding new credit card
		Given the user is on the "Checkout" page
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user sees the PayPal home screen with payment options within 1500 ms
		And the user presses on "Payment Method" section
		And the user presses on "Add Card" option
		And the user provides card details:
			| First Name | Last Name | Card Number      | Expiry Date | CVV | Street Address | City     | State | Zip Code |
			| John       | Doe       | 4111111111111111 | 12/25       | 123 | 123 Main St    | New York | NY    | 10001    |
		And the user checks "Set card as preferred" checkbox
		And the user presses on "Save" button
		And the user sees the PayPal home screen with payment options
		And the user presses on "Review Order" button
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires seeded PayPal stored payment methods and provider completion.
	Scenario: PayPal checkout with selecting stored card
		Given the user is on the "Checkout" page
		And the user possesses stored payment methods in PayPal
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user sees the PayPal home screen with payment options
		And the user presses on "Payment Method" section
		And the user sees all stored payment methods
		And the user chooses a stored card from the list
		And the user sees the PayPal home screen with payment options
		And the user presses on "Review Order" button
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires seeded PayPal expired stored card state and provider completion.
	Scenario: PayPal checkout with expired stored card
		Given the user is on the "Checkout" page
		And the user possesses an expired stored card in PayPal
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user sees the PayPal home screen with payment options
		And the user presses on "Payment Method" section
		Then the user sees the expired card appears grayed out
		And the user is unable to select the expired card
		And the user chooses a valid stored card from the list
		And the user sees the PayPal home screen with payment options
		And the user presses on "Review Order" button
		And the user sees the "Order Confirmation" page within 1000 ms

	@manual
	# Deterministic gap: requires PayPal provider card-entry validation state.
	Scenario: PayPal checkout prevents adding expired card
		Given the user is on the "Checkout" page
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user sees the PayPal home screen with payment options
		And the user presses on "Payment Method" section
		And the user presses on "Add Card" option
		And the user provides card details:
			| First Name | Last Name | Card Number      | Expiry Date | CVV | Street Address | City     | State | Zip Code |
			| John       | Doe       | 4111111111111111 | 01/20       | 123 | 123 Main St    | New York | NY    | 10001    |
		Then the user sees an error message:
			"""
			Please enter a valid expiry date.
			"""
		And the user is unable to save the expired card

	@manual
	# Deterministic gap: requires multi-ticket purchase setup, provider auth, and order-placement side effects.
	Scenario Outline: PayPal checkout with multiple mobile delivery tickets
		Given the user is purchasing more than one mobile delivery ticket
		And the user is on the "Checkout" page
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides valid PayPal credentials
			| Email             | Password             |
			| valid_buyer_email | valid_buyer_password |
		And the user authorizes the payment in the "PayPal" modal
		And the user returns to the myapp app
		And the user sees the myapp loading animation
		Then the user sees the "Ticket Dealing" screen
		And the user shares one ticket via <contact_method>: "<contact_value>"
		And the user closes the "Ticket Dealing" screen
		And the user sees the ticket sent popup alert
		And the user sees the "Order Confirmation" page within 1000 ms

		Examples:
			| contact_method | contact_value                 |
			| email          | cpatel.contractor@example.com |
			| phone number   | +1-707563-1267                |

	@manual
	# Deterministic gap: requires first-run system permission state and provider webview/app handling.
	Scenario Outline: PayPal system permission prompt on new device
		Given the user is on a new device
		And the user is on the "Checkout" page
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the system permission prompt: "the app Wants to Use PayPal.com to Sign In"
		And the user sees the message: "This allows the app and website to share information about you"
		And the user <action> the permission prompt
		Then <expected_result>

		Examples:
			| action    | expected_result                                                              |
			| cancels   | the permission prompt closes and the user remains on the "Checkout" page     |
			| continues | the user sees the "PayPal" modal within 2000 ms and can proceed with payment |

	@manual
	# Deterministic gap: requires PayPal OTP delivery and provider auth state outside repo control.
	Scenario: PayPal checkout with OTP verification flow
		Given the user is on the "Checkout" page
		When the user presses on the "Payment" section
		And the user chooses the PayPal payment option
		And the user presses on "Pay with PayPal" button
		And the user sees the "PayPal" modal within 2000 ms
		And the user provides email address: "buyer_email_value"
		And PayPal sends OTP to the registered email
		And the user sees the OTP verification screen
		And the user enters the OTP
		And the user authorizes the payment in the "PayPal" modal
		And the user returns to the myapp app
		And the user sees 'Almost Done' screen
		And the user sees the myapp loading animation
		And the user sees the "Order Confirmation" page within 1000 ms
