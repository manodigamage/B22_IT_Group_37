@smoke @api
Feature: Application health
  Run this first. If it fails, start the app (see the Deployment Guide).

  Scenario: The app and its database are running
    When the health of the app is checked
    Then the response status should be 200
    And the response message should be "Application is running"
    And the response data should be:
      | status   | UP |
      | database | UP |
