@account
@api
@automation
@notifications
@profile
Feature: Customer notification and contact service contracts

	Background:
		Given a non-production service environment exists
		And deterministic customer communication fixtures exist
		And the fixture customer holds an authenticated session

	@smoke
	@p0
	Scenario: Profile contact updates sync to customer communication state
		Given a the app account exists for the fixture customer
		When the fixture customer updates profile contact details
		Then customer communication state returns the updated contact details
		And notification eligibility matches the updated contact details

	@smoke
	@p0
	Scenario: Notification preference state returns channel eligibility
		Given notification preferences exist for the fixture customer
		When the fixture client requests notification preference state
		Then notification preferences return email, push, and text channel eligibility
		And each channel references the matching customer contact method

	@p0
	Scenario: Notification preference mutation persists opt out
		Given notification preferences exist for the fixture customer
		When the fixture customer opts out of marketing notifications
		Then notification preferences return marketing notifications disabled
		And marketing delivery eligibility returns disabled

	@p0
	Scenario: Notification preference mutation persists opt in
		Given notification preferences exist for the fixture customer
		And the fixture customer disabled marketing notifications
		When the fixture customer opts in to marketing notifications
		Then notification preferences return marketing notifications enabled
		And marketing delivery eligibility returns enabled

	@p1
	Scenario Outline: Notification preference validation rejects invalid contact state
		Given notification preferences exist for the fixture customer
		When the fixture customer updates notification preferences with <invalid_contact_state>
		Then notification preferences return <failure_reason>
		And notification preferences remain unchanged

		Examples:
			| invalid_contact_state | failure_reason          |
			| malformed email       | invalid contact input   |
			| malformed phone       | invalid contact input   |
			| missing channel       | missing required fields |

	@p1
	Scenario: Push notification registration updates device delivery state
		Given no push registration exists for the fixture customer device
		When the fixture client registers a valid push destination
		Then push delivery state returns registered
		And notification preferences reference the registered device

	@p1
	Scenario: Push notification removal disables device delivery
		Given a push registration exists for the fixture customer device
		When the fixture client removes the push destination
		Then push delivery state returns unregistered
		And notification preferences no longer reference the removed device

	@p1
	Scenario: Contact sync rejects another customer session
		Given communication state exists for another customer
		When the fixture client updates contact details for another customer
		Then customer communication state returns forbidden
		And no communication state changes for either customer

	@p1
	Scenario: Customer event eligibility mirrors notification state
		Given notification preferences exist for the fixture customer
		And the fixture customer disabled marketing notifications
		When the fixture client records a customer lifecycle event
		Then customer event eligibility returns marketing disabled
		And no marketing delivery job exists for the lifecycle event

	@p2
	Scenario: Communication dependency errors preserve customer preferences
		Given notification preferences exist for the fixture customer
		When communication preference persistence fails
		Then notification preferences return a recoverable service error
		And notification preferences remain unchanged
