@M1 @api
Feature: Who can add a category through the API
  SRS 4.2: only an admin token is allowed on the Admin APIs.

  @M1-API-14 @224057H-TC-014
  Scenario Outline: Adding a category is refused when <caller> is logged in
    Given <caller> is logged in
    When the <user> adds the main category "Bonsai"
    Then the response status should be <status>
    And the response message should be "<message>"
    And no category is called "Bonsai"

    Examples:
      | caller   | user    | status | message                                            |
      | a client | client  | 403    | You do not have permission to access this resource |
      | nobody   | visitor | 401    | Authentication required                            |
