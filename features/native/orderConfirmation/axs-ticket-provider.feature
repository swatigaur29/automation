@native
@my-tickets
@ticket
Feature: Native AXS ticket provider

  Background:
    Given the user opens the native app
    And the user authenticates using magic link

  @automation
  @smoke
  @p1
  Scenario: User opens AXS provider login from a ticket
    Given the user is on a ticket that uses AXS provider delivery
    When the user opens the provider ticket action
    Then the user sees the AXS login screen within 1000 ms
    And the user sees email entry
    And the user sees password entry
    And the user sees AXS sign-in action

  @automation
  @p1
  Scenario: User signs in to AXS and returns to the ticket
    Given the user is on the AXS login screen
    When the user enters valid AXS credentials
    And the user submits AXS sign in
    Then the user returns to the ticket screen within 5 seconds
    And the user sees provider ticket access state

  @automation
  @p2
  Scenario: User sees validation for invalid AXS credentials
    Given the user is on the AXS login screen
    When the user enters invalid AXS credentials
    And the user submits AXS sign in
    Then the user sees AXS credential error message
    And the user remains on the AXS login screen

  @automation
  @p2
  Scenario: User opens AXS forgot-password flow
    Given the user is on the AXS login screen
    When the user opens forgot password
    Then the user sees AXS password reset screen
    And the user sees email entry
    And the user sees reset password action

  @automation
  @p2
  Scenario: User returns from AXS login to the ticket
    Given the user is on the AXS login screen
    When the user presses the back arrow
    Then the user returns to the ticket screen within 1000 ms
    And the user sees provider ticket access action

  @automation
  @p2
  @error
  Scenario: User sees provider launch failure and stays with the ticket
    Given the user is on a ticket that uses AXS provider delivery
    And AXS provider launch returns an error
    When the user opens the provider ticket action
    Then the user sees provider launch error message
    And the user remains on the ticket screen
    And the user sees provider ticket access action
