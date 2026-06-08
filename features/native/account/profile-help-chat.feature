@account
@native
Feature: Native profile help and chat

	Background:
		Given the native user opens the the app app
		And the user is on the Profile tab

	@p1
	Scenario: Help landing opens from the Profile tab
		When the user presses the "Help" option
		Then the "Help" screen becomes visible within 1500 ms
		And the user sees FAQ categories
		And the user sees the chat entry point
		And the user sees the do-not-sell information link

	@p1
	Scenario: User reads a FAQ article
		Given the user is on the Help screen
		When the user opens a FAQ category
		And the user opens a FAQ article
		Then the FAQ article screen becomes visible within 1500 ms
		And the user sees the FAQ article title
		And the user sees the FAQ article body

	@p1
	Scenario: User returns from FAQ article to help landing
		Given the user is reading a FAQ article
		When the user returns from the FAQ article to Help
		Then the "Help" screen becomes visible within 1000 ms

	@p1
	Scenario: User opens chat from help
		Given the user is on the Help screen
		When the user presses the chat entry point
		Then the "Chat" screen becomes visible within 2000 ms
		And the user sees the chat composer
		And the user sees support conversation history

	@p2
	Scenario: User returns from chat to help landing
		Given the user is on the Chat screen
		When the user presses the back arrow
		Then the "Help" screen becomes visible within 1000 ms

	@p2
	Scenario: User opens do-not-sell information from help
		Given the user is on the Help screen
		When the user presses the do-not-sell information link
		Then the do-not-sell information screen becomes visible within 1500 ms
		And the user sees privacy request information
		And the user sees the return navigation control

	@p2
	Scenario: Help shows error state when FAQ content fails
		Given the user is on the Help screen
		And the FAQ content is unavailable
		When the user refreshes help content
		Then the user sees the Help error message within 1500 ms
		And the user sees the retry option
		And retrying shows FAQ categories within 1500 ms

	@p2
	Scenario: Chat shows unavailable state when support chat fails
		Given the user is on the Help screen
		And support chat is unavailable
		When the user presses the chat entry point
		Then the user sees the Chat unavailable message within 1500 ms
		And the user remains on the Help screen
