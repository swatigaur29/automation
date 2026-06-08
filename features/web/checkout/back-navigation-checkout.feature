@checkout
@e2e
@navigation
@web
Feature: Back Navigation Checkout

	Background:
		Given the user selected tickets
		And the user completes the authentication flow
		And the user is on the checkout page

	@automation
	@smoke
	Scenario: user navigates back from checkout page to listing's details page
		When the user goes back to previous page using back navigation
		Then the user arrives on the listing details page
		And the user sees the previously selected ticket details

	@automation
	@smoke
	Scenario: user navigates back from checkout page to event page to change the seat quantity
		Given the user goes back to previous page using browser navigation
		And the user arrives on the listing details page
		And the user goes back to previous page using browser navigation
		And the user arrives on the event page
		When the user presses the "seat quantity" button
		And the user chooses a different seat quantity
		And the user chooses any available listing
		And the user presses the "Continue" button on the listing details page
		And the user arrives on the checkout page
		Then the user sees the updated ticket quantity on the checkout page

	@automation
	@smoke
	Scenario Outline: user navigates back from checkout page to change the selected seat
		And the user goes back to previous page using browser navigation
		And the user arrives on the listing details page
		And the user goes back to previous page using browser navigation
		And the user arrives on the event page
		When the user <selection_method> to change the seat
		And the user presses the "Continue" button on the listing details page
		And the user arrives on the checkout page
		Then the user sees the updated seat selection on the checkout page
		And the user sees the new ticket details

		Examples:
			| selection_method            |
			| selects a different listing |
			| selects a different map pin |

	@automation
	@manual
	Scenario Outline: user navigates back from 'contact information' screen
		Given the user chooses <payment_method> as the payment option
		And the user presses the "Purchase" button
		And the user goes to
			"""
			verify your contact information
			"""
		When the user goes back using back navigation
		Then the user returns to the checkout page
		And the user sees the ticket summary on the checkout page

		Examples:
			| payment_method |
			| PayPal         |
			| Affirm         |
			| Apple Pay      |
			| Google Pay     |
			| Credit Card    |

	@automation
	Scenario: user navigates back from card verification modal on the web
		Given the user is checking out on a new device
		And the user sees the card verification value modal
		When the user presses the "Card Verification Value modal" cancel button
		Then the user remains on the checkout page
		And the user sees the payment method selection

	@automation
	Scenario: user navigates back from add new card form on the web
		Given the user is on the add new card form
		When the user presses the "Cancel" button
		Then the user remains on the checkout page
		And the user sees the list of stored payment methods

	@automation
	Scenario: user navigates back from order confirmation page
		Given the user completed the checkout process
		And the user is on the order confirmation page
		When the user goes back using back navigation
		Then the user arrives on the checkout page
		And the user retries the checkout payment with the same ticket
		And the alert message includes
			"""
			Seats No Longer Available
			"""

	@automation
	@manual
	Scenario: web user navigates back from network failure page
		Given the user is on the checkout page
		And the user disables the network connection
		When the user presses the "Place Order" button
		Then the user sees the network error
		And the user presses the "Go Back" button
		And the user returns to the listing details page
		And the user sees the previously selected ticket

	@automation
	Scenario Outline: web user navigates back from legal and information pages
		Given the user is on the "<page_name>" page
		When the user goes back using back navigation
		Then the user returns to the checkout page

		Examples:
			| page_name        |
			| Terms of Service |
			| Privacy Policy   |
			| Site Maps        |

	@automation
	@mobile
	Scenario: user navigates back from mobile back gesture on the web
		Given the user is on the checkout page on a mobile device
		When the user performs a back swipe gesture
		Then the user arrives on the listing details page
		And the user sees the ticket details

	@automation
	@mobile
	@manual
	Scenario: user navigates back from app background on the web
		Given the user is on the checkout page
		And the user puts the application in the background
		When the user returns to the application
		Then the user sees the checkout page
		And the previously selected tickets remain unchanged

	@automation
	Scenario: payment method selection persists when navigating back to checkout on the web
		Given the user is on the checkout page with Card A already selected
		And the user changes the payment method to Card B
		When the user navigates back to the listing details page
		And the user continues to checkout
		Then the user arrives on the checkout page
		And the user sees Card B selected as the payment method

	@automation
	@smoke
	Scenario Outline: user refreshes the checkout page
		Given the user sees all available payment methods listed
		And the user "<payment_method_state>"
		When the user refreshes the checkout page
		Then the user remains on the checkout page
		And the user sees the ticket summary on the checkout page
		And the user sees the "<expected_payment_state>" on the checkout page
		And the user sees all available payment methods listed again

		Examples:
			| payment_method_state           | expected_payment_state        |
			| didn't select a payment method | payment method selection page |
			| selected a payment method      | selected payment method       |

	@automation
	@smoke
	Scenario: existing user with previous card purchase - payment method reverts to auto selected card after refresh
		Given the user is an existing user with a previous card purchase
		And the user sees the previously used card automatically selected as the payment method
		When the user changes the payment method to a different payment method
		And the user sees the different payment method selected
		And the user refreshes the checkout page
		Then the user remains on the checkout page
		And the user sees the ticket summary on the checkout page
		And the user sees the previously used card not selected as the payment method
		And the user sees all available payment methods listed
