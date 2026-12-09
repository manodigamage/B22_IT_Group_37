@M1 @api
Feature: Category Management - API
  Owner: 224057H (M1)
  Reference: SRS v2.2 sections 4.2, 4.5, 6.3 and Swagger /api/admin/categories

  These scenarios are EXAMPLES showing how to write API test cases with the shared steps.
  Replace the @M1-API-xx tags with the real Task 1 test case IDs.

  @M1-API-01
  Scenario: Admin can create a main category with a valid name
    Given I am authenticated as "admin"
    And I save the text "Cat{rand:4}" as "catName"
    When I send a "POST" request to "/api/admin/categories" with body:
      """
      { "name": "{catName}", "parentId": null }
      """
    Then the response status should be 201
    And the response message should be "Category created successfully"
    And the response field "data.name" should be "{catName}"
    And the response field "data.parentId" should be null
    # Follow-up GET proves the category was really saved
    And I save the response field "data.id" as "catId"
    When I send a "GET" request to "/api/admin/categories/{catId}"
    Then the response status should be 200
    And the response field "data.name" should be "{catName}"

  @M1-API-02
  Scenario: Admin can create a sub-category under an existing main category
    Given I save the text "Par{rand:4}" as "parentName"
    And the admin has sent a "POST" request to "/api/admin/categories" with body:
      """
      { "name": "{parentName}" }
      """
    And I save the response field "data.id" as "parentId"
    And I am authenticated as "admin"
    When I send a "POST" request to "/api/admin/categories" with body:
      """
      { "name": "Sub{rand:4}", "parentId": {parentId} }
      """
    Then the response status should be 201
    And the response field "data.parentId" should be "{parentId}"
    And the response field "data.parentName" should be "{parentName}"

  @M1-API-03
  Scenario: Admin cannot create a category without a name
    Given I am authenticated as "admin"
    When I send a "POST" request to "/api/admin/categories" with body:
      """
      { "parentId": null }
      """
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.name" should be "Category name is required"

  @M1-API-04
  Scenario Outline: Creating a category is rejected when the caller is <caller>
    Given I am authenticated as "<caller>"
    When I send a "POST" request to "/api/admin/categories" with body:
      """
      { "name": "Acc{rand:4}" }
      """
    Then the response status should be <status>
    And the response message should be "<message>"

    Examples:
      | caller        | status | message                                             |
      | guest         | 401    | Authentication required                             |
      | invalid token | 401    | Invalid or expired token                            |
      | client        | 403    | You do not have permission to access this resource |
