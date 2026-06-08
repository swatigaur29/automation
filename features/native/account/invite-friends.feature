@native
@account
@profile
Feature: Native invite friends

  Background:
    Given the user opens the native app
    And the user authenticates using magic link

  @automation
  @smoke
  @p2
  Scenario: User opens Invite Friends from Account
    Given the user is on the Account screen
    When the user presses "Invite Friends"
    Then the user sees Invite Friends screen within 1000 ms
    And the user sees invite message content
    And the user sees share invite action

  @automation
  @p2
  Scenario: User starts the invite share flow
    Given the user is on the Invite Friends screen
    When the user presses share invite action
    Then the user sees the native share sheet
    And the user sees invite link content

  @automation
  @p2
  Scenario: User cancels the invite share flow
    Given the user is on the Invite Friends screen
    And the native share sheet is open
    When the user cancels the share sheet
    Then the user returns to the Invite Friends screen within 1000 ms
    And the user sees share invite action

  @automation
  @p2
  @error
  Scenario: User sees share failure guidance
    Given the user is on the Invite Friends screen
    And the native share sheet returns an error
    When the user presses share invite action
    Then the user sees invite share error message
    And the user remains on the Invite Friends screen
    And the user sees share invite action

  @automation
  @p2
  Scenario: User returns from Invite Friends to Account
    Given the user is on the Invite Friends screen
    When the user presses the back arrow
    Then the user sees the Account screen within 1000 ms
