@web
@marketing
Feature: Juniper Square Get a Demo lead-capture form

  Background:
    Given the user opens the Juniper Square Learn More page

  @automation
  @smoke
  @p2
  Scenario: User sees the demo request page heading and primary call to action
    Then the user sees the "Let's talk." Juniper Square page heading
    And the user sees the demo request form rendered on the page
    And the user sees the Submit control below the consent toggle

  @automation
  @p2
  Scenario: User sees all required identity inputs on the demo request form
    Then the user sees a required "Work Email" entry
    And the user sees a required "First Name" entry
    And the user sees a required "Last Name" entry
    And the user sees a required "Phone Number" entry
    And the user sees a required "Company Name" entry

  @automation
  @p2
  Scenario: User sees all required qualification pickers on the demo request form
    Then the user sees a required "Country" picker with a "Select…" default choice
    And the user sees a required "Asset Class" picker offering:
      | Real Estate     |
      | Venture Capital |
      | Private Equity  |
      | Private Debt    |
      | Other           |
    And the user sees a required "Primary Interest" picker offering:
      | Fund Administration              |
      | Software                         |
      | Both                             |
      | Just Researching / Not Sure Yet  |
    And the user sees a required "Assets Under Management" picker offering five AUM tier choices

  @automation
  @p2
  Scenario: User sees the marketing consent toggle and privacy notice
    Then the user sees a marketing consent toggle that starts unchecked
    And the user sees the legal notice referencing the Juniper Square Privacy Policy
    And the user sees the consent label "I agree to receive marketing communications from Juniper Square."

  @automation
  @p2
  Scenario: User sees an inline email format error after submitting an invalid email
    When the user fills in "Work Email" with "not-an-email"
    And the user submits the demo request form
    Then the user sees an inline error "Must be valid email. example@yourdomain.com" under "Work Email"
    And the user sees the demo request form remain visible

  @automation
  @p2
  Scenario: User sees inline validation errors after submitting the empty demo request form
    When the user submits the demo request form without filling any entry
    Then the user sees inline errors next to each required entry
    And the user sees the demo request form remain visible

  @automation
  @smoke
  @p2
  Scenario: User sees the success confirmation after submitting a complete demo request
    When the user fills in the demo request form with:
      | Work Email              | qa-automation@example-corp.test |
      | First Name              | Qa                              |
      | Last Name               | Automation                      |
      | Phone Number            | 5551234567                      |
      | Company Name            | Example Corp                    |
      | Country                 | United States                   |
      | Asset Class             | Real Estate                     |
      | Primary Interest        | Software                        |
      | Assets Under Management | mid-tier AUM range              |
    And the user accepts the marketing consent toggle
    And the user intercepts the demo-form network submission to avoid creating a real lead
    And the user submits the demo request form
    Then the user sees a success message ending with "We'll be in touch soon to schedule a conversation."
    And the user sees a "See more resources" link pointing to the resources page
    And the user sees the demo request form replaced by the success message
    And the current Juniper Square URL path ends with "/learn-more"

  @automation
  @p2
  Scenario: User reaches the demo request page from the home page header call to action
    Given the user opens the Juniper Square home page
    When the user opens the header "Get a demo" link
    Then the current Juniper Square URL path ends with "/learn-more"
    And the user sees the "Let's talk." Juniper Square page heading

  @automation
  @mobile-web
  @p2
  Scenario: Mobile web user sees the demo request form without horizontal overflow
    Given the user uses a mobile web viewport
    When the user opens the Juniper Square Learn More page
    Then the user sees the "Let's talk." Juniper Square page heading
    And the user sees the demo request form stacked in one column
    And the Juniper Square page avoids horizontal scrolling
