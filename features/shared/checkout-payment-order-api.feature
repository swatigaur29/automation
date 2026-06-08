@api
@automation
@checkout
@payment
@promo
Feature: Checkout payment and order service contracts

	Background:
		Given a non-production service environment exists
		And deterministic checkout fixtures exist
		And active listings exist for the fixture event

	@smoke
	@p0
	Scenario: Card checkout creates an order confirmation
		Given the fixture customer holds an authenticated session
		And the fixture customer selected an available listing
		When the fixture client submits checkout with a valid card payment method
		Then checkout returns an order confirmation
		And the order total matches ticket price, fees, and delivery cost
		And the selected listing no longer remains purchasable for another customer

	@smoke
	@p0
	Scenario Outline: Wallet and financing payment methods create order confirmations
		Given the fixture customer holds an authenticated session
		And the fixture customer selected an eligible listing
		When the fixture client submits checkout with "<payment_method>"
		Then checkout returns an order confirmation
		And payment state returns authorized

		Examples:
			| payment_method |
			| Apple Pay      |
			| Google Pay     |
			| PayPal         |
			| Venmo          |
			| Affirm         |

	@p0
	Scenario: Stored payment method selection persists for the customer
		Given the fixture customer holds an authenticated session
		And a stored payment method exists for the fixture customer
		When the fixture client submits checkout with the stored payment method
		Then checkout returns an order confirmation
		And the stored payment method remains the default checkout method

	@p0
	Scenario: Promo code updates totals before order placement
		Given the fixture customer holds an authenticated session
		And the fixture customer selected a promo-eligible listing
		When the fixture client applies a valid promo code
		Then checkout totals return the discounted amount
		And the promo code attaches to the pending order

	@p1
	Scenario: Insurance selection updates checkout totals
		Given the fixture customer holds an authenticated session
		And the fixture customer selected an insurance-eligible listing
		When the fixture client adds insurance to checkout
		Then checkout totals return ticket price, fees, delivery cost, and insurance cost
		And the pending order includes insurance selection

	@p1
	Scenario: MLB delivery requirements collect contact state
		Given the fixture customer holds an authenticated session
		And the fixture customer selected an MLB mobile delivery listing
		When the fixture client submits required contact details
		Then checkout contact state returns complete
		And order placement accepts the delivery requirements

	@p1
	Scenario Outline: Checkout validation rejects incomplete payment input
		Given the fixture customer holds an authenticated session
		And the fixture customer selected an available listing
		When the fixture client submits checkout with <invalid_input>
		Then checkout validation returns <failure_reason>
		And no order exists for the fixture customer

		Examples:
			| invalid_input          | failure_reason          |
			| missing billing name   | missing required fields |
			| expired card           | invalid payment method  |
			| invalid promo code     | invalid promo code      |
			| ineligible insurance   | invalid protection plan |

	@p1
	Scenario: Payment failure preserves the pending order
		Given the fixture customer holds an authenticated session
		And the fixture customer selected an available listing
		When the fixture client submits checkout with a declined payment method
		Then checkout returns payment failure
		And the pending order remains recoverable
		And the selected listing remains reserved for retry

	@p1
	Scenario: Inventory race rejects order placement
		Given the fixture customer holds an authenticated session
		And the fixture customer selected an available listing
		And another customer purchases the selected listing
		When the fixture client submits checkout
		Then checkout returns unavailable inventory
		And no payment capture occurs for the fixture customer

	@p2
	Scenario: Checkout dependency errors preserve customer state
		Given the fixture customer holds an authenticated session
		And the fixture customer selected an available listing
		When payment processing fails before authorization
		Then checkout returns a recoverable service error
		And no order exists for the fixture customer
		And no payment capture occurs for the fixture customer
