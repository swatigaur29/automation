@api
@automation
@payout
@sell
@ticket
@transfer
Feature: Ticket order management service contracts

	Background:
		Given a non-production service environment exists
		And deterministic ticket fixtures exist
		And the fixture customer holds an authenticated session

	@smoke
	@p0
	Scenario: Ticket list returns upcoming and past orders
		Given upcoming and past orders exist for the fixture customer
		When the fixture client requests the ticket list
		Then ticket list returns upcoming and past order groups
		And each ticket summary includes event, venue, date, delivery, and ticket count

	@smoke
	@p0
	Scenario: Ticket detail returns receipt and delivery state
		Given a completed order exists for the fixture customer
		When the fixture client requests ticket detail
		Then ticket detail returns receipt, seat, delivery, and help data
		And ticket detail references the matching order identifier

	@p0
	Scenario: Missing ticket detail returns not found
		Given no ticket exists for the fixture order identifier
		When the fixture client requests ticket detail
		Then ticket detail returns not found
		And no fixture customer order state changes

	@p0
	Scenario: Ticket detail rejects another customer session
		Given a completed order exists for another customer
		When the fixture client requests ticket detail
		Then ticket detail returns forbidden
		And no ticket data returns for the fixture customer

	@p1
	Scenario: Ticket share creates a recipient access record
		Given a shareable ticket exists for the fixture customer
		When the fixture client shares the ticket with a valid recipient
		Then ticket share returns a recipient access record
		And the shared ticket remains visible to the fixture customer

	@p1
	Scenario: Ticket share rejects invalid recipient input
		Given a shareable ticket exists for the fixture customer
		When the fixture client shares the ticket with an invalid recipient
		Then ticket share returns invalid recipient
		And no recipient access record exists

	@p1
	Scenario: Ticket transfer records buyer delivery details
		Given a sold listing requires transfer for the fixture customer
		When the fixture client submits valid transfer details
		Then ticket transfer returns complete
		And buyer delivery details match the submitted transfer details

	@p1
	Scenario: Ticket transfer cancellation preserves seller state
		Given a sold listing requires transfer for the fixture customer
		When the fixture client cancels transfer submission
		Then ticket transfer remains pending
		And seller ticket ownership remains unchanged

	@p1
	Scenario: Resale listing creates payout-ready seller state
		Given resale-eligible tickets exist for the fixture customer
		And a payout email exists for the fixture customer
		When the fixture client lists tickets for resale
		Then resale listing returns active seller inventory
		And payout state references the payout email

	@p1
	Scenario: Resale listing rejects missing payout method
		Given resale-eligible tickets exist for the fixture customer
		And no payout method exists for the fixture customer
		When the fixture client lists tickets for resale
		Then resale listing returns missing payout method
		And seller inventory remains inactive

	@p2
	Scenario: Order management dependency errors preserve ticket state
		Given a completed order exists for the fixture customer
		When ticket detail persistence fails
		Then ticket detail returns a recoverable service error
		And ticket ownership remains unchanged
