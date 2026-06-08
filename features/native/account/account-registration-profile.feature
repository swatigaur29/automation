@account
@auth
@e2e
@native
Feature: Account Registration via Profile tab
Background:
	Given the native user opens the the app app
	And the user isn't authenticated
@automation
@smoke
Scenario: Sign up from main Profile tab
	Given the user is on the Profile tab
	When the native user presses the "Log In" button
	And the user enters a new email address
	And the native user presses the "Continue" button
	Then the "Account" screen becomes visible within 2000 ms
@automation
Scenario: Sign up from "Give $5, Get $5" screen from Profile tab
	Given the user is on the Profile tab
	When the native user presses the "Give $5, Get $5" button
	And the "Invite Friends" screen becomes visible within 1500 ms
	And the "Log In" button becomes visible within 1500 ms
	And the native user presses the "Log In" button
	And the user enters a new email address
	And the native user presses the "Continue" button
	Then the "Invite Friends" screen becomes visible within 2000 ms
	And the share code becomes visible within 2000 ms
@automation
Scenario: Sign up via Redeem Code from Profile tab
	Given the user is on the Profile tab
	When the native user presses the "Redeem Code" button
	And the user enters a new email address
	And the native user presses the "Continue" button
	Then the "Redeem Code" screen becomes visible within 2000 ms
@automation
Scenario Outline: Sign up via Redeem Code deep link
	Given the user opens deep link "myapp:///profile/redeem/<promo_code>"
	And the "Special promo" screen becomes visible within 2000 ms
	And the "Special promo" screen title is "You've received a promo!"
	When the user enters a new email address
	And the native user presses the "Redeem my code" button
	And the "Redeem Code" screen becomes visible within 2000 ms
	And the "All set!" modal becomes visible within 2000 ms
	Then the <credit_amount> credit becomes visible on the "Profile" screen within 2000 ms
	Examples:
		| promo_code | credit_amount |
		| GAME4      | $4            |
		| GAME5      | $5            |
@automation
Scenario: Show error for invalid email on sign up from Profile tab
	Given the user is on the Profile tab
	When the native user presses the "Log In" button
	And the user enters an invalid email address
	And the native user presses the "Continue" button
	Then the invalid email error becomes visible within 1000 ms
