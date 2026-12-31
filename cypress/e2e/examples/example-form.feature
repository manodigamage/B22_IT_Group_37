@example @ui
Feature: Example - UI test cases for a form
  Copy these patterns. They are nobody's test cases, because login was left out of Task 1.
  The step "the visitor logs in ..." calls a page object: pages/shared/LoginPage.js. Yours will look like that one.

  Background:
    Given the "Admin Login" page is open

  Scenario: The admin lands on the Dashboard after logging in
    When the visitor logs in as "admin" with the password "Admin@123"
    Then the "Dashboard" page is shown

  Scenario: A wrong password is refused with a message
    When the visitor logs in as "admin" with the password "Wrong@123"
    Then the message "Invalid username or password." is shown
    And the "Admin Login" page is shown

  Scenario Outline: The <field> field says so when it is left empty
    When the visitor logs in as "<username>" with the password "<password>"
    Then the "<field>" field shows the error "<error>"
    And the "Admin Login" page is shown

    Examples:
      | field    | username | password  | error                |
      | Username |          | Admin@123 | Username is required |
      | Password | admin    |           | Password is required |
