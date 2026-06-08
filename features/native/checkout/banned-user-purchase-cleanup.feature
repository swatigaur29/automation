@checkout
@e2e
@manual
@native
@payment
Feature: Native Banned User Purchase Cleanup

	Scenario: Test cleanup restores banned account setup after purchase rejection
		Given the banned user purchase rejection test is complete
		When customer user tooling removes the test account ban
		Then the account no longer appears as banned in customer user tooling
		And the reusable listing and payment fixtures remain available
