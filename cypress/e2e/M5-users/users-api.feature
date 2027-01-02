@M5 @api
Feature: User Management and Client Registration - API
  Owner: 224193U (M5)
  Reference: SRS v2.2 sections 4.2, 5.3, 6.6 and 7.2

  @M5-API-122 @224193U-TC-122
  Scenario: Registration rejects a missing Full Name
    Given nobody is logged in
    When a Client registration is submitted with:
      | username        | m5missing{tag}             |
      | email           | m5missing{tag}@example.com |
      | password        | Test@12345                 |
      | confirmPassword | Test@12345                 |
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.fullName" should be "Full name is required"

  @M5-API-123 @224193U-TC-123
  Scenario: Registration rejects a Full Name shorter than two characters
    Given nobody is logged in
    When a Client registration is submitted with:
      | fullName        | A                          |
      | username        | m5short{tag}               |
      | email           | m5short{tag}@example.com   |
      | password        | Test@12345                 |
      | confirmPassword | Test@12345                 |
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.fullName" should be "Full name must be between 2 and 50 characters"

  @M5-API-124 @224193U-TC-124
  Scenario: Registration rejects an invalid email address
    Given nobody is logged in
    When a Client registration is submitted with:
      | fullName        | Invalid Email User |
      | username        | m5email{tag}       |
      | email           | invalid-email      |
      | password        | Test@12345         |
      | confirmPassword | Test@12345         |
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.email" should be "Please enter a valid email address"

  @M5-API-125 @224193U-TC-125
  Scenario: Registration rejects a username with spaces and special characters
    Given nobody is logged in
    When a Client registration is submitted with:
      | fullName        | Invalid Username User      |
      | username        | m5 invalid!                |
      | email           | m5invalid{tag}@example.com |
      | password        | Test@12345                 |
      | confirmPassword | Test@12345                 |
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.username" should be "Username can only contain letters, numbers and underscores"

  @M5-API-126 @224193U-TC-126
  Scenario: Registration rejects a password without an uppercase letter
    Given nobody is logged in
    When a Client registration is submitted with:
      | fullName        | Weak Password User         |
      | username        | m5weak{tag}                |
      | email           | m5weak{tag}@example.com    |
      | password        | password123                |
      | confirmPassword | password123                |
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.password" should be "Password must contain at least one uppercase letter, one lowercase letter and one number"
