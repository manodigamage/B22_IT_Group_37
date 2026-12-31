const { defineConfig } = require("cypress");
const createBundler = require("@bahmutov/cypress-esbuild-preprocessor");
const { addCucumberPreprocessorPlugin } = require("@badeball/cypress-cucumber-preprocessor");
const { createEsbuildPlugin } = require("@badeball/cypress-cucumber-preprocessor/esbuild");

module.exports = defineConfig({
  e2e: {
    // The QA Training App must already be running (java -jar qa-training-app.jar).
    // Different port? Run with:  npx cypress run --config baseUrl=http://localhost:9090
    baseUrl: "http://localhost:8080",
    specPattern: "cypress/e2e/**/*.feature",
    supportFile: "cypress/support/e2e.js",
    viewportWidth: 1280,
    viewportHeight: 800,
    video: false,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 8000,

    // Default accounts from the Deployment Guide (section 4.2).
    // Cypress 16 reads plain settings like these with Cypress.expose() (Cypress.env() was removed).
    // To override one for a run:  npx cypress run --expose adminPassword=Other@123
    expose: {
      adminUsername: "admin",
      adminPassword: "Admin@123",
      clientUsername: "user",
      clientPassword: "User@123",
      // Password of the client accounts that tests create ("these clients exist:").
      newClientPassword: "Passw0rd1",
    },

    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config);
      on("file:preprocessor", createBundler({ plugins: [createEsbuildPlugin(config)] }));
      return config;
    },
  },
});
