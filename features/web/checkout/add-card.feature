@add-card
@checkout
@e2e
@web
Feature: Add Credit Card

    Background:
        Given the user chooses tickets
        And the user completes authentication with email "qa@example.com"
        And the checkout page renders within 5000 ms

    @automation
    Scenario: Open the Add Credit Card modal with no saved cards
        Given the "Saved Cards" list shows no saved cards
        When the user presses the "Pay with Credit Card" option
        Then the "Add Credit Card" modal is visible within 5000 ms

    @automation
    Scenario: Open the Add Credit Card modal with saved cards
        Given the "Saved Cards" list shows at least one saved card:
            """
            Card Number: 4111111111111111
            Expiry: 12/26
            CVV: 123
            First Name: John
            Last Name: David
            Street Address: 154 Allen Ave
            City: Glendale
            Country: United States
            State: CA
            Postal Code: 91201
            Save: true
            """
        When the user presses the "Add New Card" button
        Then the "Add Credit Card" modal is visible within 5000 ms

    @automation
    Scenario: Show address suggestions using Google Maps
        Given the user opens the "Add Credit Card" modal
        When the user types a partial street address "154 Allen Ave" in the "Street Address" field
        Then the address suggestions list is visible with results matching the entered text "154 Allen Ave" within 10000 ms

    @automation
    Scenario: Fill address fields from a selected suggestion
        Given the user opens the "Add Credit Card" modal
        When the user types a partial street address "154 Allen Ave Glendale" in the "Street Address" field
        And the address suggestions list is visible for "154 Allen Ave Glendale"
        And the user chooses an address from the suggestions list
        Then the billing address fields populate with:
            """
            Street Address
            City
            Country
            State
            Postal Code
            """
        And the populated fields are visible within 5000 ms

    @manual
    Scenario: Google Maps service is unavailable
        Given Google Maps address suggestions are unavailable
        When the user types a partial street address "154 Allen Ave" in the "Street Address" field
        Then the address suggestions list is empty
        And the inline message "Address suggestions are temporarily unavailable" is visible

    @automation
    Scenario: Dynamic State dropdown updates for United States
        Given the user opens the "Add Credit Card" modal
        When the user chooses "United States" in the Country dropdown
        Then the State dropdown lists all U.S. states and territories

    @automation
    Scenario: Dynamic State dropdown updates for Canada
        Given the user opens the "Add Credit Card" modal
        When the user chooses "Canada" in the Country dropdown
        Then the State dropdown lists all Canadian provinces and territories

    @automation
    Scenario: Use Gr4vy when the Statsig feature flag is active
        When the "Gr4vy" Statsig feature flag is active for the user
        And the user opens the "Add Credit Card" modal
        Then the security message "Secured" is visible

    @automation
    Scenario: Fallback to secured card entry when Gr4vy is unavailable
        When the "Gr4vy" service is unavailable
        And the user opens the "Add Credit Card" modal
        Then the security message "Secured" is visible

    @automation
    @smoke
    Scenario Outline: Add valid cards of different types based on the active payment provider
        Given the payment provider is "<payment_provider>"
        And the user opens the "Add Credit Card" modal
        When the user enters the card details:
            """
            Card Number: <card_number>
            Expiry: <expiry>
            CVV: <cvv>
            First Name: <billing_info_first_name>
            Last Name: <billing_info_last_name>
            Street Address: <billing_info_street_address>
            City: <billing_info_city>
            Country: <billing_info_country>
            State: <billing_info_region>
            Postal Code: <billing_info_postal_code>
            """
        And the user presses the "Save Card" button
        Then the card brand icon "<expected_card_icon>" is visible
        And the new card appears in the "Saved Cards" list within 5000 ms

        Examples:
            | payment_provider | card_number      | expiry | cvv  | billing_info_first_name | billing_info_last_name | billing_info_street_address | billing_info_city | billing_info_country | billing_info_region | billing_info_postal_code | expected_card_icon |
            | Braintree        | 4111111111111111 | 12/26  | 123  | John                    | David                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Visa               |
            | Braintree        | 378282246310005  | 12/26  | 1234 | John                    | David                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | American Express   |
            | Braintree        | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Discover           |
            | Braintree        | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Mastercard         |
            | Gr4vy            | 4111111111111111 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Visa               |
            | Gr4vy            | 378282246310005  | 12/26  | 1234 | John                    | David                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | American Express   |
            | Gr4vy            | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Discover           |
            | Gr4vy            | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Mastercard         |
            | Braintree        | 4111111111111111 | 12/26  | 123  | John                    | David                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | Visa               |
            | Braintree        | 378282246310005  | 12/26  | 1234 | John                    | David                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | American Express   |
            | Braintree        | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | Discover           |
            | Braintree        | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | Mastercard         |
            | Gr4vy            | 4111111111111111 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | Visa               |
            | Gr4vy            | 378282246310005  | 12/26  | 1234 | John                    | David                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | American Express   |
            | Gr4vy            | 6011111111111117 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | Discover           |
            | Gr4vy            | 5555555555554444 | 12/26  | 123  | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | Mastercard         |

    @automation
    Scenario Outline: Show error for invalid input
        Given the user opens the "Add Credit Card" modal
        When the user submits the card form with:
            """
            Card Number: <card_number>
            Expiry: <expiry>
            CVV: <cvv>
            First Name: <billing_info_first_name>
            Last Name: <billing_info_last_name>
            Street Address: <billing_info_street_address>
            City: <billing_info_city>
            Country: <billing_info_country>
            State: <billing_info_region>
            Postal Code: <billing_info_postal_code>
            """
        Then the inline error message "<expected_error_message>" is visible within 5000 ms

        Examples:
            | card_number      | expiry | cvv | billing_info_first_name | billing_info_last_name | billing_info_street_address | billing_info_city | billing_info_country | billing_info_region | billing_info_postal_code | expected_error_message                            |
            | 4242424242421234 | 12/26  | 123 | John                    | David                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Please check if you typed the correct card number |
            | 4111111111111111 | 12/20  | 123 | John                    | David                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Please enter a valid card expiry date             |
            | 4111111111111111 | 12/26  | 12  | John                    | David                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Please enter a valid 3-4 digit security code      |
            |                  | 12/26  | 123 | John                    | David                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Credit card number required                       |
            | 4111111111111111 |        | 123 | John                    | David                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Please enter a valid card expiry date             |
            | 4111111111111111 | 12/26  |     | John                    | David                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Please enter a valid 3-4 digit security code      |
            | 4111111111111111 | 12/26  | 123 |                         | David                  | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | First name required                               |
            | 4111111111111111 | 12/26  | 123 | John                    |                        | 154 Allen Ave               | Glendale          | United States        | California          | 91201-2802               | Last name required                                |
            | 4111111111111111 | 12/26  | 123 | John                    | David                  |                             | Glendale          | United States        | California          | 91201-2802               | Address required                                  |
            | 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave               |                   | United States        | California          | 91201-2802               | City required                                     |
            | 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave               | Glendale          |                      | California          | 91201-2802               | Country required                                  |
            | 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave               | Glendale          | United States        |                     | 91201-2802               | Please select a region within the United States   |
            | 4111111111111111 | 12/26  | 123 | John                    | David                  | 154 Allen Ave               | Glendale          | United States        | California          |                          | Postal code required                              |
            |                  | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | Credit card number required                       |
            | 5555555555554444 |        | 123 | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | Please enter a valid card expiry date             |
            | 378282246310005  | 12/26  |     | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | Please enter a valid 3-4 digit security code      |
            | 6011111111111117 | 12/26  | 123 |                         | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | First name required                               |
            | 4111111111111111 | 12/26  | 123 | Alex                    |                        | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             | M9M 2W8                  | Last name required                                |
            | 5555555555554444 | 12/26  | 123 | Alex                    | Peter                  |                             | Toronto           | Canada               | Ontario             | M9M 2W8                  | Address required                                  |
            | 378282246310005  | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W            |                   | Canada               | Ontario             | M9M 2W8                  | City required                                     |
            | 6011111111111117 | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           |                      | Ontario             | M9M 2W8                  | Country required                                  |
            | 378282246310005  | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               |                     | M9M 2W8                  | Please select a Canadian province                 |
            | 6011111111111117 | 12/26  | 123 | Alex                    | Peter                  | 2357 Finch Ave W            | Toronto           | Canada               | Ontario             |                          | Postal code required                              |
