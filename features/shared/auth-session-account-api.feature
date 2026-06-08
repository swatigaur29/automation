@account
@api
@auth
@automation
Feature: Auth session and account service contracts

	Background:
		Given a non-production service environment exists
		And deterministic account fixtures exist

	@smoke
	@p0
	Scenario: New customer creates an account and starts an authenticated session
		Given no the app account exists for the fixture email
		When the user requests account access
		And the user completes the delivered challenge
		Then the user receives an authenticated session
		And the user profile matches the registration details

	@smoke
	@p0
	Scenario: Existing customer starts and ends an authenticated session
		Given a the app account exists for the user
		When the user requests account access
		And the user completes the delivered challenge
		And the user ends the session
		Then the ended session no longer grants account access

	@p0
	Scenario Outline: Account access rejects invalid challenge input
		Given a the app account exists for the user
		And the user requested account access
		When the user submits <challenge_input>
		Then account access returns <failure_reason>
		And the user remains signed out

		Examples:
			| challenge_input       | failure_reason        |
			| an invalid code       | invalid challenge     |
			| an expired code       | expired challenge     |
			| a replayed magic link | expired challenge     |

	@p0
	Scenario: Protected profile access rejects missing authentication
		Given a the app account exists for the user
		When the user requests profile details without a session
		Then profile access returns unauthorized
		And the user profile remains unchanged

	@p1
	Scenario: Expired sessions stop profile mutation
		Given a the app account exists for the user
		And the user holds an expired session
		When the user updates profile details
		Then profile access returns expired session
		And the user profile remains unchanged

	@p1
	Scenario: Profile validation rejects incomplete account details
		Given a the app account exists for the user
		And the user holds an authenticated session
		When the user updates profile details with missing required fields
		Then profile validation returns missing required fields
		And the user profile remains unchanged

	@p1
	Scenario: Account deletion invalidates session and account access
		Given a disposable the app account exists for the user
		And the user holds an authenticated session
		When the user requests account deletion
		Then the user session no longer grants account access
		And registration accepts the deleted account email again

	@p1
	Scenario: Payment method account state requires authenticated ownership
		Given a the app account exists for the user
		And the user holds an authenticated session
		When the user requests payment method state for another customer
		Then payment method access returns forbidden
		And no payment method state changes for the user or the other customer

	@p2
	Scenario: Account service errors preserve session and profile state
		Given a the app account exists for the user
		And the user holds an authenticated session
		When account profile persistence fails
		Then profile access returns service unavailable
		And the user session remains active
		And the user profile remains unchanged
