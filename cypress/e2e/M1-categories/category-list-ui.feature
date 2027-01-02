@M1 @ui
Feature: The list of categories in the Admin App
  SRS 2.4 (how every list works) and 6.3.1 (this list).

  Background:
    Given the admin is logged in
    And these categories exist:
      | name  | parent |
      | Trees |        |
      | House |        |
      | Pines | Trees  |
      | Vines | House  |
      | Ferns | House  |

  # 5 from the Background and 6 more. The newest one is number 11, so it is alone on page 2.
  @M1-UI-01 @224057H-TC-016
  Scenario: A page shows ten categories, the oldest first
    Given 6 more categories exist
    And the "Categories" page is open with only this scenario's data
    When page 2 of the list is opened
    Then the list shows exactly:
      | Name  |
      | Cat06 |
    And the list summary is "Showing 11 of 11 categories"

  @M1-UI-02 @224057H-TC-017
  Scenario: The search box finds part of a name in any letter case
    Given the "Categories" page is open
    When the list is searched for "INES {TAG}"
    Then the list shows exactly:
      | Name  |
      | Pines |
      | Vines |

  @M1-UI-03 @224057H-TC-018
  Scenario: The parent filter shows only the sub-categories of that parent
    Given the "Categories" page is open
    When the "Parent category" filter is set to "House"
    Then the list shows exactly:
      | Name  | Parent |
      | Vines | House  |
      | Ferns | House  |

  @M1-UI-04 @224057H-TC-019
  Scenario: Sorting by parent shows the main categories first, then the parents from A to Z
    Given the "Categories" page is open with only this scenario's data
    When the list is sorted by "Parent"
    Then the list shows exactly:
      | Name  | Parent |
      | Trees |        |
      | House |        |
      | Vines | House  |
      | Ferns | House  |
      | Pines | Trees  |

  @M1-UI-05 @224057H-TC-020
  Scenario: The list says so when there is nothing to show
    Given the "Categories" page is open
    When the list is searched for "nothing {tag}"
    Then the text "No category found" should be visible
    And the list summary is ""

  @M1-UI-11 @224057H-TC-026
  Scenario: An unused category is deleted after the admin confirms the question
    Given the "Categories" page is open with only this scenario's data
    And "Delete" is chosen for "Pines"
    And the app asks 'Are you sure you want to delete the category "{Pines}"?'
    When the question is confirmed
    Then the message "Category deleted successfully" is shown
    And the list does not include "Pines"

  @M1-UI-16 @known-bug @BUG-01
  Scenario: Reset also empties the search box
    Given the "Categories" page is open
    And the list is searched for "nothing {tag}"
    When the list is reset
    Then the "Search by name" field contains ""
