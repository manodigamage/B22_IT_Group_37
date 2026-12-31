@example @api
Feature: Example - API test cases
  Copy these patterns. They are nobody's test cases: login was left out of Task 1, and the last scenario
  is about both apps at once.

  Scenario: The admin can log in with the right password
    When a login request is sent as "admin" with the password "Admin@123"
    Then the response status should be 200
    And the response message should be "Login successful"

  # Same steps, different data: one Scenario Outline. Every row is its own result in the report.
  Scenario Outline: An admin login is refused when <problem>
    When a login request is sent as "<username>" with the password "<password>"
    Then the response status should be <status>
    And the response message should be "<message>"

    Examples:
      | problem                   | username | password  | status | message                                         |
      | the password is wrong     | admin    | Wrong@123 | 401    | Invalid username or password.                   |
      | the username is unknown   | nobody   | Admin@123 | 401    | Invalid username or password.                   |
      | the account is a client's | user     | User@123  | 403    | You are not authorized to access the Admin App. |

  # Set-up data in a table. The last step asks the app again, to prove that the change was really saved.
  Scenario: Clients see the new name after the admin renames a category
    Given the admin is logged in
    And these plants exist:
      | name | category | price | quantity |
      | Fern | Indoor   | 12.50 | 5        |
    When the admin renames the category "Indoor" to "Shade"
    Then the response status should be 200
    And the response message should be "Category updated successfully"
    And clients see the plant "Fern" in the category "Shade"
