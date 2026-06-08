@account
@e2e
@native
@ticket
Feature: Native App Ticket Receipt

	Background:
		Given the user completes authentication
		And the user is on the "Account" screen
		And the user is on the My Tickets page

	@automation
	@smoke
	Scenario: The user views seat and venue maps from Order Confirmation page
		Given the user completes checkout with more than one ticket
		And the Order Confirmation page appears within 1000 ms
		When the user chooses the seat location
		And the user chooses the venue location
		Then the user sees the exact seat location in the stadium/stage map
		And the user sees the venue location on the map
		And the user sees the venue pin selected on the map

	@automation
	@smoke
	Scenario: The user opens Lyft from Order Confirmation page
		Given the user completes checkout with more than one ticket
		And the Order Confirmation page appears within 1000 ms
		When the user chooses the Lyft icon button
		Then the Lyft app opens with the venue address

	@automation
	@smoke
	Scenario: The user views receipt content from Order Confirmation page
		Given the user completes checkout with more than one ticket
		And the Order Confirmation page appears within 1000 ms
		When the user chooses the "Receipt" button
		Then the user sees ticket details including:
			| element    |
			| Price      |
			| Fees       |
			| Quantity   |
			| Total      |
			| Date       |
			| Paid Date  |

	@automation
	@smoke
	Scenario: The user sees insurance in the receipt section when the user purchases insurance
		Given upcoming events exist for the user
		And the ticket purchase included insurance
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the "Receipt" button
		And the user sees the receipt section
		And the user sees the "Insurance" line item in the receipt
		And the insurance amount appears

	@automation
	@smoke
	Scenario: The user doesn't see insurance in the receipt section when the user doesn't purchase insurance
		Given upcoming events exist for the user
		And the ticket purchase didn't include insurance
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the "Receipt" button
		And the user sees the receipt section
		And the user doesn't see the "Insurance" line item in the receipt
		And the user sees the "Total" amount
		And the user sees the "Paid" section with purchase date and time

	@automation
	@smoke
	Scenario: The user sees the promo code in the receipt section when the user applies a promo code
		Given upcoming events exist for the user
		And the ticket purchase used a promo code
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the "Receipt" button
		And the user sees the receipt section
		And the user sees the "Promo" line item in the receipt
		And the promo code discount amount appears
		And the promo code name appears

	@automation
	@smoke
	Scenario: The user doesn't see the promo code in the receipt section when the user doesn't apply a promo code
		Given upcoming events exist for the user
		And the ticket purchase didn't use a promo code
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the "Receipt" button
		And the user sees the receipt section
		And the user doesn't see the "Promo" line item in the receipt

	@automation
	@smoke
	Scenario: The user sees tax in the receipt section
		Given upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the "Receipt" button
		And the user sees the receipt section
		And the user sees the "Tax" line item in the receipt
		And the tax amount appears

	@automation
	@smoke
	Scenario: The user sees insurance, promo, and tax in the receipt section when all are applicable
		Given upcoming events exist for the user
		And the ticket purchase included insurance
		And the ticket purchase used a promo code
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the "Receipt" button
		And the user sees the receipt section
		And the user sees the "Insurance" line item in the receipt
		And the user sees the "Promo" line item in the receipt
		And the user sees the "Tax" line item in the receipt
		And the insurance amount matches the checkout insurance value
		And the promo discount amount matches the applied promo value
		And the tax amount matches the checkout tax value

	@automation
	@smoke
	Scenario Outline: Receipt line items match purchase details for purchase variation
		Given upcoming events exist for the user
		And the ticket purchase <insurance_status> insurance
		And the ticket purchase <promo_status> a promo code
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the "Receipt" button
		And the user sees the receipt section
		And the user sees the receipt line items:
			| element |
			| Price   |
			| Fees    |
			| Tax     |
		And the "Insurance" line item is <insurance_presence>
		And the "Promo" line item is <promo_presence>
		And the "Total" amount appears
		And the "Paid" section with purchase date and time appears

		Examples:
			| insurance_status | promo_status | insurance_presence | promo_presence |
			| included         | used         | present            | present          |
			| included         | not used     | present            | absent           |
			| didn't include   | used         | absent             | present          |
			| didn't include   | not used     | absent             | absent           |
