@smoke @api
Feature: Application health
  A quick check that the app and its database are running before anything else is tested.
  If this fails, start the app first (see the Deployment Guide).

  Scenario: The health endpoint reports the application and database as UP
    Given I am authenticated as "guest"
    When I send a "GET" request to "/api/health"
    Then the response status should be 200
    And the response message should be "Application is running"
    And the response field "data.status" should be "UP"
    And the response field "data.database" should be "UP"
