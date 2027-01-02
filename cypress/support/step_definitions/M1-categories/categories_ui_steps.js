/** Steps for the M1 scenarios in the Admin App. */
import { Given } from "@badeball/cypress-cucumber-preprocessor";
import { createCategory } from "../../test_data";

// For paging: creates Cat01, Cat02, Cat03, ...
Given("{int} more categories exist", (count) => {
  for (let n = 1; n <= count; n += 1) createCategory({ name: `Cat${String(n).padStart(2, "0")}` });
});
