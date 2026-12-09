@M1 @ui
Feature: Category Management - UI
  Owner: 224057H (M1)
  Reference: SRS v2.2 sections 2.4, 3.4, 6.3

  These scenarios are EXAMPLES showing how to write UI test cases with the shared steps.
  Replace the @M1-UI-xx tags with the real Task 1 test case IDs.

  @M1-UI-01
  Scenario: Admin can add a main category from the Add Category page
    Given I am logged in to the Admin App
    And I save the text "Ui{rand:5}" as "catName"
    When I open the page "/admin/categories/add"
    And I type "{catName}" into "category-name"
    And I click "category-save"
    Then I should be on the page "/admin/categories"
    And "page-alert" should contain "Category created successfully"

  @M1-UI-02
  Scenario: Admin sees a required-field message when saving without a name
    Given I am logged in to the Admin App
    When I open the page "/admin/categories/add"
    And I click "category-save"
    Then "category-name-error" should contain "Category name is required"
    And I should be on the page "/admin/categories/add"

  @M1-UI-03
  Scenario: A visitor who is not logged in is sent to the Admin login page
    Given I am a guest
    When I open the page "/admin/categories"
    Then I should be on the page "/admin/login"
