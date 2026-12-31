import { Before } from "@badeball/cypress-cucumber-preprocessor";
import { deleteTestData } from "../../cleanup";
import { resetContext } from "../../context";

// Every scenario starts with nobody logged in and no saved names.
Before(() => {
  resetContext();
});

// Deletes what the scenario created. This is Mocha's afterEach on purpose: it also runs when a step has failed.
// Cucumber's After does not. This preprocessor skips it as soon as a step fails, just when it is needed most.
afterEach(() => {
  deleteTestData();
});
