@add-card
@checkout
@e2e
@native
Feature: Add Credit Card From Checkout Page

	@automation
	 Scenario Outline: Open the Add Credit Card modal on device checkout page
	 	Given the user is "<auth_state>"
	 	And the user selected tickets
	 	And the user opens the checkout route
	 	And the checkout page renders within 15000 ms
	 	And the "Payment Method" list shows "<saved_cards>" saved cards
	 	And the user presses on the "Payment" section
	 	When the user presses the "Add New Card" option
	 	Then the "Add New Card" modal is visible within 5000 ms

	Examples:
	 	| auth_state      | saved_cards     |
        | unauthenticated | no  			|
	 	| authenticated   | no              |
        | authenticated   | at least one    |

	 @automation
	Scenario: Show address suggestions using Google Maps on device checkout page
		Given the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the "Add New Card" modal is open
		When the user types "154 Allen" in the "Address" input field
		Then the address suggestions list is visible within 750 ms
		And each address suggestion shows the text "154 Allen"

	@automation
	Scenario: Fill address fields from a selected suggestion on device checkout page
		Given the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the "Add New Card" modal is open
		When the user types "154 Allen" in the "Address" input field
		And the address suggestions list is visible
		And the user chooses the first address from the suggestions list
		Then the billing address fields populate with:
			"""
			Street Address
			City
			Country
			State
			Postal Code
			"""
		And the populated fields are visible within 500 ms

	@manual
	Scenario Outline: Google Maps service is unavailable on device checkout page
		Given the user is "<auth_state>"
		And the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the "Add New Card" modal is open
		And Google Maps address suggestions are unavailable
		When the user types a partial billing address in the "Address" input field
		Then the address suggestions list is empty
		And the inline message "Address suggestions are temporarily unavailable" is visible

		Examples:
        | auth_state      |
        | authenticated   |
        | unauthenticated |

	@automation
	Scenario: Dynamic State dropdown updates for United States on device checkout page
		Given the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the "Add New Card" modal is open
		When the user chooses "United States" in the Country dropdown
		Then the State dropdown lists all U.S. states and territories

	@automation
	Scenario: Dynamic State dropdown updates for Canada on device checkout page
		Given the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the "Add New Card" modal is open
		When the user chooses "Canada" in the Country dropdown
		Then the State dropdown lists all Canadian provinces and territories

	@manual
	Scenario Outline: Use Gr4vy when the Statsig feature flag is active on device checkout page
		Given the user is "<auth_state>"
		And the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the "Add New Card" modal is open
		And the "Gr4vy" Statsig feature flag is active for the user
		Then the selected payment provider is "Gr4vy"

		Examples:
        | auth_state      |
        | authenticated   |
        | unauthenticated |

	@manual
	Scenario Outline: Fallback to Braintree when Gr4vy is unavailable on device checkout page
		Given the user is "<auth_state>"
		And the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the "Add New Card" modal is open
		And the "Gr4vy" Statsig feature flag is active for the user
		And the Gr4vy service is unavailable
		Then the selected payment provider is "Braintree"

		Examples:
        | auth_state      |
        | authenticated   |
        | unauthenticated |

	@manual
	Scenario Outline: User scans the card details on device checkout page
		Given the user is "<auth_state>"
		And the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the "Add New Card" modal is open
		When the user presses on "Camera" icon
		And the user scans the card
		Then the card details populate with:
			"""
			Card Number
			CVV
			"""

		Examples:
	    | auth_state      |
        | authenticated   |
        | unauthenticated |

	@automation
	@smoke
	Scenario Outline: Add valid cards of different types based on the active payment provider on device checkout page
		Given the user is "<auth_state>"
		And the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the "Add New Card" modal is open
		And the payment provider is "<payment_provider>"
		When the user enters the card details:
			"""
			    Card Number: <card_number>
			    Expiry: <expiry>
			    CVV: <cvv>
			    First Name: <billing_info_first_name>
			    Last Name: <billing_info_last_name>
			    Street Address: <billing_info_address>
			    City: <billing_info_city>
			    Country: <billing_info_country>
			    State: <billing_info_state>
			    Postal Code: <billing_info_zip_code>
			"""
		And the user submits the Add Card form
		Then the card brand icon "<expected_card_icon>" is visible
		And the new card appears in the "Payment Method" list within 2000 ms

		Examples:
        | auth_state       | payment_provider  | card_number      | expiry | cvv  | billing_info_first_name | billing_info_last_name | billing_info_address | billing_info_city | billing_info_country | billing_info_state | billing_info_zip_code | expected_card_icon |
        | unauthenticated   | Braintree        | 4111111111111111 | 12/26  | 123  | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Visa               |
        | authenticated   | Braintree        | 378282246310005  | 12/26  | 1234 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | American Express   |
        | authenticated   | Braintree        | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Discover           |
        | authenticated   | Braintree        | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Mastercard         |
        | authenticated   | Gr4vy            | 4111111111111111 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Visa               |
        | authenticated   | Gr4vy            | 378282246310005  | 12/26  | 1234 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | American Express   |
        | authenticated   | Gr4vy            | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Discover           |
        | authenticated   | Gr4vy            | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Mastercard         |
        | unauthenticated | Braintree        | 4111111111111111 | 12/26  | 123  | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Visa               |
        | unauthenticated | Braintree        | 378282246310005  | 12/26  | 1234 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | American Express   |
        | unauthenticated | Braintree        | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Discover           |
        | unauthenticated | Braintree        | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Mastercard         |
        | unauthenticated | Gr4vy            | 4111111111111111 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Visa               |
        | unauthenticated | Gr4vy            | 378282246310005  | 12/26  | 1234 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | American Express   |
        | unauthenticated | Gr4vy            | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Discover           |
        | unauthenticated | Gr4vy            | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Mastercard         |
        | authenticated   | Braintree        | 4111111111111111 | 12/26  | 123  | John                    | David                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Visa               |
        | authenticated   | Braintree        | 378282246310005  | 12/26  | 1234 | John                    | David                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | American Express   |
        | authenticated   | Braintree        | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Discover           |
        | authenticated   | Braintree        | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Mastercard         |
        | authenticated   | Gr4vy            | 4111111111111111 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Visa               |
        | authenticated   | Gr4vy            | 378282246310005  | 12/26  | 1234 | John                    | David                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | American Express   |
        | authenticated   | Gr4vy            | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Discover           |
        | authenticated   | Gr4vy            | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Mastercard         |
        | unauthenticated | Braintree        | 4111111111111111 | 12/26  | 123  | John                    | David                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Visa               |
        | unauthenticated | Braintree        | 378282246310005  | 12/26  | 1234 | John                    | David                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | American Express   |
        | unauthenticated | Braintree        | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Discover           |
        | unauthenticated | Braintree        | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Mastercard         |
        | unauthenticated | Gr4vy            | 4111111111111111 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Visa               |
        | unauthenticated | Gr4vy            | 378282246310005  | 12/26  | 1234 | John                    | David                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | American Express   |
        | unauthenticated | Gr4vy            | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Discover           |
        | unauthenticated | Gr4vy            | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Mastercard         |

	@automation
	Scenario Outline: Show error for invalid input on device checkout page
		Given the user selected tickets
		And the user opens the checkout route
		And the checkout page renders within 15000 ms
		And the "Add New Card" modal is open
		When the user enters the card details:
			"""
			    Card Number: <card_number>
			    Expiry: <expiry>
			    CVV: <cvv>
			    First Name: <billing_info_first_name>
			    Last Name: <billing_info_last_name>
			    Street Address: <billing_info_address>
			    City: <billing_info_city>
			    Country: <billing_info_country>
			    State: <billing_info_state>
			    Postal Code: <billing_info_zip_code>
			"""
		And the user submits the Add Card form
		Then the inline error message "<expected_error_message>" is visible within 2000 ms
		And the "Add Card" button appears <add_card_button_state>

		Examples:
			| card_number      | expiry | cvv | billing_info_first_name | billing_info_last_name | billing_info_address | billing_info_city | billing_info_country | billing_info_state | billing_info_zip_code | expected_error_message                                                                      | add_card_button_state |
		    | 4242424242421234 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Invalid Card Number                                                                         | disabled              |
			| 4111111111111111 | 12/20  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Invalid Date                                                                                | disabled              |
			| 4111111111111111 | 12/26  | 12  | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | We were unable to add your credit card. Please update your card details or try another card | enabled               |
			|                  | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Invalid Card Number                                                                         | disabled              |
			| 4111111111111111 |        | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            | Invalid Date                                                                                | disabled              |
			|                  | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Invalid Card Number                                                                         | disabled              |
			| 5555555555554444 |        | 123 | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | Invalid Date                                                                                | disabled              |
			| 378282246310005  | 12/26  |     | Alex                    | Peter                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               | We were unable to add your credit card. Please update your card details or try another card | enabled               |
			| 4111111111111111 | 12/26  | 123 |                         | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            |                                                                         | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    |                        | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            |                                                                          | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  |                       | Glendale          | United States        | California         | 91201-2802            |                                                                           | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        |                   | United States        | California         | 91201-2802            |                                                                                | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          |                      | California         | 91201-2802            |                                                                            | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        |                    | 91201-2802            |                                                                            | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         |                       |                                                                       | disabled              |
			| 4111111111111111 | 12/26  | 123 |                         | David                  | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            |                                                                         | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    |                        | 154 Allen Ave        | Glendale          | United States        | California         | 91201-2802            |                                                                          | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  |                       | Glendale          | United States        | California         | 91201-2802            |                                                                           | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        |                   | United States        | California         | 91201-2802            |                                                                                | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          |                      | California         | 91201-2802            |                                                                           | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        |                    | 91201-2802            |                                                                             | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave        | Glendale          | United States        | California         |                       |                                                                       | disabled              |
			| 4111111111111111 | 12/26  | 123 |                         | David                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               |                                                                         | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    |                        | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            | M9M 2W8               |                                                                          | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  |                       | Toronto           | Canada               | Ontario            | M9M 2W8               |                                                                           | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 2357 Finch Ave W     |                   | Canada               | Ontario            | M9M 2W8               |                                                                              | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 2357 Finch Ave W     | Toronto           |                      | Ontario            | M9M 2W8               |                                                                           | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 2357 Finch Ave W     | Toronto           | Canada               |                    | M9M 2W8               |                                                                            | disabled              |
			| 4111111111111111 | 12/26  | 123 | John                    | David                  | 2357 Finch Ave W     | Toronto           | Canada               | Ontario            |                       |                                                                      | disabled              |
