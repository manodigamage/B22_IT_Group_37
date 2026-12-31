@example @ui
Feature: Example - UI test cases for a list page
  Copy this pattern. It uses only shared steps, so it needs no code of its own.
  It is nobody's test case: Task 1 has no case for cancelling the deletion of a category.

  Scenario: A category stays in the list when the admin cancels its deletion
    Given the admin is logged in
    And these categories exist:
      | name   | parent |
      | Indoor |        |
      | Ferns  | Indoor |
    And the "Categories" page is open with only this scenario's data
    When "Delete" is chosen for "Ferns"
    And the question is cancelled
    Then the list shows exactly:
      | Name   | Parent |
      | Indoor |        |
      | Ferns  | Indoor |
