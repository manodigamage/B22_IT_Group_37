/** Steps for the M1 scenarios that use the API. */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { CategoryApi } from "../../api/CategoryApi";
import { ctx, idOf, nameOf, newName } from "../../context";
import { asAdmin } from "../../test_data";

// ---------------------------------------------------------------- adding

/** A new label gets a new name. A label that is already used means the same name again, to test duplicates. */
const nameFor = (label) => ctx.names[label] || newName("category", label);

/** parent: left out for a main category. */
function add(name, parent) {
  CategoryApi.create(ctx.token, { name, parentId: parent ? idOf(parent) : null }).as("lastResponse");
}

When("the admin/client/visitor adds the main category {string}", (label) => {
  add(nameFor(label));
});

When("the admin adds the category {string} under {string}", (label, parent) => {
  add(nameFor(label), parent);
});

// ---------------------------------------------------------------- what was really saved
// These ask the API again, as the admin, because an answer alone does not prove that something was saved.

/** Runs check(category) on the category as it is saved now. */
function withSaved(label, check) {
  asAdmin((token) => CategoryApi.getById(token, idOf(label))).then((res) => {
    expect(res.status, `status when asking for "${label}" again`).to.eq(200);
    expect(res.body.data.name, "saved name").to.eq(nameOf(label));
    check(res.body.data);
  });
}

Then("the category {string} is (still )a main category", (label) => {
  withSaved(label, ({ parentName }) => expect(parentName, `parent of "${label}"`).to.eq(null));
});

Then("the category {string} is (still )under {string}", (label, parent) => {
  withSaved(label, ({ parentName }) => expect(parentName, `parent of "${label}"`).to.eq(nameOf(parent)));
});
