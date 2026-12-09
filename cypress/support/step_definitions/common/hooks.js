import { Before } from "@badeball/cypress-cucumber-preprocessor";
import { resetContext } from "../../context";

// Every scenario starts as a Guest with no saved values.
Before(() => {
  resetContext();
});
