@M1 @ui
Feature: Adding and editing a category in the Admin App
  SRS 6.3.2.

  Background:
    Given the admin is logged in
    And these categories exist:
      | name   | parent |
      | Indoor |        |
      | Herbs  |        |
      | Ferns  | Indoor |

  @M1-UI-06 @224057H-TC-021
  Scenario: A category saved without a parent becomes a main category
    Given the "Add Category" page is opened from the list
    When the admin saves the form with the name "Bulbs"
    Then the "Categories" page is shown
    And the message "Category created successfully" is shown
    And the category list shows "Bulbs" as a main category

  @M1-UI-07 @224057H-TC-022
  Scenario Outline: The form is not saved when the name is <problem>
    Given the "Add Category" page is open
    When the admin saves the form with the exact name "<name>"
    Then the "Category Name" field shows the error "<error>"
    And the "Add Category" page is shown

    Examples:
      | problem   | name | error                                             |
      | missing   |      | Category name is required                         |
      | too short | Ab   | Category name must be between 3 and 10 characters |

  @M1-UI-08 @224057H-TC-023
  Scenario: Only main categories are offered as the parent
    When the "Add Category" page is opened
    Then the "Parent Category" dropdown offers "None (main category)"
    And the "Parent Category" dropdown offers "Indoor"
    And the "Parent Category" dropdown offers "Herbs"
    And the "Parent Category" dropdown does not offer "Ferns"

  @M1-UI-09 @224057H-TC-024
  Scenario: A category is not offered as its own parent
    Given the "Categories" page is open with only this scenario's data
    When "Edit" is chosen for "Herbs"
    Then the "Category Name" field contains "Herbs"
    And the "Parent Category" dropdown offers "Indoor"
    And the "Parent Category" dropdown does not offer "Herbs"

  @M1-UI-10 @224057H-TC-025
  Scenario: A category with plants cannot become a main category
    Given these plants exist:
      | name        | category |
      | Boston Fern | Ferns    |
    And the "Edit Category" page for "Ferns" is open
    When the admin saves the form with the parent "None (main category)"
    Then the "Parent Category" field shows the error "A category with plants must stay a sub-category"
    And the "Edit Category" page is shown
    And the category list shows "Ferns" under "Indoor"

  @M1-UI-12 @224057H-TC-027
  Scenario: The edit page of an unknown category says that it is not found
    When the "Edit Category" page for "999999" is opened
    Then the text "Category not found" should be visible
    And the text "Back to Categories" should be visible
    And the text "Category Name" should not be visible

  @M1-UI-13 @224057H-TC-028
  Scenario: A renamed category appears in the list with its new name
    Given the "Edit Category" page for "Herbs" is open
    When the admin saves the form with the name "Spices"
    Then the "Categories" page is shown
    And the message "Category updated successfully" is shown
    And the category list shows "Spices" as a main category
    And the category list does not show "Herbs"

  @M1-UI-14 @224057H-TC-029
  Scenario: The form is not saved when the name exists in other capitals
    Given the "Add Category" page is open
    When the admin saves the form with the name "Indoor" in capitals
    Then the "Category Name" field shows the error "Category name already exists"
    And the "Add Category" page is shown

  @M1-UI-15 @224057H-TC-030
  Scenario: Cancel goes back to the list without saving
    Given the "Add Category" page is open
    And the name "Orchids" is filled in
    When the form is cancelled
    Then the "Categories" page is shown
    And the category list does not show "Orchids"
