@M1 @ui
Feature: The links on the Dashboard
  SRS 6.2: each card has a link to its list page.

  @M1-UI-17
  Scenario Outline: "<link>" on the Dashboard opens the <page> page
    Given the admin is logged in
    And the "Dashboard" page is open
    When the admin follows the link "<link>" on the Dashboard
    Then the "<page>" page is shown

    Examples:
      | link            | page       |
      | View categories | Categories |

    @known-bug @BUG-03
    Examples: the link from the bug report
      | link       | page  |
      | View users | Users |
