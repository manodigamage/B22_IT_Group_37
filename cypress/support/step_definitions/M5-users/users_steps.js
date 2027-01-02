import { When } from "@badeball/cypress-cucumber-preprocessor";
import { AccountApi } from "../../api/AccountApi";
import { interpolate } from "../../context";

When("a Client registration is submitted with:", (table) => {
  const body = Object.fromEntries(
    Object.entries(table.rowsHash()).map(([field, value]) => [field, interpolate(value)])
  );
  AccountApi.register(body).as("lastResponse");
});
