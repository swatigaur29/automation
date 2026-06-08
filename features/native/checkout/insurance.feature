@checkout
@e2e
@insurance
@native
Feature: Checkout with insurance option on mobile app

	@automation
	@smoke
	Scenario Outline: Insurance option section renders within 1 second on mobile app
		Given the native user is <auth_state>
		And the native user selected a ticket for a USA event
		And the native checkout page is visible
		Then the native Add Ticket Protection section appears within 1000 milliseconds with message:
			"""
			Get up to 100% reimbursed if you can't attend due to illness, injury, involuntary unemployment, and more.
			"""
		And the native Add Ticket Protection button appears

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@smoke
	Scenario Outline: Insurance option not selected by default on mobile app
		Given the native user is <auth_state>
		And the native user selected a ticket for a USA event
		And the native checkout page is visible
		Then the native insurance option isn't selected by default

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@smoke
	Scenario Outline: Insurance options display correct coverage details on mobile app
		Given the native user is <auth_state>
		And the native user selected a ticket for a USA event
		And the native checkout page is visible
		Then the native insurance amount per ticket appears
		And the native Learn More link appears

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@smoke
	Scenario: Authenticated User chooses to add ticket protection on mobile app
		Given the native insurance user completed authentication
		And the native user selected a ticket for a USA event
		And the native checkout page is visible
		When the user chooses to add ticket protection
		Then the native ticket protection modal is visible
		And the native user sees ticket protection fields prefilled:
			"""
			first_name
			last_name
			"""
		And the native user enters postal code "95112"
		And the user submits the details
		And the native user sees insurance amount added to the total

	@automation
	@smoke
	Scenario: Unauthenticated User chooses to add ticket protection on mobile app
		Given the native insurance user didn't complete authentication
		And the native user selected a ticket for a USA event
		And the native checkout page is visible
		When the user chooses to add ticket protection
		Then the native ticket protection modal is visible
		And the native ticket protection fields are empty:
			"""
			 First Name: David
			 Last Name: John
			 Postal Code: 95112
			"""
		And the user enters the user details:
			"""
			 First Name: David
			 Last Name: John
			 Postal Code: 95112
			"""
		And the user submits the details
		And the native user sees insurance amount added to the total

	@manual
	@smoke
	Scenario Outline: New User Complete checkout with insurance option on mobile app
		Given the native user selected a mobile delivery ticket for a USA event
		And the native checkout page is visible
		And the user chooses to add ticket protection
		And the native ticket protection modal is visible
		And the user enters the user details:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			Postal Code: <postal_code>
			"""
		And the native user submits ticket protection details
		And the native user sees insurance amount added to the total
		When the native user completes checkout with <payment_method> payment option
		And the user sees the "Almost Finished" page
		And the user provides details:
			"""
			email_address
			phone_number
			"""
		And the user presses on the submit button
		Then the user sees the "Order Confirmation" page
		And the user sees the "Your Purchase Protection" section with status as pending
		And the user sees the insurance section message:
			"""
			Your ticket protection order is processing. You'll receive an email once it's complete.
			"""

		Examples:
			| first_name | last_name | postal_code | payment_method   |
			| David      | John      | 95112       | Credit Card      |

	@automation
	@smoke
	Scenario Outline: Existing User Complete checkout with insurance option on mobile app
		Given the native insurance user completed authentication
		And the native user selected a mobile delivery ticket for a USA event
		And the native checkout page is visible
		And the user chooses to add ticket protection
		And the native ticket protection modal is visible
		And the native user sees ticket protection fields prefilled:
			"""
			first_name
			   last_name
			"""
		And the native user enters postal code "<postal_code>"
		And the user submits the details
		And the native user sees insurance amount added to the total
		When the native user completes checkout with <payment_method> payment option
		Then the user sees the "Order Confirmation" page
		And the user sees the "Your Purchase Protection" section with status as pending
		And the user sees the insurance section message:
			"""
			Your ticket protection order is processing. You'll receive an email once it's complete.
			"""

		Examples:
			| postal_code | payment_method   |
			| 95112       | Credit Card      |

	@manual
	@smoke
	Scenario Outline: New User Complete checkout without insurance option on mobile app
		Given the native user selected a mobile delivery ticket for a USA event
		And the native checkout page is visible
		And the user doesn't opt for insurance
		And the native user sees insurance amount isn't added to the total amount
		When the native user completes checkout with <payment_method> payment option
		And the user sees the "Almost Finished" page
		And the user provides details:
			"""
			email_address
			phone_number
			"""
		And the user presses on the submit button
		Then the user sees the "Order Confirmation" page
		And the user doesn't see the "Your Purchase Protection" section on the "Order Confirmation" page

		Examples:
			| payment_method   |
			| Credit Card      |

	@automation
	@smoke
	Scenario Outline: Existing User Complete checkout without insurance option on mobile app
		Given the native insurance user completed authentication
		And the native user selected a mobile delivery ticket for a USA event
		And the native checkout page is visible
		And the user doesn't opt for insurance
		And the native user sees insurance amount isn't added to the total amount
		When the native user completes checkout with <payment_method> payment option
		Then the user sees the "Order Confirmation" page
		And the user doesn't see the "Your Purchase Protection" section on the "Order Confirmation" page

		Examples:
			| payment_method   |
			| Credit Card      |

	@manual
	@smoke
	Scenario: Change of insurance status on mobile app
		Given the user completed authentication
		And the user completes checkout with insurance
		When the user is on the Order Confirmation page
		Then the user sees the insurance status change from "Pending" to "Protected"
		And the user sees the insurance protection section with the following message:
			"""
			Your purchase protected. Check your email for details about your booking from XCover.
			"""

	@manual
	Scenario Outline: Learn more about insurance on mobile app
		Given the native user is <auth_state>
		And the native user selected a mobile delivery ticket for a USA event
		And the native checkout page is visible
		And the user sees the "Learn More" link under "Add Ticket Protection" section
		When the user presses on the "Learn More" link
		Then the user sees the XCover website in a new tab within 1500 ms

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@smoke
	Scenario: Authenticated User deselects insurance option on mobile app
		Given the native insurance user completed authentication
		And the native user selected a mobile delivery ticket for a USA event
		And the native checkout page is visible
		And the user chooses to add ticket protection
		And the native ticket protection modal is visible
		And the native user sees ticket protection fields prefilled:
			"""
			first_name
			last_name
			"""
		And the native user enters postal code "95112"
		And the user submits the details
		And the native user sees insurance amount added to the total
		When the user deselects insurance option
		Then the user sees the insurance option as deselected
		And the user sees insurance amount removed from the total amount

	@automation
	@smoke
	Scenario: Unauthenticated User deselects insurance option on mobile app
		Given the native insurance user didn't complete authentication
		And the native user selected a mobile delivery ticket for a USA event
		And the native checkout page is visible
		And the user chooses to add ticket protection
		And the native ticket protection modal is visible
		And the user enters the user details:
			"""
			 First Name: David
			 Last Name: John
			 Postal Code: 95112
			"""
		And the native user submits ticket protection details
		And the native user sees insurance amount added to the total
		When the user deselects insurance option
		Then the user sees the insurance option as deselected
		And the user sees insurance amount removed from the total amount

	@automation
	@smoke
	Scenario Outline: Insurance section hidden when user chooses Google Pay or Affirm Direct payment option on mobile app
		Given the native user is <auth_state>
		And the native user selected a mobile delivery ticket for a USA event
		And the native checkout page is visible
		And the user sees an insurance section
		When the user chooses <payment_method> payment option
		Then the user no longer sees the insurance section

		Examples:
			| auth_state      | payment_method |
			| authenticated   | Affirm Direct  |
			| authenticated   | Google Pay     |
			| unauthenticated | Affirm Direct  |
			| unauthenticated | Google Pay     |

	@manual
	@smoke
	Scenario Outline: Insurance section hidden for Canadian metros on mobile app
		Given the native user is <auth_state>
		And the native user selected a ticket for a Canada event
		And the native checkout page is visible
		Then the user doesn't see the "Add Ticket Protection" section

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario Outline: Invalid input on "Make Tickets Reimbursable" modal on mobile app
		Given the native user is <auth_state>
		And the native user selected a ticket for a USA event
		And the native checkout page is visible
		And the user chooses to add ticket protection
		And the native ticket protection modal is visible
		When the native user enters ticket protection details:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			Postal Code: <postal_code>
			"""
		Then the native ticket protection submit button isn't enabled

		Examples:
			| auth_state      | first_name | last_name | postal_code |
			| authenticated   |            | John      | 95112       |
			| authenticated   | David      |           | 95112       |
			| authenticated   | David      | John      |             |
			| unauthenticated |            | John      | 95112       |
			| unauthenticated | David      |           | 95112       |
			| unauthenticated | David      | John      |             |

	@manual
	Scenario Outline: Display of ticket price on the "Buy now with 1 tap" button
		Given the native user is <auth_state>
		And the native user selected a ticket for a USA event
		And the native checkout page is visible
		And the native user selected "Credit Card" as payment option
		And the user chooses to add ticket protection
		And the native ticket protection modal is visible
		And the user enters the user details:
			"""
			 First Name: David
			 Last Name: John
			 Postal Code: 95112
			"""
		When the native user submits ticket protection details
		Then the native ticket protection modal closes
		And the native user sees insurance amount added to the total
		And the user sees the amount on the "Buy now with 1 tap" button matches the total amount

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |
