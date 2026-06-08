@auth
@login
@web
Feature: User Login

	Background:
		Given the user visits the website
		And the user receives a valid email address
		And the user receives access to a mobile device

	@automation
	@smoke
	@p0
	Scenario Outline: Existing user successfully logs in from different pages
		Given the user possesses a the app account
		And the user starts login from the <page> page
		When the user presses the Login button in the header
		And the user sees the "Log In" modal within 1000 ms
		And the user enters the email address
		And the user submits the email address
		Then the user receives a confirmation code on the mobile
		And the user enters the confirmation code
		And the user sees the submit button enabled automatically
		And the confirmation code submitted automatically
		And the user sees the "My Tickets" dropdown at the top right corner of the page within 2000 ms
		And the user remains on the <page> page

		Examples:
			| page                |
			| home_page           |
			| listing_page        |
			| listing_detail_page |
			| login_page          |
			| my_tickets_page     |

	@automation
	@magiclink
	@smoke
	@p0
	Scenario Outline: Existing user successfully logs in from magic link through different pages
		Given the user possesses a the app account
		And the user doesn't have a phone number added to the account
		And the user starts login from the <page> page
		When the user presses the Login button in the header
		And the user enters the email address
		And the user submits the email address
		Then the user receives a magic link on the email inbox
		And the user presses the magic link received on the email inbox
		And the user sees the "My Tickets" dropdown at the top right corner of the page within 2000 ms

		Examples:
			| page                |
			| home_page           |
			| listing_page        |
			| listing_detail_page |
			| login_page          |
			| my_tickets_page     |

	@automation
	@smoke
	@p1
	Scenario Outline: New user successfully logs in from different pages
		Given the user doesn't possess a the app account
		And the user starts login from the <page> page
		When the user presses the Login button in the header
		And the user enters the email address
		And the user submits the email address
		Then the user remains on the <page> page
		And the user sees the "My Tickets" dropdown at the top right corner of the page within <timeout> ms

		Examples:
			| page                | timeout |
			| home_page           | 10000   |
			| listing_page        | 30000   |
			| listing_detail_page | 30000   |
			| login_page          | 10000   |
			| my_tickets_page     | 10000   |

	@automation
	@p1
	Scenario Outline: User successfully registers using previously deleted account email from different pages
		Given the user previously deleted the the app account
		And the user starts login from the <page> page
		When the user presses the Login button in the header
		And the user enters the email address used for the deleted account
		And the user submits the email address
		Then the user remains on the <page> page
		And the user sees the "My Tickets" dropdown at the top right corner of the page within 2000 ms

		Examples:
			| page                |
			| home_page           |
			| listing_page        |
			| listing_detail_page |
			| login_page          |
			| my_tickets_page     |

	@automation
	@p1
	Scenario: User tries to login from several browser tabs
		Given the user starts login from the home_page page
		And the user opened the "Log In" modal in one tab
		When the user presses the Login button in another tab
		And the user completes login from the first tab
		Then the user refreshes second tab page
		And the "Log In" modal closes in the second tab
		And the user sees the "My Tickets" dropdown at the top right corner of the page on the second tab

	# Not automatable: requires waiting 10 minutes for magic link expiry or token-manipulation
	# capability not yet available in the test harness.
	@manual
	@magiclink
	Scenario Outline: Existing user fails to login from expired magic link through different pages
		Given the user possesses a the app account
		And the user requested a magic link from the <page> page
		And the magic link received got expired after 10 minutes
		And the user presses the expired magic link
		And the user goes to the <page> page
		And the user isn't logged in
		And the user doesn't see the "My Tickets" dropdown

		Examples:
			| page                |
			| home_page           |
			| listing_page        |
			| listing_detail_page |
			| login_page          |
			| my_tickets_page     |

	@automation
	@p0
	Scenario Outline: User enters invalid email format from different pages
		Given the user starts login from the <page> page
		When the user presses the Login button in the header
		And the user types "<invalid_email>" into the email address field
		And the user submits the email address
		Then the user sees the error message within 1000 ms
			"""
			<error_message>
			"""
		And the "Log In" modal remains open

		Examples:
			| page                | invalid_email  | error_message                                                         |
			| home_page           |                | Email address is required                                                |
			| home_page           | user           | Please include an '@' in the email address. 'user' is missing an '@'. |
			| home_page           | user@          | Please enter a part following '@'. 'user@' is incomplete              |
			| home_page           | user@myapp  | Did you mean user@example.com?                                        |
			| home_page           | user@myapp. | '.' is used at a wrong position in 'myapp.'.                          |
			| listing_page        |                | Email address is required                                                |
			| listing_page        | user           | Please include an '@' in the email address. 'user' is missing an '@'. |
			| listing_page        | user@          | Please enter a part following '@'. 'user@' is incomplete              |
			| listing_page        | user@myapp  | Did you mean user@example.com?                                        |
			| listing_page        | user@myapp. | '.' is used at a wrong position in 'myapp.'.                          |
			| listing_detail_page |                | Email address is required                                                |
			| listing_detail_page | user           | Please include an '@' in the email address. 'user' is missing an '@'. |
			| listing_detail_page | user@          | Please enter a part following '@'. 'user@' is incomplete              |
			| listing_detail_page | user@myapp  | Did you mean user@example.com?                                        |
			| listing_detail_page | user@myapp. | '.' is used at a wrong position in 'myapp.'.                          |
			| login_page          |                | Email address is required                                                |
			| login_page          | user           | Please include an '@' in the email address. 'user' is missing an '@'. |
			| login_page          | user@          | Please enter a part following '@'. 'user@' is incomplete              |
			| login_page          | user@myapp  | Did you mean user@example.com?                                        |
			| login_page          | user@myapp. | '.' is used at a wrong position in 'myapp.'.                          |
			| my_tickets_page     |                | Email address is required                                                |
			| my_tickets_page     | user           | Please include an '@' in the email address. 'user' is missing an '@'. |
			| my_tickets_page     | user@          | Please enter a part following '@'. 'user@' is incomplete              |
			| my_tickets_page     | user@myapp  | Did you mean user@example.com?                                        |
			| my_tickets_page     | user@myapp. | '.' is used at a wrong position in 'myapp.'.                          |

	@automation
	@p0
	Scenario Outline: Existing user enters invalid confirmation code from different pages
		Given the user possesses a the app account
		And the user starts login from the <page> page
		When the user presses the Login button in the header
		And the user enters the email address
		And the user submits the email address
		Then the user receives a confirmation code on the mobile
		And the user enters the invalid confirmation code
		And the user sees the submit button enabled automatically
		And the invalid confirmation code is rejected automatically
		And the user isn't logged in
		And the user remains on the "Log In" modal

		Examples:
			| page                |
			| home_page           |
			| listing_page        |
			| listing_detail_page |

	@automation
	@p1
	Scenario Outline: Existing user omits confirmation code from different pages
		Given the user possesses a the app account
		And the user starts login from the <page> page
		When the user presses the Login button in the header
		And the user enters the email address
		And the user submits the email address
		Then the user receives a confirmation code on the mobile
		And the user omits the confirmation code
		And the user presses the submit button
		And the user sees an error message: within 1000 ms
			"""
			SMS code is required
			"""

		Examples:
			| page                |
			| home_page           |
			| listing_page        |
			| listing_detail_page |

	@automation
	@p1
	Scenario Outline: User closes "Log In" modal before completing login
		Given the user starts login from the <page> page
		And the user opened the "Log In" modal
		When the user enters the email address
		And the user closes the "Log In" modal
		Then the "Log In" modal closes
		And the user sees the Log In header button
		And the user doesn't see the "My Tickets" dropdown

		Examples:
			| page                |
			| home_page           |
			| listing_page        |
			| listing_detail_page |

	# Not automatable without network interception support in the current test harness.
	# Consider Playwright context.setOffline() as a future automation path.
	@manual
	Scenario Outline: User loses internet connection during login
		Given the user starts login from the <page> page
		And the user opened the "Log In" modal
		When the user loses internet connection
		And the user submits the email address
		Then the user sees an error message "Something went wrong. Please try again!" within 1000 ms
		And the "Log In" modal remains open

		Examples:
			| page                |
			| home_page           |
			| listing_page        |
			| listing_detail_page |

	# Not automatable without network interception support in the current test harness.
	# Consider Playwright context.setOffline() as a future automation path.
	@manual
	Scenario Outline: User retries login after network failure
		Given the user starts login from the <page> page
		And the user saw a network failure in a previous login attempt
		And the network connection becomes available
		When the user attempts to submit email address
		Then the user doesn't see an error message "Something went wrong. Please try again!"
		And the user remains on the <page> page
		And the user sees the "My Tickets" dropdown at the top right corner of the page within 2000 ms

		Examples:
			| page                |
			| home_page           |
			| listing_page        |
			| listing_detail_page |
