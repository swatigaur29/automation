@checkout
@e2e
@payment
@stored-card
@native
Feature: Mobile Stored Card Selection

	Background:
		Given the native stored card user is on the mobile app
		And the native stored card user completes authentication

	@automation
	@smoke
	Scenario: Stored credit card options load within 1000 ms on profile screen
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		Then the native stored card user sees all stored credit card options appear within 1000 ms

	@automation
	@smoke
	Scenario: Stored credit card options load within 1000 ms on checkout page
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		Then the native stored card user sees all stored credit card options appear within 1000 ms

	@automation
	@smoke
	Scenario: Default payment method selection
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		Then the native stored card user sees the last used stored credit card appear as the default payment method

	@automation
	@smoke
	Scenario: Choose a different stored credit card
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		When the native stored card user chooses another stored credit card from the stored credit cards
		Then the native stored card user sees the newly selected stored credit card show a visual tick mark

	@automation
	@smoke
	Scenario: User payment selection retains
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		And the native stored card user chooses another stored credit card from the stored credit cards
		And the native stored card user sees the newly selected stored credit card show a visual tick mark
		When the native stored card user exits the payment method screen
		And the native stored card user opens the payment method again
		Then the native stored card user sees the selected payment method remain selected

	@automation
	Scenario: Expired stored credit card isn't selectable
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user owns an expired stored credit card
		And the native stored card user is on the profile screen
		When the native stored card user opens the payment method
		And the native stored card user attempts to choose the expired stored credit card
		Then the native stored card user sees the expired stored credit card appear grayed out
		And the native stored card user sees the expired stored credit card show a turned off appearance
		And the native stored card user sees the expired stored credit card show an "Expired" tag
		And the native stored card user sees the first available digital payment method appear selected

	@automation
	@smoke
	Scenario: User removes the last used stored credit card
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		And the native stored card user sees the last used stored credit card in the payment options
		When the native stored card user performs left swipe gesture on the most recently used stored credit card
		And the native stored card user confirms the removal of the stored credit card
		Then the native stored card user sees the removed stored credit card no longer appear in the stored credit cards list
		And the native stored card user sees the first available digital wallet payment method appear selected in the payment section

	@manual
	Scenario: Stored card selection with network interruption
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		And the native stored card user is selecting a stored credit card
		When the network connection turns off or becomes unavailable
		And the native stored card user tries to select another stored credit card
		Then the native stored card user sees the payment method screen exit
		And the native stored card user sees the stored credit card selection remain in its previous state

	@automation
	@smoke
	Scenario: Default payment method selection on checkout page
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		Then the native stored card user sees the last used stored credit card appear as the default payment method

	@automation
	@smoke
	Scenario: Choose a different stored credit card on checkout page
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		When the native stored card user chooses another stored credit card from the stored credit cards
		Then the native stored card user sees the newly selected stored credit card show a visual tick mark

	@automation
	@smoke
	Scenario: User payment selection retains on checkout page
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		And the native stored card user chooses another stored credit card from the stored credit cards
		And the native stored card user sees the newly selected stored credit card show a visual tick mark
		When the native stored card user exits the payment method screen
		And the native stored card user chooses the payment section again
		Then the native stored card user sees the selected payment method remain selected

	@automation
	Scenario: Expired stored credit card isn't selectable on checkout page
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user owns an expired stored credit card
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		When the native stored card user attempts to choose the expired stored credit card
		Then the native stored card user sees the expired stored credit card appear grayed out
		And the native stored card user sees the expired stored credit card show a turned off appearance
		And the native stored card user sees the expired stored credit card show an "Expired" tag
		And the native stored card user sees the first available digital payment method appear selected in the payment section

	@automation
	Scenario: No stored credit cards are available on checkout page
		Given the native stored card user owns no stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		Then the native stored card user sees no stored credit cards visible on the payment method selection screen

	@automation
	@smoke
	Scenario: User removes stored credit card via edit button on checkout page
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		And the native stored card user sees the last used stored credit card in the payment options
		When the native stored card user chooses the edit button on the top left of the payment methods
		And the native stored card user chooses the stored credit card to remove
		And the native stored card user confirms the removal of the stored credit card
		Then the native stored card user sees the first available digital payment method for the current platform appear selected and become the default method in the payment section on checkout
		And the native stored card user sees the removed stored credit card no longer appear in the stored credit cards list

	@automation
	Scenario: Edit button capability on checkout page
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		When the native stored card user chooses the edit button on the top left of the payment methods
		Then the native stored card user sees the payment methods enter edit mode
		And the native stored card user sees delete options become visible for each stored credit card

	@automation
	Scenario: Cancel edit mode on checkout page
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		And the native stored card user chooses the edit button on the top left of the payment methods
		When the native stored card user cancels the edit mode
		Then the native stored card user sees the payment methods exit edit mode
		And the native stored card user sees that delete options are no longer visible

	@manual
	Scenario: Stored card selection with network interruption on checkout page
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		And the native stored card user is selecting a stored credit card
		When the network connection turns off or becomes unavailable
		Then the native stored card user sees the payment method modal exit
		And the native stored card user sees the stored credit card selection remain in its previous state

	@manual
	Scenario: Payment method persistence across app navigation
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		And the native stored card user chooses a different stored credit card
		When the native stored card user navigates away from the app
		And the native stored card user returns to the app
		And the native stored card user goes through the checkout flow again
		Then the native stored card user sees the last selected payment method still selected

	@automation
	@smoke
	Scenario Outline: Make any payment method default on profile screen and assert it on checkout screen
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		When the native stored card user chooses <payment_method> from the available payment methods
		And the native stored card user sees the newly selected payment method show a visual tick mark
		And the native stored card user exits the payment method screen
		And the native stored card user returns to the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		Then the native stored card user sees the same <payment_method> appear as the default payment method

		Examples:
			| payment_method |
			| Apple Pay      |
			| Google Pay     |
			| Affirm         |
			| PayPal         |
			| Credit Card    |
			| Venmo          |

	@automation
	@smoke
	Scenario Outline: Make any payment method default on checkout and assert it on profile screen
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		When the native stored card user chooses <payment_method> from the available payment methods
		And the native stored card user sees the newly selected payment method show a visual tick mark
		And the native stored card user exits the payment method screen
		And the native stored card user returns to the profile screen
		And the native stored card user opens the payment method
		Then the native stored card user sees the same <payment_method> appear as the default payment method

		Examples:
			| payment_method |
			| Apple Pay      |
			| Google Pay     |
			| Affirm         |
			| PayPal         |
			| Credit Card    |
			| Venmo          |

	@automation
	@smoke
	Scenario: Default card persists after logging out and logging back in
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		When the native stored card user chooses another stored credit card from the stored credit cards
		And the native stored card user sees the newly selected stored credit card show a visual tick mark
		And the native stored card user logs out of the app
		And the native stored card user logs back into the app
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		Then the native stored card user sees the same stored credit card appear as the default payment method

	@manual
	Scenario: Default card persists after upgrading to the latest version
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		When the native stored card user chooses another stored credit card from the stored credit cards
		And the native stored card user sees the newly selected stored credit card show a visual tick mark
		And the native stored card user upgrades to the latest version from an older version
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		Then the native stored card user sees the same stored credit card appear as the default payment method

	@automation
	@affirm
	Scenario: Affirm doesn't appear in checkout when listing total is less than $50
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user is on the profile screen
		And the native stored card user opens the payment method
		And the native stored card user chooses "Affirm" from the available payment methods
		And the native stored card user sees the newly selected payment method show a visual tick mark
		And the native stored card user returns to the Discover screen
		When the native stored card user picks a listing from the Discover screen with a total value less than $50
		And the native stored card user goes to the checkout page
		And the native stored card user chooses the payment section
		Then the native stored card user sees "Affirm" not visible in the payment method options

	@automation
	@affirm
	Scenario: Affirm doesn't appear in payment methods when credits cover the total
		Given the native stored card user owns one or more stored credit cards
		And the native stored card user's account balance is $100 in credits
		And the native stored card user is on the Discover screen
		And the native stored card user picks a listing from the Discover screen with a total value of $50
		And the native stored card user goes to the checkout page
		When the native stored card user toggles on Credits
		And the native stored card user chooses the payment section
		Then the native stored card user sees "Affirm" not visible in the payment method options
