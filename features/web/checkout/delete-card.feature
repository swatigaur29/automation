@checkout
@e2e
@web
Feature: Delete a saved credit card from checkout

	Background:
		Given the user selected tickets
		And the user completes authentication with email "qa@example.com"
		And the user is on the checkout page
		And the user stored the following cards in the account:
			| Card type | Card number      | Expiry | CVV | First Name | Last Name | Street Address | City | Country | State | Postal Code |
			| Visa      | 4111111111111111 | 12/26 | 123 | John | David | 154 Allen Ave | Glendale | United States | CA | 91201 |

	@automation
	@smoke
	Scenario: User opens the "Edit Payment Method" modal from the checkout page
		Given the user stored the following cards in the account:
			| Card type        | Card number      | Expiry | CVV | First Name | Last Name | Street Address | City | Country | State | Postal Code |
			| Mastercard       | 5555555555554444 | 12/26 | 123 | John | David | 154 Allen Ave | Glendale | United States | CA | 91201 |
			| American Express | 378282246310005  | 12/26 | 1234 | John | David | 154 Allen Ave | Glendale | United States | CA | 91201 |
			| Discover         | 6011111111111117 | 12/26 | 123 | Alex | Peter | 154 Allen Ave | Glendale | United States | CA | 91201 |
		When the user presses the "Edit" link
		Then the "Edit Payment Method" modal becomes visible
		And the "Edit Payment Method" modal shows the following card details:
			| Card type        | Card Last 4 | Display text        |
			| Visa             | 1111        | Card ending in 1111 |
			| Mastercard       | 4444        | Card ending in 4444 |
			| American Express | 0005        | Card ending in 0005 |
			| Discover         | 1117        | Card ending in 1117 |

	@automation
	Scenario: "Edit Payment Method" modal appears within 1 second after user action
		When the user presses the "Edit" link
		Then the "Edit Payment Method" modal renders within 1000 ms

	@automation
	Scenario: Deleting the only saved card removes it from checkout
		Given the card appears as the default payment method
		And the "Edit Payment Method" modal is open
		When the user presses the delete button for the card ending in 1111
		Then the "Edit Payment Method" modal is no longer visible
		And the deleted card ending in 1111 no longer appears in the payment selection list within 5000 ms
		And the user sees no payment method selected by default on the checkout page
		And the user sees the "Pay with Credit Card" payment button

	@automation
	@smoke
	Scenario: The user deletes one card from a list of four
		Given the user stored the following cards in the account:
			| Card type        | Card number      | Expiry | CVV | First Name | Last Name | Street Address | City | Country | State | Postal Code |
			| Mastercard       | 5555555555554444 | 12/26 | 123 | John | David | 154 Allen Ave | Glendale | United States | CA | 91201 |
			| American Express | 378282246310005  | 12/26 | 1234 | John | David | 154 Allen Ave | Glendale | United States | CA | 91201 |
			| Discover         | 6011111111111117 | 12/26 | 123 | Alex | Peter | 154 Allen Ave | Glendale | United States | CA | 91201 |
		And the "Edit Payment Method" modal is open
		When the user presses the delete button for the card ending in 0005
		And the user presses the "Close" link in the "Edit Payment Method" modal
		Then the "Edit Payment Method" modal is no longer visible
		And the deleted card ending in 0005 no longer appears in the payment selection list within 5000 ms
