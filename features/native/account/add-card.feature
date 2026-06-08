@add-card
@profile
@e2e
@native
Feature: Add Credit Card From Account Page

	Background:
		Given the native account user authenticates
		And the native user opens the account route
		And the native account page renders within 1000 ms

	@automation
	Scenario Outline: Open the Add Credit Card modal from device account page
		Given the native account user is on the account page
		And the user presses on the "Payment Methods" section
		And the native account "Payment Method" list shows "<saved_cards>" saved cards
		When the user presses on the "Add Credit or Debit Card" option
		Then the "Add New Card" modal is visible within 1000 ms

		Examples:
			| saved_cards  |
			| no           |
			| at least one |

	@automation
	Scenario: Show address suggestions using Google Maps from device account page add card modal
		Given the native account Add New Card modal is open
		When the user types "154 Allen" in the "Address" input field
		Then the address suggestions list is visible within 750 ms
		And each address suggestion shows the text "154 Allen"

	@automation
	Scenario: Fill address fields from a selected suggestion in device account page add card modal
		Given the native account Add New Card modal is open
		When the user types "154 Allen" in the "Address" input field
		And the address suggestions list is visible
		And the user chooses the first address from the suggestions list
		Then the billing address fields populate with:
			"""
			Address
			Apt/Unit (optional)
			City
			Country
			State
			Zip Code
			"""
		And the populated fields are visible within 500 ms

	@manual
	Scenario: Google Maps service is unavailable in device account page add card modal
		Given the native account Add New Card modal is open
		And Google Maps address suggestions are unavailable
		When the user types a partial billing address in the "Address" input field
		Then the address suggestions list is empty
		And the inline message "Address suggestions are temporarily unavailable" is visible

	@automation
	Scenario: Dynamic State dropdown updates for United States in device account page add card modal
		Given the native account Add New Card modal is open
		When the user chooses "United States" in the Country dropdown
		Then the State dropdown lists all U.S. states and territories

	@automation
	Scenario: Dynamic State dropdown updates for Canada in device account page add card modal
		Given the native account Add New Card modal is open
		When the user chooses "Canada" in the Country dropdown
		Then the State dropdown lists all Canadian provinces and territories

	@manual
	Scenario: Use Gr4vy when the Statsig feature flag is active in device account page add card modal
		Given the native account Add New Card modal is open
		And the "Gr4vy" Statsig feature flag is active for the user
		Then the selected payment provider is "Gr4vy"

	@manual
	Scenario: Fallback to Braintree when Gr4vy is unavailable in device account page add card modal
		Given the native account Add New Card modal is open
		And the "Gr4vy" Statsig feature flag is active for the user
		And the Gr4vy service is unavailable
		Then the selected payment provider is "Braintree"

	@manual
	Scenario: User scans the card details in device account page add card modal
		Given the native account Add New Card modal is open
		When the user presses on the "Camera" icon
		And the user scans the card
		Then the card details populate with:
			"""
			Card Number
			MM/YY
			"""

	@automation
	@smoke
	Scenario Outline: Add valid cards of different types based on the active payment provider in device account page add card modal
		Given the native account Add New Card modal is open
		And the payment provider is "<payment_provider>"
		When the user enters the card details:
			"""
			Card Brand: <card_brand>
			First Name: <billing_info_first_name>
			Last Name: <billing_info_last_name>
			Address: <billing_info_address>
			Apt/Unit: <billing_info_apartment>
			City: <billing_info_city>
			Country: <billing_info_country>
			State: <billing_info_state>
			Zip Code: <billing_info_zip_code>
			"""
		And the user presses on the "Add Card" button
		Then the card brand icon "<expected_card_icon>" is visible
		And the new card appears in the "Payment Methods" list within 2000 ms

		Examples:
			| payment_provider | card_brand       | billing_info_first_name | billing_info_last_name | billing_info_address | billing_info_apartment | billing_info_city | billing_info_country | billing_info_state | billing_info_zip_code | expected_card_icon |
			| Braintree        | Visa             | John                    | David                  | 154 Allen Ave        | Springwood             | Glendale          | United States        | California         | 91201-2802            | Visa               |
			| Braintree        | American Express | John                    | David                  | 154 Allen Ave        | Springwood             | Glendale          | United States        | California         | 91201-2802            | American Express   |
			| Braintree        | Discover         | Alex                    | Peter                  | 154 Allen Ave        |                        | Glendale          | United States        | California         | 91201-2802            | Discover           |
			| Braintree        | Mastercard       | Alex                    | Peter                  | 154 Allen Ave        | Springwood             | Glendale          | United States        | California         | 91201-2802            | Mastercard         |
			| Gr4vy            | Visa             | Alex                    | Peter                  | 154 Allen Ave        | Springwood             | Glendale          | United States        | California         | 91201-2802            | Visa               |
			| Gr4vy            | American Express | John                    | David                  | 154 Allen Ave        |                        | Glendale          | United States        | California         | 91201-2802            | American Express   |
			| Gr4vy            | Discover         | Alex                    | Peter                  | 154 Allen Ave        | Springwood             | Glendale          | United States        | California         | 91201-2802            | Discover           |
			| Gr4vy            | Mastercard       | Alex                    | Peter                  | 154 Allen Ave        | Springwood             | Glendale          | United States        | California         | 91201-2802            | Mastercard         |
			| Braintree        | Visa             | John                    | David                  | 2357 Finch Ave W     |                        | Toronto           | Canada               | Ontario            | M9M 2W8               | Visa               |
			| Braintree        | American Express | John                    | David                  | 2357 Finch Ave W     | Springwood             | Toronto           | Canada               | Ontario            | M9M 2W8               | American Express   |
			| Braintree        | Discover         | Alex                    | Peter                  | 2357 Finch Ave W     | Springwood             | Toronto           | Canada               | Ontario            | M9M 2W8               | Discover           |
			| Braintree        | Mastercard       | Alex                    | Peter                  | 2357 Finch Ave W     |                        | Toronto           | Canada               | Ontario            | M9M 2W8               | Mastercard         |
			| Gr4vy            | Visa             | Alex                    | Peter                  | 2357 Finch Ave W     | Springwood             | Toronto           | Canada               | Ontario            | M9M 2W8               | Visa               |
			| Gr4vy            | American Express | John                    | David                  | 2357 Finch Ave W     | Springwood             | Toronto           | Canada               | Ontario            | M9M 2W8               | American Express   |
			| Gr4vy            | Discover         | Alex                    | Peter                  | 2357 Finch Ave W     |                        | Toronto           | Canada               | Ontario            | M9M 2W8               | Discover           |
			| Gr4vy            | Mastercard       | Alex                    | Peter                  | 2357 Finch Ave W     |                        | Toronto           | Canada               | Ontario            | M9M 2W8               | Mastercard         |

	@automation
	Scenario Outline: Show error for invalid input in device account page add card modal
		Given the native account Add New Card modal is open
		When the user enters the card details:
			"""
			Card Number: <card_number>
			Expiry: <expiry>
			Card Verification Value (CVV): <cvv>
			First Name: <billing_info_first_name>
			Last Name: <billing_info_last_name>
			Address: <billing_info_address>
			City: <billing_info_city>
			Country: <billing_info_country>
			State: <billing_info_state>
			Zip Code: <billing_info_zip_code>
			"""
		Then the inline error message "<expected_error_message>" is visible within 750 ms
		And the "Add Card" button appears disabled

		Examples:
			| card_number      | expiry | cvv | billing_info_first_name | billing_info_last_name | billing_info_address | billing_info_city | billing_info_country | billing_info_state | billing_info_zip_code | expected_error_message                                                                      |
			| 4242424242421234 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Invalid Card Number                                                                         |
			| 4111111111111111 | 12/20  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Invalid Date                                                                                |
			| 4111111111111111 | 12/26  | 12  | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | We were unable to add your credit card. Please update your card details or try another card |
			|                  | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Invalid Card Number                                                                         |
			| 4111111111111111 |        | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Invalid Date                                                                                |
			| 4111111111111111 | 12/26  |     | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            |                                                                                             |
			| 4111111111111111 | 12/26  | 123 |                         | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            |                                                                                             |
			| 4111111111111111 | 12/26  | 123 | John                    |                        | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            |                                                                                             |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  |                      | Glendale          | United States        | California         | 91201-2802            |                                                                                             |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        |                   | United States        | California         | 91201-2802            |                                                                                             |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          |                      | California         | 91201-2802            |                                                                                             |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        |                    | 91201-2802            |                                                                                             |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         |                       |                                                                                             |
			|                  | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Invalid Card Number                                                                         |
			| 5555555555554444 |        | 123 | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Invalid Date                                                                                |
			| 378282246310005  | 12/26  |     | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | We were unable to add your credit card. Please update your card details or try another card |
			| 6011111111111117 | 12/26  | 123 |                         | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               |                                                                                             |
			| 4111111111111111 | 12/26  | 123 | Alex                    |                        | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               |                                                                                             |
			| 5555555555554444 | 12/26  | 123 | Alex                    | Peter                  |                      | Toronto           | Canada               | Ontario            | M9M 2W8               |                                                                                             |
			| 378282246310005  | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W     |                   | Canada               | Ontario            | M9M 2W8               |                                                                                             |
			| 6011111111111117 | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           |                      | Ontario            | M9M 2W8               |                                                                                             |
			| 378282246310005  | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               |                    | M9M 2W8               |                                                                                             |
			| 6011111111111117 | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            |                       |                                                                                             |
