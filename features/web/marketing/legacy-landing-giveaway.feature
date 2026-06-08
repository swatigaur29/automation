@web
@automation-pending
@marketing
Feature: Legacy landing, unsubscribe, and giveaway pages

  @automation
  @p2
  Scenario: User sees themed legacy landing page content
    Given the user visits a themed legacy landing page
    Then the user sees landing page heading
    And the user sees campaign content
    And the user sees primary call to action

  @automation
  @p2
  Scenario: User sees invalid tracking guidance on legacy landing pages
    Given the user visits a legacy landing page with invalid tracking name
    Then the user sees invalid campaign guidance
    And the user sees a path back to event discovery

  @automation
  @p2
  # cspell:ignore unsub ticketgiveaway
  Scenario: User submits unsubscribe request
    Given the user visits "/unsub"
    When the user enters a subscribed email address
    And the user submits unsubscribe request
    Then the user sees unsubscribe success message
    And the user sees preference-management guidance

  @automation
  @p2
  Scenario: User sees validation on unsubscribe page
    Given the user visits "/unsub"
    When the user submits unsubscribe request without email
    Then the user sees validation message for email
    And the user remains on the unsubscribe page

  @automation
  @p2
  Scenario: User sees giveaway page content
    Given the user visits "/giveaway"
    Then the user sees giveaway page heading
    And the user sees giveaway details
    And the user sees giveaway entry action

  @automation
  @p2
  Scenario: User submits giveaway entry
    Given the user visits "/giveaway"
    When the user enters valid giveaway details
    And the user submits giveaway entry
    Then the user sees giveaway entry success message

  @automation
  @p2
  Scenario: User sees ticket giveaway page content
    Given the user visits "/ticketgiveaway"
    Then the user sees ticket giveaway page heading
    And the user sees ticket giveaway details
    And the user sees ticket giveaway entry action

  @automation
  @mobile-web
  @p2
  Scenario: Mobile web user sees legacy page content without layout overflow
    Given the user uses a mobile web viewport
    When the user visits a legacy landing page
    Then the user sees landing page heading
    And the user sees legacy page content stacked in one column
    And the user sees primary call to action without horizontal scrolling
