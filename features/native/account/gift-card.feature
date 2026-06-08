@native
@account
@payment
Feature: Native gift cards

  Background:
    Given the user opens the native app

  @automation
  @smoke
  @p1
  Scenario: User opens Gift Cards from the Account screen
    Given the user authenticates using magic link
    And the user is on the Account screen
    When the user presses "Gift Cards"
    Then the user sees the Gift Cards screen within 1000 ms
    And the user sees "Buy Gift Card"
    And the user sees "Redeem Gift Card"

  @automation
  @p1
  Scenario: User opens the Buy Gift Card screen
    Given the user is on the Gift Cards screen
    When the user presses "Buy Gift Card"
    Then the user sees the Buy Gift Card screen within 1000 ms
    And the user sees these gift card amount choices:
      | amount |
      | $25    |
      | $50    |
      | $100   |
    And the user sees these recipient detail fields:
      | field           |
      | Recipient name  |
      | Recipient email |
      | Message         |
    And the user sees the "Buy Gift Card" checkout action enabled

  @automation
  @p1
  Scenario: User buys a gift card with valid details
    Given the user is on the Buy Gift Card screen
    And the user enters valid gift card recipient details
    And the user chooses "$50" gift card amount
    When the user submits the gift card purchase
    Then the user sees gift card purchase success message
    And the user sees purchased gift card details

  @automation
  @p2
  Scenario: User sees validation for missing gift card recipient email
    Given the user is on the Buy Gift Card screen
    And the user chooses "$50" gift card amount
    When the user submits the gift card purchase
    Then the user sees validation message for recipient email
    And the user remains on the Buy Gift Card screen

  @automation
  @p1
  Scenario: User opens the Redeem Gift Card screen
    Given the user is on the Gift Cards screen
    When the user presses "Redeem Gift Card"
    Then the user sees the Redeem Gift Card screen within 1000 ms
    And the user sees gift card code entry
    And the user sees redeem action

  @automation
  @p1
  Scenario: User redeems a valid gift card
    Given the user is on the Redeem Gift Card screen
    When the user enters valid gift card code
    And the user submits the gift card redemption
    Then the user sees gift card redemption success message
    And the user sees updated gift card balance

  @automation
  @p2
  Scenario: User sees validation for invalid gift card code
    Given the user is on the Redeem Gift Card screen
    When the user enters invalid gift card code "NOT-VALID"
    And the user submits the gift card redemption
    Then the user sees validation message for gift card code
    And the user remains on the Redeem Gift Card screen

  @automation
  @p2
  Scenario: User returns from Redeem Gift Card to Gift Cards
    Given the user is on the Redeem Gift Card screen
    When the user presses the back arrow
    Then the user sees the Gift Cards screen within 1000 ms

  @automation
  @p2
  Scenario: User returns from Gift Cards to Account
    Given the user is on the Gift Cards screen
    When the user presses the back arrow
    Then the user sees the Account screen within 1000 ms
