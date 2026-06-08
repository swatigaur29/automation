@checkout
@e2e
@native
Feature: Delete a saved credit card from mobile app

	@automation
	@smoke
	@android
	Scenario Outline: The user opens the "Payment Method" modal from checkout
		Given the native delete-card user is <auth_state>
		And the native user selected tickets
		And the user continues to the checkout page
		When the user opens the checkout "Payment" section
		Then the "Payment Method" modal is visible within 1000 milliseconds
		And the "Payment Method" modal shows the following payment options:
			| Payment method |
			| Google Pay     |

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@smoke
	Scenario Outline: User opens the "Payment Method" modal from the mobile app checkout page
		Given the native delete-card user is <auth_state>
		And the native user selected tickets
		And the native user is on the checkout page
		And the native user stored the following cards in the account:
			| Payment provider | Card type        |
			| Stripe           | Visa             |
			| Braintree        | Mastercard       |
			| Braintree        | American Express |
			| Braintree        | Discover         |
		When the native user presses the "Payment" section
		Then the "Payment Method" modal becomes visible within 1000 milliseconds
		And the "Payment Method" modal shows the following card details:
			| Card type        | Card Last 4 | Display text        |
			| Visa             | 4242        | Card ending in 4242 |
			| Mastercard       | 4444        | Card ending in 4444 |
			| American Express | 0005        | Card ending in 0005 |
			| Discover         | 0009        | Card ending in 0009 |
		And the native user sees the "Edit" button at the top left corner of the page

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@ios
	Scenario Outline: Deleting the only saved card removes it from mobile app checkout page on iOS platform
		Given the native delete-card user is <auth_state> on the iOS platform
		And the native user selected tickets
		And the native user is on the checkout page
		And Apple Pay <apple_pay_setting> on the device
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment" section
		And the "Payment Method" modal is open
		And the native user opens the edit payment controls
		When the native user presses the delete button for the card ending in 1111
		Then the native deleted card no longer appears in the payment method list
		And the native user sees the <default_payment_method> payment method selected by default on the "Payment Method" page
		And the native user presses the "Payment Method" modal close button
		And the native user sees the <default_payment_method> payment method selected by default on the checkout page
		And the native deleted card no longer appears in the payment method list on the checkout page

		Examples:
			| auth_state      | apple_pay_setting | default_payment_method |
			| authenticated   | enabled           | Apple Pay              |
			| unauthenticated | enabled           | Apple Pay              |

	@automation
	@android
	Scenario Outline: Deleting the only saved card removes it from mobile app checkout page on Android platform
		Given the native delete-card user is <auth_state> on the Android platform
		And the native user selected tickets
		And the native user is on the checkout page
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment" section
		And the "Payment Method" modal is open
		And the native user opens the edit payment controls
		When the native user presses the delete button for the card ending in 1111
		Then the native deleted card no longer appears in the payment method list
		And the native user sees the <default_payment_method> payment method selected by default on the "Payment Method" page
		And the native user presses the "Payment Method" modal close button
		And the native user sees the <default_payment_method> payment method selected by default on the checkout page
		And the native deleted card no longer appears in the payment method list on the checkout page

		Examples:
			| auth_state      | default_payment_method |
			| authenticated   | Google Pay             |
			| unauthenticated | Google Pay             |

	@automation
	@smoke
	Scenario Outline: The user deletes one card from a list of four on the checkout page
		Given the native delete-card user is <auth_state>
		And the native user selected tickets
		And the native user is on the checkout page
		And the native user stored the following cards in the account:
			| Payment provider | Card type        |
			| Stripe           | Visa             |
			| Braintree        | Mastercard       |
			| Braintree        | American Express |
			| Braintree        | Discover         |
		And the native user presses the "Payment" section
		And the "Payment Method" modal is open
		And the native user opens the edit payment controls
		When the native user presses the delete button for the card ending in 0005
		Then the native deleted card no longer appears in the payment method list
		And the native user presses the "Payment Method" modal close button
		And the native deleted card no longer appears in the payment method list on the checkout page

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@smoke
	Scenario: User opens the "Payment Methods" page from the mobile app account page
		Given the native delete-card user completed authentication
		And the native user is on the account page
		And the native user stored the following cards in the account:
			| Payment provider | Card type        |
			| Stripe           | Visa             |
			| Braintree        | Mastercard       |
			| Braintree        | American Express |
			| Braintree        | Discover         |
		When the native user presses the "Payment Methods" section
		Then the "Payment Methods" page becomes visible within 1000 milliseconds
		And the "Payment Methods" page shows the following card details:
			| Card type        | Card Last 4 | Display text        |
			| Visa             | 4242        | Card ending in 4242 |
			| Mastercard       | 4444        | Card ending in 4444 |
			| American Express | 0005        | Card ending in 0005 |
			| Discover         | 0009        | Card ending in 0009 |

	@automation
	@ios
	Scenario Outline: Deleting the only saved card removes it from mobile app account page on the iOS platform
		Given the native delete-card user completed authentication on the iOS platform
		And the native user is on the account page
		And Apple Pay <apple_pay_setting> on the device
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment Methods" section
		And the "Payment Methods" page becomes visible
		And the native user performs a swipe left operation for the card row ending in 1111
		When the native user presses the delete button for the card ending in 1111
		Then the native deleted card no longer appears in the payment method list
		And the native user sees the <default_payment_method> payment method selected by default on the "Payment Methods" page
		And the native user goes to the checkout page
		And the native user presses the "Payment" section
		And the "Payment Method" modal becomes visible within 1000 milliseconds
		And the native user sees the <default_payment_method> payment method selected by default on the "Payment Method" modal

		Examples:
			| apple_pay_setting | default_payment_method |
			| enabled           | Apple Pay              |

	@automation
	@android
	Scenario: Deleting the only saved card removes it from mobile app account page on the Android platform
		Given the native delete-card user completed authentication on the Android platform
		And the native user is on the account page
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment Methods" section
		And the "Payment Methods" page becomes visible
		And the native user performs a swipe left operation for the card row ending in 1111
		When the native user presses the delete button for the card ending in 1111
		Then the native deleted card no longer appears in the payment method list
		And the native user sees the "Google Pay" payment method selected by default on the "Payment Methods" page
		And the native user goes to the checkout page
		And the native user presses the "Payment" section
		And the "Payment Method" modal becomes visible within 1000 milliseconds
		And the native user sees the "Google Pay" payment method selected by default on the "Payment Method" modal

	@automation
	@smoke
	Scenario: The user deletes one card from a list of four on the account page
		Given the native delete-card user completed authentication
		And the native user is on the account page
		And the native user stored the following cards in the account:
			| Payment provider | Card type        |
			| Braintree        | Visa             |
			| Braintree        | Mastercard       |
			| Braintree        | American Express |
			| Braintree        | Discover         |
		And the native user presses the "Payment Methods" section
		And the "Payment Methods" page becomes visible
		And the native user performs a swipe left operation for the card row ending in 0005
		When the native user presses the delete button for the card ending in 0005
		Then the native deleted card no longer appears in the payment method list

	@automation
	@android
	Scenario: Deleting the saved card from mobile app account page during offline mode on Android
		Given the native delete-card user completed authentication on the Android platform
		And the native user is on the account page
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment Methods" section
		And the "Payment Methods" page becomes visible
		And the native checkout network connection becomes unavailable
		And the native user performs a swipe left operation for the card row ending in 1111
		When the native user presses the delete button for the card ending in 1111
		Then the native user sees the "Card Error" modal with the message:
			"""
			We were unable to remove your payment method. Check your connection and try again.
			"""
		And the native checkout network connection becomes available

	@automation
	@ios
	Scenario: Deleting the saved card from mobile app account page during offline mode on iOS
		Given the native delete-card user completed authentication on the iOS platform
		And the native user is on the account page
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment Methods" section
		And the "Payment Methods" page becomes visible
		And the native checkout network connection becomes unavailable
		And the native user performs a swipe left operation for the card row ending in 1111
		When the native user presses the delete button for the card ending in 1111
		Then the native user sees the "Card Error" modal with the message:
			"""
			We were unable to remove your payment method. Check your connection and try again.
			"""
		And the native checkout network connection becomes available

	@automation
	@android
	Scenario Outline: Deleting the saved card from mobile app checkout page during offline mode on Android
		Given the native delete-card user is <auth_state> on the Android platform
		And the native user selected tickets
		And the native user is on the checkout page
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment" section
		And the "Payment Method" modal is open
		And the native user opens the edit payment controls
		And the native checkout network connection becomes unavailable
		When the native user presses the delete button for the card ending in 1111
		Then the native user sees the "Something Went Wrong" modal with message:
			"""
			Please try again with a better network connection
			"""
		And the native checkout network connection becomes available

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@ios
	Scenario Outline: Deleting the saved card from mobile app checkout page during offline mode on iOS
		Given the native delete-card user is <auth_state> on the iOS platform
		And the native user selected tickets
		And the native user is on the checkout page
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment" section
		And the "Payment Method" modal is open
		And the native user opens the edit payment controls
		And the native checkout network connection becomes unavailable
		When the native user presses the delete button for the card ending in 1111
		Then the native user sees the "Something Went Wrong" modal with message:
			"""
			Please try again with a better network connection
			"""
		And the native checkout network connection becomes available

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@android
	Scenario: Retry Deleting the saved card from mobile app account page after network failure on Android
		Given the native delete-card user completed authentication on the Android platform
		And the native user is on the account page
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment Methods" section
		And the "Payment Methods" page becomes visible
		And the native checkout network connection becomes unavailable
		And the native user performs a swipe left operation for the card row ending in 1111
		And the native user presses the delete button for the card ending in 1111
		And the native user sees the "Card Error" modal with the message:
			"""
			We were unable to remove your payment method. Check your connection and try again.
			"""
		And the native checkout network connection becomes available
		When the native user presses the delete button for the card ending in 1111
		Then the native user no longer sees the "Card Error" modal with the message:
			"""
			We were unable to remove your payment method. Check your connection and try again.
			"""
		And the native deleted card no longer appears in the payment method list

	@automation
	@ios
	Scenario: Retry Deleting the saved card from mobile app account page after network failure on iOS
		Given the native delete-card user completed authentication on the iOS platform
		And the native user is on the account page
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment Methods" section
		And the "Payment Methods" page becomes visible
		And the native checkout network connection becomes unavailable
		And the native user performs a swipe left operation for the card row ending in 1111
		And the native user presses the delete button for the card ending in 1111
		And the native user sees the "Card Error" modal with the message:
			"""
			We were unable to remove your payment method. Check your connection and try again.
			"""
		And the native checkout network connection becomes available
		When the native user presses the delete button for the card ending in 1111
		Then the native user no longer sees the "Card Error" modal with the message:
			"""
			We were unable to remove your payment method. Check your connection and try again.
			"""
		And the native deleted card no longer appears in the payment method list

	@automation
	@android
	Scenario Outline: Retry Deleting the saved card from mobile app checkout page after network failure on Android
		Given the native delete-card user is <auth_state> on the Android platform
		And the native user selected tickets
		And the native user is on the checkout page
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment" section
		And the "Payment Method" modal is open
		And the native user opens the edit payment controls
		And the native checkout network connection becomes unavailable
		And the native user presses the delete button for the card ending in 1111
		And the native user sees the "Something Went Wrong" modal with message:
			"""
			Please try again with a better network connection
			"""
		And the native checkout network connection becomes available
		When the native user presses the delete button for the card ending in 1111
		Then the native user no longer sees the "Something Went Wrong" modal with message:
			"""
			Please try again with a better network connection
			"""
		And the native deleted card no longer appears in the payment method list

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	@ios
	Scenario Outline: Retry Deleting the saved card from mobile app checkout page after network failure on iOS
		Given the native delete-card user is <auth_state> on the iOS platform
		And the native user selected tickets
		And the native user is on the checkout page
		And the native user stored the following card in the account:
			| Card type | Card number      |
			| Visa      | 4111111111111111 |
		And the native saved card appears as the default payment method
		And the native user presses the "Payment" section
		And the "Payment Method" modal is open
		And the native user opens the edit payment controls
		And the native checkout network connection becomes unavailable
		And the native user presses the delete button for the card ending in 1111
		And the native user sees the "Something Went Wrong" modal with message:
			"""
			Please try again with a better network connection
			"""
		And the native checkout network connection becomes available
		When the native user presses the delete button for the card ending in 1111
		Then the native user no longer sees the "Something Went Wrong" modal with message:
			"""
			Please try again with a better network connection
			"""
		And the native deleted card no longer appears in the payment method list

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |
