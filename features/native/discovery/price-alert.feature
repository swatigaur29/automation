@native
@discovery
@notifications
Feature: Native price alerts

  Background:
    Given the user opens the native app

  @automation
  @smoke
  @p1
  Scenario: Authenticated user opens Price Alert from event details
    Given the user authenticates using magic link
    And the user is on an event detail screen
    When the user presses "Price Alert"
    Then the user sees the Price Alert screen within 1000 ms
    And the user sees event price context
    And the user sees target price entry
    And the user sees save price alert action

  @automation
  @p1
  Scenario: Guest user sees authentication requirement for Price Alert
    Given the user starts signed out
    And the user is on an event detail screen
    When the user presses "Price Alert"
    Then the user sees an authentication prompt
    And the user sees login and signup actions
    And the user sees the event detail screen

  @automation
  @p1
  Scenario: User creates a price alert
    Given the user authenticates using magic link
    And the user is on the Price Alert screen
    When the user enters "$75" as the target price
    And the user submits the price alert
    Then the user sees price alert success message
    And the user sees active price alert summary

  @automation
  @p1
  Scenario: User updates an existing price alert
    Given the user authenticates using magic link
    And the user starts with a "$75" price alert
    And the user is on the Price Alert screen
    When the user changes the target price to "$60"
    And the user submits the price alert
    Then the user sees price alert update success message
    And the user sees "$60" in active price alert summary

  @automation
  @p2
  Scenario: User sees validation for invalid target price
    Given the user authenticates using magic link
    And the user is on the Price Alert screen
    When the user enters "$0" as the target price
    And the user submits the price alert
    Then the user sees validation message for target price
    And the user remains on the Price Alert screen

  @automation
  @p2
  Scenario: User cancels an existing price alert
    Given the user authenticates using magic link
    And the user starts with a "$75" price alert
    And the user is on the Price Alert screen
    When the user presses "Cancel Price Alert"
    And the user chooses "Remove"
    Then the user sees price alert removed message
    And the user sees create price alert action

  @automation
  @p2
  Scenario: User returns from Price Alert to event details
    Given the user authenticates using magic link
    And the user is on the Price Alert screen
    When the user presses the back arrow
    Then the user sees the event detail screen within 1000 ms
