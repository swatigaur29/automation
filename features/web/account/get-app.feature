@account
@e2e
@web
Feature: Get the App

	Background:
		Given the user goes to the "home_page" page
		And the user logs in as a new user

	@automation
	Scenario Outline: "Get the App" modal renders within 1000 ms
		Given the user goes to the "<page>" page
		When the user presses the "Get the App" option in the "<place_of_get_option_display>"
		Then the "Get the App" modal appears within 1000 ms

		Examples:
			| page                                    | place_of_get_option_display |
			| home_page                               | account_menu                |
			| listing_page                            | account_menu                |
			| listing_detail_page                     | account_menu                |
			| about_company_page                      | account_menu                |
			| company_blog_page                       | account_menu                |
			| company_careers_page                    | account_menu                |
			| company_press_page                      | account_menu                |
			| company_promo_codes_page                | account_menu                |
			| company_support_page                    | account_menu                |
			| company_why_myapp_page               | account_menu                |
			| policies_myapp_guarantee_page        | account_menu                |
			| policies_price_guarantee_page           | account_menu                |
			| policies_share_codes_page               | account_menu                |
			| policies_registered_brokers_page        | account_menu                |
			| performer_category_page                 | account_menu                |
			| performer_schedule_page                 | account_menu                |
			| mobile_delivery_order_confirmation_page | account_menu                |
			| mobile_transfer_order_confirmation_page | account_menu                |
			| mobile_delivery_order_confirmation_page | order_confirm_page          |
			| mobile_transfer_order_confirmation_page | order_confirm_page          |

	@automation
	Scenario Outline: Successfully submit phone number to see sent confirmation
		Given the user goes to the "<page>" page
		And the user presses the "Get the App" option in the "<place_of_get_option_display>"
		And the user sees the "Get the App" modal
		When the user enters a valid phone number in the phone input field
		And the user presses the send link button
		Then the user sees the Sent modal with emoji and the message within 1000 ms:
			"""
			We've sent a link to your phone.
			"""

		Examples:
			| page                                    | place_of_get_option_display |
			| home_page                               | account_menu                |
			| listing_page                            | account_menu                |
			| listing_detail_page                     | account_menu                |
			| about_company_page                      | account_menu                |
			| company_blog_page                       | account_menu                |
			| company_careers_page                    | account_menu                |
			| company_press_page                      | account_menu                |
			| company_promo_codes_page                | account_menu                |
			| company_support_page                    | account_menu                |
			| company_why_myapp_page               | account_menu                |
			| policies_myapp_guarantee_page        | account_menu                |
			| policies_price_guarantee_page           | account_menu                |
			| policies_share_codes_page               | account_menu                |
			| policies_registered_brokers_page        | account_menu                |
			| performer_category_page                 | account_menu                |
			| performer_schedule_page                 | account_menu                |
			| mobile_delivery_order_confirmation_page | account_menu                |
			| mobile_transfer_order_confirmation_page | account_menu                |
			| mobile_delivery_order_confirmation_page | order_confirm_page          |
			| mobile_transfer_order_confirmation_page | order_confirm_page          |

	@automation
	@smoke
	@sms
	Scenario: Successfully receive get app download link by SMS
		Given the user goes to the "home_page" page
		And the user presses the "Get the App" option in the "account_menu"
		And the user sees the "Get the App" modal
		When the user enters a valid phone number in the phone input field
		And the user presses the send link button
		Then the user sees the Sent modal with emoji and the message within 1000 ms:
			"""
			We've sent a link to your phone.
			"""
		And the user receives the get-app download link by SMS within 30000 ms

	@automation
	Scenario Outline: Submit invalid phone number shows validation error
		Given the user goes to the "<page>" page
		And the user presses the "Get the App" option in the "<place_of_get_option_display>"
		And the user sees the "Get the App" modal
		When the user enters a "<input_value>" in the phone input field
		And the user presses the send link button
		Then the user sees the "Please enter a valid phone number" error message within 1000 ms
		And the "Get the App" modal remains visible

		Examples:
			| page                                    | place_of_get_option_display | input_value |
			| home_page                               | account_menu                |             |
			| home_page                               | account_menu                | 123         |
			| home_page                               | account_menu                | 123456789   |
			| listing_page                            | account_menu                |             |
			| listing_page                            | account_menu                | 123         |
			| listing_page                            | account_menu                | 123456789   |
			| listing_detail_page                     | account_menu                |             |
			| listing_detail_page                     | account_menu                | 123         |
			| listing_detail_page                     | account_menu                | 123456789   |
			| about_company_page                      | account_menu                |             |
			| about_company_page                      | account_menu                | 123         |
			| about_company_page                      | account_menu                | 123456789   |
			| company_blog_page                       | account_menu                |             |
			| company_blog_page                       | account_menu                | 123         |
			| company_blog_page                       | account_menu                | 123456789   |
			| company_careers_page                    | account_menu                |             |
			| company_careers_page                    | account_menu                | 123         |
			| company_careers_page                    | account_menu                | 123456789   |
			| company_press_page                      | account_menu                |             |
			| company_press_page                      | account_menu                | 123         |
			| company_press_page                      | account_menu                | 123456789   |
			| company_promo_codes_page                | account_menu                |             |
			| company_promo_codes_page                | account_menu                | 123         |
			| company_promo_codes_page                | account_menu                | 123456789   |
			| company_support_page                    | account_menu                |             |
			| company_support_page                    | account_menu                | 123         |
			| company_support_page                    | account_menu                | 123456789   |
			| company_why_myapp_page               | account_menu                |             |
			| company_why_myapp_page               | account_menu                | 123         |
			| company_why_myapp_page               | account_menu                | 123456789   |
			| policies_myapp_guarantee_page        | account_menu                |             |
			| policies_myapp_guarantee_page        | account_menu                | 123         |
			| policies_myapp_guarantee_page        | account_menu                | 123456789   |
			| policies_price_guarantee_page           | account_menu                |             |
			| policies_price_guarantee_page           | account_menu                | 123         |
			| policies_price_guarantee_page           | account_menu                | 123456789   |
			| policies_share_codes_page               | account_menu                |             |
			| policies_share_codes_page               | account_menu                | 123         |
			| policies_share_codes_page               | account_menu                | 123456789   |
			| policies_registered_brokers_page        | account_menu                |             |
			| policies_registered_brokers_page        | account_menu                | 123         |
			| policies_registered_brokers_page        | account_menu                | 123456789   |
			| performer_category_page                 | account_menu                |             |
			| performer_category_page                 | account_menu                | 123         |
			| performer_category_page                 | account_menu                | 123456789   |
			| performer_schedule_page                 | account_menu                |             |
			| performer_schedule_page                 | account_menu                | 123         |
			| performer_schedule_page                 | account_menu                | 123456789   |
			| mobile_delivery_order_confirmation_page | account_menu                |             |
			| mobile_delivery_order_confirmation_page | account_menu                | 123         |
			| mobile_delivery_order_confirmation_page | account_menu                | 123456789   |
			| mobile_transfer_order_confirmation_page | account_menu                |             |
			| mobile_transfer_order_confirmation_page | account_menu                | 123         |
			| mobile_transfer_order_confirmation_page | account_menu                | 123456789   |
			| mobile_delivery_order_confirmation_page | order_confirm_page          |             |
			| mobile_delivery_order_confirmation_page | order_confirm_page          | 123         |
			| mobile_delivery_order_confirmation_page | order_confirm_page          | 123456789   |
			| mobile_transfer_order_confirmation_page | order_confirm_page          |             |
			| mobile_transfer_order_confirmation_page | order_confirm_page          | 123         |
			| mobile_transfer_order_confirmation_page | order_confirm_page          | 123456789   |

	@manual
	Scenario Outline: Send "Get the App" link request fails due to a network error
		Given the user goes to the "<page>" page
		And the user presses the "Get the App" option in the "<place_of_get_option_display>"
		And the user sees the "Get the App" modal
		And the network connection becomes unavailable
		When the user enters a valid phone number in the phone input field
		And the user presses the send link button
		Then the user sees the inline error message within 1000 ms:
			"""
			Please try again later.
			"""

		Examples:
			| page                                    | place_of_get_option_display |
			| home_page                               | account_menu                |
			| listing_page                            | account_menu                |
			| listing_detail_page                     | account_menu                |
			| about_company_page                      | account_menu                |
			| company_blog_page                       | account_menu                |
			| company_careers_page                    | account_menu                |
			| company_press_page                      | account_menu                |
			| company_promo_codes_page                | account_menu                |
			| company_support_page                    | account_menu                |
			| company_why_myapp_page               | account_menu                |
			| policies_myapp_guarantee_page        | account_menu                |
			| policies_price_guarantee_page           | account_menu                |
			| policies_share_codes_page               | account_menu                |
			| policies_registered_brokers_page        | account_menu                |
			| performer_category_page                 | account_menu                |
			| performer_schedule_page                 | account_menu                |
			| mobile_delivery_order_confirmation_page | account_menu                |
			| mobile_transfer_order_confirmation_page | account_menu                |
			| mobile_delivery_order_confirmation_page | order_confirm_page          |
			| mobile_transfer_order_confirmation_page | order_confirm_page          |

	@manual
	Scenario Outline: Retry Send "Get the App" link request after a network error
		Given the user previously saw a network error message after attempting to get the "Get the App" link
		And the network connection becomes available
		And the user goes to the "<page>" page
		And the user presses the "Get the App" option in the "<place_of_get_option_display>"
		And the user sees the "Get the App" modal
		When the user enters a valid phone number in the phone input field
		And the user presses the send link button
		Then the user sees the Sent modal with the message:
			"""
			We've sent a link to your phone.
			"""
		And the user receives the get-app download link by SMS within 30000 ms

		Examples:
			| page                                    | place_of_get_option_display |
			| home_page                               | account_menu                |
			| listing_page                            | account_menu                |
			| listing_detail_page                     | account_menu                |
			| about_company_page                      | account_menu                |
			| company_blog_page                       | account_menu                |
			| company_careers_page                    | account_menu                |
			| company_press_page                      | account_menu                |
			| company_promo_codes_page                | account_menu                |
			| company_support_page                    | account_menu                |
			| company_why_myapp_page               | account_menu                |
			| policies_myapp_guarantee_page        | account_menu                |
			| policies_price_guarantee_page           | account_menu                |
			| policies_share_codes_page               | account_menu                |
			| policies_registered_brokers_page        | account_menu                |
			| performer_category_page                 | account_menu                |
			| performer_schedule_page                 | account_menu                |
			| mobile_delivery_order_confirmation_page | account_menu                |
			| mobile_transfer_order_confirmation_page | account_menu                |
			| mobile_delivery_order_confirmation_page | order_confirm_page          |
			| mobile_transfer_order_confirmation_page | order_confirm_page          |

	@automation
	Scenario Outline: User visits App Store page to download app
		Given the user goes to the "<page>" page
		And the user presses the "Get the App" option in the "<place_of_get_option_display>"
		And the user sees the "Get the App" modal
		When the user presses the "<link>" app store link
		Then the user sees the "<link>" page to download the app

		Examples:
			| page                                    | place_of_get_option_display | link        |
			| home_page                               | account_menu                | app_store   |
			| listing_page                            | account_menu                | app_store   |
			| listing_detail_page                     | account_menu                | app_store   |
			| about_company_page                      | account_menu                | app_store   |
			| company_blog_page                       | account_menu                | app_store   |
			| company_careers_page                    | account_menu                | app_store   |
			| company_press_page                      | account_menu                | app_store   |
			| company_promo_codes_page                | account_menu                | app_store   |
			| company_support_page                    | account_menu                | app_store   |
			| company_why_myapp_page               | account_menu                | app_store   |
			| performer_category_page                 | account_menu                | app_store   |
			| performer_schedule_page                 | account_menu                | app_store   |
			| mobile_delivery_order_confirmation_page | account_menu                | app_store   |
			| mobile_transfer_order_confirmation_page | account_menu                | app_store   |
			| mobile_delivery_order_confirmation_page | order_confirm_page          | app_store   |
			| mobile_transfer_order_confirmation_page | order_confirm_page          | app_store   |
			| home_page                               | account_menu                | google_play |
			| listing_page                            | account_menu                | google_play |
			| listing_detail_page                     | account_menu                | google_play |
			| about_company_page                      | account_menu                | google_play |
			| company_blog_page                       | account_menu                | google_play |
			| company_careers_page                    | account_menu                | google_play |
			| company_press_page                      | account_menu                | google_play |
			| company_promo_codes_page                | account_menu                | google_play |
			| company_support_page                    | account_menu                | google_play |
			| company_why_myapp_page               | account_menu                | google_play |
			| performer_category_page                 | account_menu                | google_play |
			| performer_schedule_page                 | account_menu                | google_play |
			| mobile_delivery_order_confirmation_page | account_menu                | google_play |
			| mobile_transfer_order_confirmation_page | account_menu                | google_play |
			| mobile_delivery_order_confirmation_page | order_confirm_page          | google_play |
			| mobile_transfer_order_confirmation_page | order_confirm_page          | google_play |

	@automation
	@mobile-web
	Scenario Outline: User visits the device App Store from mobile web
		Given the user opens the the app website in a "<device>" mobile browser
		And the user goes to the "<page>" page
		When the user presses the "Get the App" option in the "<place_of_get_option_display>"
		Then the user sees the "<expected_store>" page within 2000 ms

		@android-web
		Examples:
			| device  | page                                    | place_of_get_option_display | expected_store |
			| Android | home_page                               | account_menu                | Google Play    |
			| Android | listing_page                            | account_menu                | Google Play    |
			| Android | listing_detail_page                     | account_menu                | Google Play    |
			| Android | about_company_page                      | account_menu                | Google Play    |
			| Android | company_blog_page                       | account_menu                | Google Play    |
			| Android | company_careers_page                    | account_menu                | Google Play    |
			| Android | company_press_page                      | account_menu                | Google Play    |
			| Android | company_promo_codes_page                | account_menu                | Google Play    |
			| Android | company_support_page                    | account_menu                | Google Play    |
			| Android | company_why_myapp_page               | account_menu                | Google Play    |
			| Android | policies_myapp_guarantee_page        | account_menu                | Google Play    |
			| Android | policies_price_guarantee_page           | account_menu                | Google Play    |
			| Android | policies_share_codes_page               | account_menu                | Google Play    |
			| Android | policies_registered_brokers_page        | account_menu                | Google Play    |
			| Android | performer_category_page                 | account_menu                | Google Play    |
			| Android | performer_schedule_page                 | account_menu                | Google Play    |
			| Android | mobile_delivery_order_confirmation_page | account_menu                | Google Play    |
			| Android | mobile_transfer_order_confirmation_page | account_menu                | Google Play    |
			| Android | mobile_delivery_order_confirmation_page | order_confirm_page          | Google Play    |
			| Android | mobile_transfer_order_confirmation_page | order_confirm_page          | Google Play    |

		@ios-web
		Examples:
			| device | page                                    | place_of_get_option_display | expected_store |
			| iOS    | home_page                               | account_menu                | App Store      |
			| iOS    | listing_page                            | account_menu                | App Store      |
			| iOS    | listing_detail_page                     | account_menu                | App Store      |
			| iOS    | about_company_page                      | account_menu                | App Store      |
			| iOS    | company_blog_page                       | account_menu                | App Store      |
			| iOS    | company_careers_page                    | account_menu                | App Store      |
			| iOS    | company_press_page                      | account_menu                | App Store      |
			| iOS    | company_promo_codes_page                | account_menu                | App Store      |
			| iOS    | company_support_page                    | account_menu                | App Store      |
			| iOS    | company_why_myapp_page               | account_menu                | App Store      |
			| iOS    | policies_myapp_guarantee_page        | account_menu                | App Store      |
			| iOS    | policies_price_guarantee_page           | account_menu                | App Store      |
			| iOS    | policies_share_codes_page               | account_menu                | App Store      |
			| iOS    | policies_registered_brokers_page        | account_menu                | App Store      |
			| iOS    | performer_category_page                 | account_menu                | App Store      |
			| iOS    | performer_schedule_page                 | account_menu                | App Store      |
			| iOS    | mobile_delivery_order_confirmation_page | account_menu                | App Store      |
			| iOS    | mobile_transfer_order_confirmation_page | account_menu                | App Store      |
			| iOS    | mobile_delivery_order_confirmation_page | order_confirm_page          | App Store      |
			| iOS    | mobile_transfer_order_confirmation_page | order_confirm_page          | App Store      |

	@automation
	Scenario Outline: Close the "Get the App" modal
		Given the user goes to the "<page>" page
		And the user presses the "Get the App" option in the "<place_of_get_option_display>"
		And the user sees the "Get the App" modal
		When the user presses the get-app delivery method "<place_of_press_action>"
		Then the "Get the App" modal closes
		And the user sees the "<page>" page

		Examples:
			| page                                    | place_of_get_option_display | place_of_press_action                    |
			| home_page                               | account_menu                | the close button in the top right corner |
			| listing_page                            | account_menu                | the close button in the top right corner |
			| listing_detail_page                     | account_menu                | the close button in the top right corner |
			| about_company_page                      | account_menu                | the close button in the top right corner |
			| company_blog_page                       | account_menu                | the close button in the top right corner |
			| company_careers_page                    | account_menu                | the close button in the top right corner |
			| company_press_page                      | account_menu                | the close button in the top right corner |
			| company_promo_codes_page                | account_menu                | the close button in the top right corner |
			| company_support_page                    | account_menu                | the close button in the top right corner |
			| company_why_myapp_page               | account_menu                | the close button in the top right corner |
			| policies_myapp_guarantee_page        | account_menu                | the close button in the top right corner |
			| policies_price_guarantee_page           | account_menu                | the close button in the top right corner |
			| policies_share_codes_page               | account_menu                | the close button in the top right corner |
			| policies_registered_brokers_page        | account_menu                | the close button in the top right corner |
			| performer_category_page                 | account_menu                | the close button in the top right corner |
			| performer_schedule_page                 | account_menu                | the close button in the top right corner |
			| mobile_delivery_order_confirmation_page | account_menu                | the close button in the top right corner |
			| mobile_transfer_order_confirmation_page | account_menu                | the close button in the top right corner |
			| mobile_delivery_order_confirmation_page | order_confirm_page          | the close button in the top right corner |
			| mobile_transfer_order_confirmation_page | order_confirm_page          | the close button in the top right corner |
			| home_page                               | account_menu                | anywhere outside the modal               |
			| listing_page                            | account_menu                | anywhere outside the modal               |
			| listing_detail_page                     | account_menu                | anywhere outside the modal               |
			| about_company_page                      | account_menu                | anywhere outside the modal               |
			| company_blog_page                       | account_menu                | anywhere outside the modal               |
			| company_careers_page                    | account_menu                | anywhere outside the modal               |
			| company_press_page                      | account_menu                | anywhere outside the modal               |
			| company_promo_codes_page                | account_menu                | anywhere outside the modal               |
			| company_support_page                    | account_menu                | anywhere outside the modal               |
			| company_why_myapp_page               | account_menu                | anywhere outside the modal               |
			| policies_myapp_guarantee_page        | account_menu                | anywhere outside the modal               |
			| policies_price_guarantee_page           | account_menu                | anywhere outside the modal               |
			| policies_share_codes_page               | account_menu                | anywhere outside the modal               |
			| policies_registered_brokers_page        | account_menu                | anywhere outside the modal               |
			| performer_category_page                 | account_menu                | anywhere outside the modal               |
			| performer_schedule_page                 | account_menu                | anywhere outside the modal               |
			| mobile_delivery_order_confirmation_page | account_menu                | anywhere outside the modal               |
			| mobile_transfer_order_confirmation_page | account_menu                | anywhere outside the modal               |
			| mobile_delivery_order_confirmation_page | order_confirm_page          | anywhere outside the modal               |
			| mobile_transfer_order_confirmation_page | order_confirm_page          | anywhere outside the modal               |
