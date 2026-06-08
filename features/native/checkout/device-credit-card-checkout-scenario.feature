@checkout
@e2e
@payment
@native
Feature: Native credit card checkout

	Background:
		Given the native credit card user is using the native app

	@automation
	@smoke
	Scenario: Complete a checkout using a previously used stored credit card
		Given the native credit card user completes authentication
		And the native credit card user owns a stored credit card
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees a stored credit card selected by default
		And the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a non-MLB mobile delivery listing
		And the native credit card user sees the stored credit card selected on checkout
		When the native credit card user presses the "Buy now with 1 tap" button
		Then the native credit card user sees the order confirmation screen within 1000 ms

	@automation
	@smoke
	Scenario Outline: User adds a new credit or debit card and completes checkout
		Given the native credit card user completes authentication
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees an "Add Credit or Debit Card" option in payment methods
		And the native credit card user chooses the add card option
		And the native credit card user sees the add new card form
		And the native credit card user provides credit card details
			"""
			<card_number>
			<expiry>
			<card_verification_value>
			"""
		And the native credit card user provides card billing details
			"""
			<postal_code>
			<first_name>
			<last_name>
			<street_address>
			<city>
			<state>
			<country>
			"""
		And the native credit card user saves the card
		And the native credit card user sees the added card selected
		And the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a non-MLB mobile delivery listing with 1 ticket
		When the native credit card user presses the "Buy now with 1 tap" button
		Then the native credit card user sees the order confirmation screen within 1000 ms

		Examples:
			| card_number      | expiry | card_verification_value | postal_code | first_name | last_name | street_address | city     | state | country       | email            | phone_number |
			| 4111111111111111 | 12/29  | 123                     | 92010       | John       | David     | Americana Way  | Glendale | CA    | United States | user@example.com | 555-123-4567 |
			| 5555444444444444 | 01/30  | 123                     | 92010       | John       | David     | Americana Way  | Glendale | CA    | United States | user@example.com | 555-123-4567 |
			| 6011111111111117 | 12/29  | 123                     | 92010       | John       | David     | Americana Way  | Glendale | CA    | United States | user@example.com | 555-123-4567 |
			| 378282246310005  | 01/30  | 1234                    | 92010       | John       | David     | Americana Way  | Glendale | CA    | United States | user@example.com | 555-123-4567 |

	@automation
	Scenario: Checkout with expired credit card
		Given the native credit card user completes authentication
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees an expired stored credit card selected by default
		And the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing
		When the native credit card user presses the "Buy now with 1 tap" button
		Then the native credit card user sees the following error message within 1000 ms:
			"""
			This card has expired
			"""
		And the native credit card user remains on the checkout screen

	@automation
	@smoke
	Scenario Outline: User sees validation messages for invalid card input
		Given the native credit card user completes authentication
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees an "Add Credit or Debit Card" option in payment methods
		And the native credit card user chooses the add card option
		And the native credit card user sees the add new card form
		When the native credit card user provides invalid card number "<invalid_card_number>"
		Then the native credit card user sees the "Invalid Card Number" validation message within 750 ms
		And the native credit card user provides invalid expiry "<invalid_expiry>"
		And the native credit card user sees the "Invalid Date" validation message within 750 ms

		Examples:
			| invalid_card_number | invalid_expiry |
			| 4111111111111112    | 00/20          |
			| 1234567890123456    | 13/25          |
			| 0000000000000000    | 99/99          |

	@automation
	Scenario: User sees card verification value error when trying to save invalid card details
		Given the native credit card user completes authentication
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees an "Add Credit or Debit Card" option in payment methods
		And the native credit card user chooses the add card option
		And the native credit card user sees the add new card form
		And the native credit card user provides valid card number "4111111111111111"
		And the native credit card user provides valid expiry "12/29"
		And the native credit card user provides invalid card verification value "21"
		When the native credit card user presses the "Save Card" button
		Then the native credit card user sees the following error message within 1000 ms:
			"""
			Card Error
			The system is unable to add your credit card. Please update your card details or try another card
			"""
		And the native credit card user remains on the add new card form

	@manual
	Scenario: Checkout fails due to a network failure
		Given the native credit card user completes authentication
		And the native credit card user opens the Payment Methods screen
		And the native credit card user chooses a stored credit card
		And the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing
		And the native credit card user sees the stored credit card selected on checkout
		And the native manual tester disables the network connection
		When the native credit card user presses the "Buy now with 1 tap" button
		Then the native credit card user sees the error message within 1000 ms:
			"""
			Something went wrong. Please check your internet connection and try again later.
			"""
		And the native credit card user returns to the event listing screen

	@manual
	Scenario: User retries checkout with a valid card after a network failure
		Given the native manual tester experienced a network failure in a previous checkout payment
		And the native credit card user completes authentication
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees a valid credit card selected by default
		And the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing
		And the native credit card user sees the valid credit card selected on checkout
		When the native credit card user presses the "Buy now with 1 tap" button
		Then the native credit card user sees the order confirmation screen within 1000 ms

	@automation
	Scenario: Checkout requires card verification value on new device
		Given the native credit card user is checking out on a new device
		And the native credit card user completes authentication with an existing account
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees a valid credit card selected by default
		And the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing with a single ticket
		And the native credit card user sees the valid credit card selected on checkout
		When the native credit card user presses the "Buy now with 1 tap" button
		And the native credit card user sees the card verification value modal within 750 ms
		And the native credit card user provides valid card verification value
			"""
			123
			"""
		And the native credit card user submits the card verification value
		Then the native credit card user sees the order confirmation screen within 1000 ms

	@manual
	Scenario: Checkout skips card verification value on existing device
		Given the native credit card user is checking out on an existing device
		And the native credit card user completes authentication with an existing account
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees a stored credit card selected by default
		And the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing with a single ticket
		And the native credit card user sees the stored credit card selected on checkout
		When the native credit card user presses the "Buy now with 1 tap" button
		And the native credit card user doesn't see the card verification value modal
		Then the native credit card user sees the order confirmation screen within 1000 ms

	@automation
	Scenario: Checkout fails when the user provides an incorrect card verification value
		Given the native credit card user is checking out on a new device
		And the native credit card user completes authentication with an existing account
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees a valid credit card selected by default
		And the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing
		And the native credit card user sees the valid credit card selected on checkout
		When the native credit card user presses the "Buy now with 1 tap" button
		And the native credit card user sees the card verification value modal within 750 ms
		And the native credit card user provides invalid card verification value "200"
		And the native credit card user submits the card verification value
		Then the native credit card user sees the following error message within 1000 ms:
			"""
			Card verification value is invalid. Please try again.
			"""
		And the native credit card user remains on the checkout screen

	@automation
	Scenario: System deletes the card after 10 consecutive unsuccessful card verification value attempts
		Given the native credit card user is checking out on a new device
		And the native credit card user completes authentication with an existing account
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees a valid credit card selected by default
		And the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing
		And the native credit card user sees the valid credit card selected on checkout
		When the native credit card user presses the "Buy now with 1 tap" button
		And the native credit card user sees the card verification value modal within 750 ms
		And the native credit card user provides invalid card verification value 10 consecutive times
		Then the native credit card user sees the following error message within 1000 ms:
			"""
			You have exceeded 10 attempts to verify this device. Please select another payment method or add a new one.
			"""
		And the native credit card user no longer sees the credit card in the payment options
		And the native credit card user sees the first available payment method selected
		And the native credit card user remains on the checkout screen

	@automation
	@smoke
	Scenario: User removes stored credit card via swipe gesture
		Given the native credit card user completes authentication
		And the native credit card user opens the Payment Methods screen
		And the native credit card user sees a stored credit card in payment options
		When the native credit card user swipes left on the stored credit card
		And the native credit card user confirms stored credit card removal
		Then the native credit card user no longer sees the stored credit card in payment options

	@automation
	@smoke
	Scenario Outline: Inline checkout with new credit card
		Given the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a non-MLB mobile delivery listing with a single ticket
		And the native credit card user presses the checkout payment section
		And the native credit card user chooses the add card option
		And the native credit card user provides credit card details
			"""
			<card_number>
			<expiry>
			<card_verification_value>
			"""
		And the native credit card user provides credit card billing details
			"""
			<postal_code>
			<first_name>
			<last_name>
			<street_address>
			<city>
			<state>
			<country>
			"""
		When the native credit card user presses the "Buy now with 1 tap" button
		And the native credit card user enters contact email "<email>"
		And the native credit card user enters contact phone number "<phone_number>"
		And the native credit card user sees the order confirmation screen within 1000 ms
		And the native credit card user goes to the profile screen
		And the native credit card user opens the view profile section
		Then the native credit card user verifies the checkout contact details in the profile
		And the native credit card user verifies the newly added card selected in payment methods

		Examples:
			| card_number      | expiry | card_verification_value | postal_code | first_name | last_name | street_address | city     | state | country       | email            | phone_number |
			| 4111111111111111 | 12/29  | 123                     | 92010       | John       | David     | Americana Way  | Glendale | CA    | United States | user@example.com | 555-123-4567 |
			| 5555444444444444 | 01/30  | 123                     | 92010       | John       | David     | Americana Way  | Glendale | CA    | United States | user@example.com | 555-123-4567 |
			| 6011111111111117 | 12/29  | 123                     | 92010       | John       | David     | Americana Way  | Glendale | CA    | United States | user@example.com | 555-123-4567 |
			| 378282246310005  | 01/30  | 1234                    | 92010       | John       | David     | Americana Way  | Glendale | CA    | United States | user@example.com | 555-123-4567 |

	@automation
	Scenario: Inline checkout with expired credit card
		Given the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing
		And the native credit card user presses the checkout payment section
		And the native credit card user chooses the add card option
		And the native credit card user provides card number "4111111111111111"
		And the native credit card user provides expiry date "01/20"
		When the native credit card user presses the "Continue" button
		Then the native credit card user sees the validation message "Invalid Date"
		And the native credit card user remains on the add new card form

	@automation
	@smoke
	Scenario: Inline checkout validation messages for invalid card input
		Given the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing
		And the native credit card user presses the checkout payment section
		And the native credit card user chooses the add card option
		When the native credit card user provides invalid card number "4111111111111112"
		Then the native credit card user sees the "Invalid Card Number" validation message within 750 ms
		And the native credit card user provides invalid expiry "00/20"
		And the native credit card user sees the "Invalid Date" validation message within 750 ms

	@automation
	Scenario: Inline checkout card verification value error when trying to save invalid card details
		Given the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing
		And the native credit card user presses the checkout payment section
		And the native credit card user chooses the add card option
		And the native credit card user provides valid card number "4111111111111111"
		And the native credit card user provides valid expiry "12/29"
		And the native credit card user provides invalid card verification value "21"
		When the native credit card user presses the "Save Card" button
		Then the native credit card user sees the following error message within 1000 ms:
			"""
			Card Error
			The system is unable to add your credit card. Please update your card details or try another card
			"""
		And the native credit card user remains on the add new card form

	@manual
	Scenario Outline: Inline checkout fails due to network failure
		Given the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing
		And the native credit card user presses the checkout payment section
		And the native credit card user chooses the add card option
		And the native credit card user provides credit card details
			"""
			<card_number>
			<expiry>
			<card_verification_value>
			"""
		And the native credit card user provides credit card billing details
			"""
			<postal_code>
			<first_name>
			<last_name>
			<street_address>
			<city>
			<state>
			<country>
			"""
		And the native manual tester disables the network connection
		When the native credit card user presses the "Buy now with 1 tap" button
		Then the native credit card user sees the error message within 1000 ms:
			"""
			Something went wrong. Please check your internet connection and try again later.
			"""
		And the native credit card user returns to the event listing screen

		Examples:
			| card_number      | expiry | card_verification_value | postal_code | first_name | last_name | street_address | city     | state | country       | email            | phone_number |
			| 4111111111111111 | 12/29  | 123                     | 92010       | John       | David     | Americana Way  | Glendale | CA    | United States | user@example.com | 555-123-4567 |

	@manual
	Scenario: Inline checkout flow with network interruption during Almost finished screen
		Given the native credit card user selected a ticket
		And the native credit card user goes to the checkout screen
		And the native credit card user presses the "Buy now with 1 tap" button
		And the native credit card user is on the "Almost finished" screen
		And the native credit card user enters valid email address "user@example.com"
		And the native credit card user enters valid phone number "555-123-4567"
		When the native manual tester disables the network connection
		And the native credit card user submits the information
		Then the native credit card user sees the network error message within 1000 ms
			"""
			Try reconnect
			"""
		And the native credit card user reaches the ticket screen

	@manual
	Scenario Outline: User retries inline checkout after network interruption during Almost finished screen
		Given the native manual tester experienced network interruption during Almost finished screen
		And the native credit card user goes to the Discover screen
		And the native credit card user opens checkout for a listing with a single ticket
		And the native credit card user presses the checkout payment section
		And the native credit card user chooses the add card option
		And the native credit card user provides credit card details
			"""
			<card_number>
			<expiry>
			<card_verification_value>
			"""
		And the native credit card user provides credit card billing details
			"""
			<postal_code>
			<first_name>
			<last_name>
			<street_address>
			<city>
			<state>
			<country>
			"""
		When the native credit card user presses the "Buy now with 1 tap" button
		And the native credit card user sees the "Almost finished" screen within 1000 ms
		And the native credit card user enters contact email "<email>"
		And the native credit card user enters contact phone number "<phone_number>"
		And the native credit card user submits the information
		And the native credit card user sees the order confirmation screen within 1000 ms
		And the native credit card user goes to the profile screen
		And the native credit card user sees the email and phone number saved in the profile

		Examples:
			| card_number      | expiry | card_verification_value | postal_code | first_name | last_name | street_address | city     | state | country       | email            | phone_number |
			| 4111111111111111 | 12/29  | 123                     | 92010       | John       | David     | Americana Way  | Glendale | CA    | United States | user@example.com | 555-123-4567 |

	@automation
	@smoke
	Scenario: Ticket dealing screen for multiple ticket purchase with credit card
		Given the native credit card user completes authentication
		And the native credit card user opens checkout for a listing with 2 tickets
		And the native credit card user chooses credit card as payment method
		When the native credit card user presses the "Buy now with 1 tap" button
		And the native credit card user sees the "Almost finished" screen within 1000 ms
		And the native credit card user enters default contact email
		And the native credit card user enters default contact phone number
		And the native credit card user submits the information
		And the native credit card user sees the ticket dealing screen
		And the native credit card user enters the ticket sharing email address
		And the native credit card user enters the ticket sharing phone number
		And the native credit card user presses the "Send" button
		And the native credit card user presses the "Close" button
		Then the native credit card user sees "Ticket sent" prompt
		And the native credit card user sees the order confirmation screen
