/** What every page of the app has: an address, messages, and form fields with a label. */
import { ctx, idOf } from "../../context";

// Every page, by the name the app and the SRS give it. Page addresses are written here and nowhere else.
const ADDRESSES = {
  // Admin App
  "Admin App": "/admin",
  "Admin Login": "/admin/login",
  Dashboard: "/admin/dashboard",
  Categories: "/admin/categories",
  "Add Category": "/admin/categories/add",
  "Edit Category": "/admin/categories/edit/{id}",
  Plants: "/admin/plants",
  "Add Plant": "/admin/plants/add",
  "Edit Plant": "/admin/plants/edit/{id}",
  Sales: "/admin/sales",
  "Sell Plant": "/admin/sales/new",
  Users: "/admin/users",
  // Client App
  "Client App": "/client",
  Login: "/client/login",
  Register: "/client/register",
  "Plant Catalog": "/client/plants",
  "Plant Details": "/client/plants/{id}",
  "Buy Plant": "/client/plants/{id}/buy",
  "My Purchases": "/client/purchases",
};

function addressOf(page) {
  if (!ADDRESSES[page]) {
    throw new Error(`There is no page called "${page}". The pages are: ${Object.keys(ADDRESSES).join(", ")}.`);
  }
  return ADDRESSES[page];
}

/** Yields the id of the field with this label. Labels of required fields end with a *. */
function fieldId(label) {
  const wholeLabel = new RegExp(`^\\s*${Cypress._.escapeRegExp(label)}\\s*\\*?\\s*$`);
  return cy.contains("label", wholeLabel).invoke("attr", "for");
}

export const AppPage = {
  /**
   * Opens a page as whoever is logged in.
   *   label: for a page about one record, e.g. open("Edit Plant", { label: "Fern" })
   *   search: opens a list page with this search already applied
   */
  open(page, { label, search } = {}) {
    let address = addressOf(page);
    if (address.includes("{id}")) {
      if (!label) throw new Error(`Say which one: the "${page}" page for "..." is open`);
      address = address.replace("{id}", idOf(label));
    }
    if (search) address += `?${new URLSearchParams({ search })}`;
    cy.visitWithSessions(address, ctx.uiSessions);
    cy.pageIsReady();
  },

  /** Matches the address of a page. {id} stands for any number. */
  addressPattern: (page) => new RegExp(`^${addressOf(page).replace("{id}", "\\d+")}$`),

  /** The exact address of a page about one record, e.g. addressFor("Edit Plant", "Fern"). */
  addressFor: (page, label) => addressOf(page).replace("{id}", idOf(label)),

  address: () => cy.location("pathname"),
  tabTitle: () => cy.title(),
  text: (text) => cy.contains(text),
  body: () => cy.get("body"),
  /** All the text a user can see, so without the hidden parts of the page. */
  visibleTextOf: ($body) => $body[0].innerText,

  /** The green or red message box at the top of a page. */
  message: () => cy.get('[role="alert"] .alert-text'),

  // ---------------------------------------------------------------- forms
  // label: what the user sees next to the field, e.g. "Category Name".

  field: (label) => fieldId(label).then((id) => cy.get(`#${id}`)),
  /** The red text under a field. */
  fieldError: (label) => fieldId(label).then((id) => cy.get(`#${id}-error`)),

  /** What the user reads in a field. For a dropdown, that is the option it shows. */
  valueOf: ($field) => ($field.is("select") ? $field.find("option:selected").text().trim() : $field.val()),
  optionsOf: ($dropdown) => $dropdown.find("option").toArray().map((option) => option.textContent.trim()),

  /** Replaces the text in a field. An empty value leaves the field empty. */
  fillIn(testId, value) {
    cy.byTestId(testId).clear();
    if (value) cy.byTestId(testId).type(value, { parseSpecialCharSequences: false });
  },

  /** Leaves an Add, Edit, Sell or Buy form without saving. */
  cancelForm() {
    cy.contains("form .btn", "Cancel").click();
    cy.pageIsReady();
  },
};
