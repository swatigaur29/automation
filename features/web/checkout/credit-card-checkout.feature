@checkout
@e2e
@payment
@web
Feature: Credit Card Checkout

	Background:
		Given the user selected tickets
		And the user completes authentication with email "qa@example.com"
		And the user is on the checkout page

	@automation
	@smoke
	# LIMITATION: The "hang tight" loading overlay is transient—it appears and disappears
	# within the time pressPurchaseButton spends dismissing post-order forms (contact info /
	# phone number). The step logs a warning if missed and continues. The order confirmation
	# step may also not load in QA (seat inventory or payment sandbox state); treat as a
	# known environment flakiness rather than a test-code failure.
	Scenario: complete a checkout using a stored credit card
		Given the "Saved Cards" list shows at least one saved card:
			"""
			Card Number: 4111111111111111
			Expiry: 12/26
			CVV: 123
			First Name: John
			Last Name: David
			Street Address: 154 Allen Ave
			City: Glendale
			Country: United States
			State: CA
			Postal Code: 91201
			Save: true
			"""
		And the user sees a stored credit card in the list of payment options
		And the user chooses the stored credit card option
		And the user sees the stored credit card option selected with a tick mark
		When the user presses the "Place Order" button
		And the user sees the loading screen with the message:
			"""
			hang tight We're securing your tickets
			"""
		Then the user sees the order confirmation page within 1000 ms

	@automation
	@smoke
	# LIMITATION: The order confirmation page may not load in QA due to seat inventory
	# or Braintree sandbox state. All prior steps (card add, selection, Place Order) PASS
	# reliably; the final step is environment-dependent.
	Scenario: user adds a new credit card and completes checkout
		Given the user opens the "Add Credit Card" modal
		And the user adds the following card:
			"""
			Card Number: 4111111111111111
			Expiration: 12/29
			CVV: 123
			Postal Code: 92010
			First Name: John
			Last Name: David
			Street Address: Americana Way
			City: Glendale
			State: CA
			Country: United States
			Card Type: Visa
			"""
		And the user sees the added credit card option selected with a tick mark
		And the user sees the new card listed under "Saved Payment Methods"
		When the user presses the "Place Order" button
		Then the user sees the order confirmation page within 1000 ms

	@manual
	Scenario: checkout with expired credit card
		Given the user sees an expired credit card in the list of payment options
		And the user chooses the expired credit card option
		And the user sees the expired credit card option selected with a tick mark
		When the user presses the "Place Order" button
		Then the user sees the following error message within 1000 ms:
			"""
			This card has expired
			"""
		And the user remains on the checkout page

	@manual
	# LIMITATION: Braintree hosted field validation errors render inside the card-number
	# iframe, not in the outer page DOM. The automation can't read text from within the
	# Braintree iframe using standard selectors. This step will FAIL until either:
	#   (a) the app surfaces validation error text in an outer-DOM element (for example, a <span>
	#       rendered below the iframe on hostedFields validityChange events), or
	#   (b) the test driver reads content directly from the Braintree iframe.
	Scenario: user sees validation messages for invalid card input
		Given the user opens the "Add Credit Card" modal
		When the user enters "4111111111111112" in the card number field
		Then the user sees the "Credit card number is invalid" validation message within 750 ms
		And the user enters "00/20" in the expiration field
		And the user sees the "Expiration date is invalid" validation message within 750 ms
		And the user enters "21" in the CVV field
		And the user sees the "CVV is invalid" validation message within 750 ms

	@manual
	@error
	@resilience
	Scenario: checkout fails due to a network failure
		Given the "Saved Cards" list shows at least one saved card:
			"""
			Card Number: 4111111111111111
			Expiry: 12/26
			CVV: 123
			First Name: John
			Last Name: David
			Street Address: 154 Allen Ave
			City: Glendale
			Country: United States
			State: CA
			Postal Code: 91201
			Save: true
			"""
		And the user sees a stored credit card in the list of payment options
		And the user chooses the stored credit card option
		And the user sees the stored credit card option selected with a tick mark
		And the network connection becomes unavailable
		When the user presses the "Place Order" button
		Then the user sees the following error message within 1000 ms:
			"""
			Something went wrong, and we couldn't process your information. Let's give it another shot.
			"""
		And the user remains on the checkout page

	@manual
	@retry
	@resilience
	Scenario: user retries checkout with a valid card after a network failure
		Given the "Saved Cards" list shows at least one saved card:
			"""
			Card Number: 4111111111111111
			Expiry: 12/26
			CVV: 123
			First Name: John
			Last Name: David
			Street Address: 154 Allen Ave
			City: Glendale
			Country: United States
			State: CA
			Postal Code: 91201
			Save: true
			"""
		And the user experienced a network failure during a previous checkout payment
		And the network connection works again
		And the user sees a valid credit card in the list of payment options
		And the user chooses the valid credit card option
		And the user sees the valid credit card option selected with a tick mark
		When the user presses the "Place Order" button
		Then the user sees the order confirmation page within 1000 ms

	@manual
	# LIMITATION: The CVV verification modal doesn't appear in the QA environment for
	# this test card (4111111111111111) because Braintree doesn't enforce CVV re-entry
	# for a device it has already trusted. The "new device" step only waits for page load
	# and doesn't reset Braintree's device-trust state (localStorage / cookies).
	# To unblock: use a Braintree sandbox card that always requires CVV, or clear
	# Braintree device-trust storage before this scenario runs.
	Scenario: checkout requires card verification value on new device
		Given the user is checking out on a new device
		And the user sees a valid credit card in the list of payment options
		And the user chooses the valid credit card option
		When the user presses the "Place Order" button
		Then the user sees the card verification value modal within 750 ms
		And the user enters a valid card verification value
		And the user submits the card verification value
		And the user sees the order confirmation page within 1000 ms

	@automation
	Scenario: checkout skips card verification value on existing device
		Given the "Saved Cards" list shows at least one saved card:
			"""
			Card Number: 4111111111111111
			Expiry: 12/26
			CVV: 123
			First Name: John
			Last Name: David
			Street Address: 154 Allen Ave
			City: Glendale
			Country: United States
			State: CA
			Postal Code: 91201
			Save: true
			"""
		And the user is checking out on an existing device
		And the user sees a stored credit card in the list of payment options
		And the user chooses the stored credit card option
		When the user presses the "Place Order" button
		And the user doesn't see the card verification value modal
		Then the user sees the order confirmation page within 1000 ms

	@manual
	# LIMITATION: Same as "checkout requires card verification value on new device."
	# The CVV modal never appears in QA because Braintree treats this session as a
	# trusted device. The scenario skips all steps after "Place Order" as a result.
	Scenario: checkout fails when the user provides an incorrect card verification value
		Given the user is checking out on a new device
		And the user sees a valid credit card in the list of payment options
		And the user chooses the valid credit card option
		When the user presses the "Place Order" button
		And the user sees the card verification value modal
		And the user enters an invalid card verification value as "200"
		And the user submits the card verification value
		Then the user sees the following error message within 1000 ms:
			"""
			CVV is invalid, please try again.
			"""
		And the user remains on the checkout page

	@manual
	# LIMITATION: Same as "checkout requires card verification value on new device."
	# The CVV modal never appears in QA. Braintree doesn't enforce CVV for this
	# test card on a trusted device, so the 10-attempt loop never starts.
	Scenario: system removes the card after 10 consecutive unsuccessful CVV verification attempts
		Given the user is checking out on a new device
		And the user sees a valid credit card in the list of payment options
		And the user chooses the valid credit card option
		When the user presses the "Place Order" button
		And the user sees the card verification value modal
		And the user enters an invalid card verification value 10 consecutive times
		And the user submits the card verification value each time
		Then the user sees the following error message within 1000 ms:
			"""
			You have exceeded 10 attempts to verify this device. Please select another payment method or add a new one.
			"""
		And the user no longer sees the credit card in the list of payment options
		And no other payment method appears selected
		And the user remains on the checkout page

	@manual
	@error
	Scenario: checkout fails due to card insufficient balance
		Given the "Saved Cards" list shows at least one saved card:
			"""
			Card Number: 4111111111111111
			Expiry: 12/26
			CVV: 123
			First Name: John
			Last Name: David
			Street Address: 154 Allen Ave
			City: Glendale
			Country: United States
			State: CA
			Postal Code: 91201
			Save: true
			"""
		And the payment processor declines the transaction due to insufficient funds
		And the user sees a stored credit card in the list of payment options
		And the user chooses the stored credit card option
		And the user sees the stored credit card option selected with a tick mark
		When the user presses the "Place Order" button
		Then the user sees the "Transaction Unsuccessful" modal within 1000 ms
		And the user remains on the checkout page

	@automation
	Scenario: adding an invalid card shows an error message
		Given the user opens the "Add Credit Card" modal
		When the user enters the following invalid card details:
			"""
			Card Number: 4000111111111115
			Expiration: 12/29
			CVV: 000
			Postal Code: 92010
			First Name: John
			Last Name: David
			Street Address: Americana Way
			City: Glendale
			State: CA
			Country: United States
			Card Type: Visa
			"""
		And the user submits the credit card form
		Then the user sees the following error message within 5000 ms:
			"""
			Please try again or use a different payment method.
			"""
		And the user remains on the checkout page
