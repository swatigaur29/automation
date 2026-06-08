# cspell:ignore AVINASHPROMOQA OTODCREDS INVALIDPROMO

@web
@checkout
@e2e
@payment
@promo
Feature: Checkout with Promo Code

	Background:
		Given the user goes to the website

	@automation
	@smoke
	Scenario Outline: Apply a promo code as a new user
		Given the user chooses a listing priced greater than $<minimum_price>
		And the user is on the checkout page
		When the user applies the promo code "<promo_code>"
		Then the user sees that the promo code tag applied within 750 ms
		And the user sees the total price decreases by $<discount_amount>
		And the user adds a credit card
		And the user sees the credit card selected as the payment method
		And the user places the order
		And the user sees the order confirmation page within 2000 ms
		And the user sees the discounted total price with promo tag in ticket summary panel

		Examples:
			| minimum_price | promo_code      | discount_amount |
			| 49            | AVINASHPROMOQA1 | 20              |

	@automation
	@smoke
	Scenario Outline: Apply a promo code to a listing priced below the eligible amount
		Given the user chooses a listing priced less than $<minimum_price>
		And the user is on the checkout page
		When the user applies the promo code "<promo_code>"
		Then the user sees an error message
			"""
			This promo code doesn't work with this order.
			"""
		And the user sees the total price remains unchanged
		And the user adds a credit card
		And the user sees the credit card selected as the payment method
		And the user places the order
		And the user sees the order confirmation page within 2000 ms

		Examples:
			| minimum_price | promo_code      | discount_amount |
			| 50            | AVINASHPROMOQA4 | 20              |

	@automation
	@smoke
	Scenario: Prevent duplicate use of the same promo code on the web
		Given the user already used the promo code "AVINASHPROMOQA1"
		And the user chooses a listing eligible for promo codes
		And the user is on the checkout page
		When the user applies the promo code
			"""
			AVINASHPROMOQA1
			"""
		Then the user sees the validation message within 750 ms:
			"""
			You have already applied this code to your account.
			"""
		And the total price remains unchanged
		And the promo code input remains visible and enabled

	@automation
	Scenario Outline: Apply promo code with different payment methods
		Given the user chooses a listing with price $50 or more for promo codes
		And the user is on the checkout page
		When the user applies the promo code "<promo_code>"
		Then the user sees that the promo code applied tag within 750 ms
		And the user sees the total price decreases by $<discount_amount>
		And the user uses "<payment_method>" as the payment method within 750 ms
		And the user sees "<payment_method>" appears as selected
		And the user places the order
		And the user sees the order confirmation page within 2000 ms
		And the user sees the discounted total price with promo tag in ticket summary panel

		Examples:
			| payment_method | promo_code      | discount_amount |
			| PayPal         | AVINASHPROMOQA2 | 10              |
			| Affirm         | AVINASHPROMOQA2 | 10              |
			| Credit card    | AVINASHPROMOQA2 | 10              |

	@automation
	Scenario: Prevent applying a new promo code when one is already active
		Given a promo code is already active on the user account
		And the user chooses a listing eligible for promo codes
		And the user is on the checkout page
		Then the user doesn't see the "Add Promo Code" hyperlink

	@automation
	Scenario: Web promo code persists after logout
		Given the user chooses a listing eligible for promo codes
		And the user is on the checkout page
		And the user applies the promo code
			"""
			AVINASHPROMOQA2
			"""
		And the user logs out of the account
		When the user logs back in
		And the user chooses another eligible listing
		And the user goes to the checkout page
		Then the user sees the earlier promo code remains active on the account

	@automation
	@smoke
	Scenario: Reject expired promo code on the web
		Given the user chooses a listing eligible for promo codes
		And the user is on the checkout page
		When the user applies the expired promo code
			"""
			JUL25OTODCREDS
			"""
		Then the user sees the message within 750 ms:
			"""
			This code is invalid. Please try again.
			"""

	@automation
	Scenario: Reject invalid promo code on the web
		Given the user chooses a listing eligible for promo codes
		And the user is on the checkout page
		When the user applies the promo code
			"""
			INVALIDPROMO
			"""
		Then the user sees the message within 750 ms:
			"""
			This code is invalid. Please try again.
			"""

	@manual
	Scenario: Web promo applied but payment fails due to network error
		Given the user chooses a promo-eligible listing
		And the user is on the checkout page
		And the user applies the promo code
			"""
			AVINASHPROMOQA2
			"""
		And the user sees that the promo code applied confirmation within 750 ms
		And the user picks a stored credit card option
		And the user disables the network connection
		When the user places the order
		Then the user sees the error message within 750 ms:
			"""
			Unable to complete your payment. Try again after restoring your connection.
			"""
		And the user remains on the checkout page
		And the user sees the stored card option is visible
		And the user sees the promo code remains applied
