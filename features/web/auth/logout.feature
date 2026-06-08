@logout
@reuse-state
@web
Feature: User Log Out

	Background:
		Given an existing user logs in

	@smoke
	@automation
	Scenario Outline: User logs out from different pages
		Given the logout user is on the <page_name> page
		And the "Account" menu is visible within 5000 ms
		When the user chooses the "Log out" option in the account_menu
		Then the user sees the "Home" page within 5000 ms
		And the "Log in" button is visible in the header within 5000 ms
		And the "Account" menu isn't visible within 5000 ms

		# Marketing pages (/about, /blog, /careers, /press, /why-myapp, guarantee and share-codes
		# policies) serve a static HTML header without a React account menu.
		# The manual scenario below covers these pages.
		# order_confirm_page logout requires a real order confirmation page. See manual scenario below.
		Examples:
			| page_name                               |
			| home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| company_promo_codes_page                |
			| company_support_page                    |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |
			| mobile_delivery_order_confirmation_page |
			| mobile_transfer_order_confirmation_page |

	@smoke
	@automation
	Scenario: Post-logout access to a restricted page redirects to login
		Given the user logs out from a the app account
		# vale off
		When the user opens the "/account/my-account" route
		# vale on
		Then the "Log in" button is visible in the header within 10000 ms

	@manual
	Scenario Outline: User retries logging out from different pages after network restore
		Given the logout user is on the <page_name> page
		And the network connection becomes unavailable
		And the user chooses the "Log out" option in the <logout_location>
		And the user sees the "Home" page within 5000 ms
		And the "Log in" button is visible in the header within 5000 ms
		And the network connection becomes available
		And the user refreshes the page
		And the "Account" menu is visible within 5000 ms
		When the user chooses the "Log out" option in the <logout_location>
		Then the user sees the "Home" page within 5000 ms
		And the "Log in" button is visible in the header within 5000 ms
		And the "Account" menu isn't visible within 5000 ms

		Examples:
			| page_name                               | logout_location    |
			| home_page                               | account_menu       |
			| listing_page                            | account_menu       |
			| listing_detail_page                     | account_menu       |
			| about_company_page                      | account_menu       |
			| company_blog_page                       | account_menu       |
			| company_careers_page                    | account_menu       |
			| company_press_page                      | account_menu       |
			| company_promo_codes_page                | account_menu       |
			| company_support_page                    | account_menu       |
			| company_why_myapp_page               | account_menu       |
			| policies_myapp_guarantee_page        | account_menu       |
			| policies_price_guarantee_page           | account_menu       |
			| policies_share_codes_page               | account_menu       |
			| policies_registered_brokers_page        | account_menu       |
			| performer_category_page                 | account_menu       |
			| performer_schedule_page                 | account_menu       |
			| mobile_delivery_order_confirmation_page | account_menu       |
			| mobile_transfer_order_confirmation_page | account_menu       |
			| mobile_delivery_order_confirmation_page | order_confirm_page |
			| mobile_transfer_order_confirmation_page | order_confirm_page |
