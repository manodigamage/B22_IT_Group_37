/**
 * Page object for the Client App "Buy Plant" page (/client/plants/{id}/buy, SRS 7.5)
 * and Client App purchase navigation helpers (SRS 7.1, 7.6).
 *
 * Follows the four page-object rules: locators stay here, user-level actions,
 * zero assertions, and waiting via cy.pageIsReady().
 */
import { idOf } from "../context";
import { AppPage } from "./shared/AppPage";

/** Reads the displayed value next to a label inside a card or container. */
export function readLabeledValue($root, label) {
  const exact = new RegExp(`^\\s*${Cypress._.escapeRegExp(label)}\\s*:?\\s*$`, "i");
  const leaf = $root
    .find("*")
    .toArray()
    .find((el) => el.children.length === 0 && exact.test(el.textContent));

  if (leaf) {
    if (leaf.tagName === "DT" || leaf.tagName === "TH") {
      const next = leaf.nextElementSibling;
      if (next) return next.textContent.trim();
    }
    const siblings = [...leaf.parentElement.children].filter((el) => el !== leaf);
    if (siblings.length === 1) return siblings[0].textContent.trim();
    return leaf.parentElement.textContent.replace(leaf.textContent, "").replace(/^[\s:]+/, "").trim();
  }

  const inline = new RegExp(`${Cypress._.escapeRegExp(label)}\\s*:?\\s*([^\\n]+)`, "i");
  const match = $root.text().match(inline);
  return match ? match[1].trim() : "";
}

export const BuyPlantPage = {
  /** Enters a quantity into the Quantity field without submitting the form. */
  enterQuantity(value) {
    AppPage.field("Quantity").then(($input) => {
      cy.wrap($input).clear();
      if (value !== "" && value !== undefined && value !== null) {
        cy.wrap($input).type(String(value), { parseSpecialCharSequences: false });
      }
    });
  },

  /** Submits the Buy Plant form as it currently stands. */
  submit() {
    cy.contains("button", "Confirm Purchase").click();
    cy.pageIsReady();
  },

  /** Enters a quantity and clicks Confirm Purchase. */
  confirmPurchase(quantity) {
    BuyPlantPage.enterQuantity(quantity);
    BuyPlantPage.submit();
  },

  /** Clicks Cancel on the Buy Plant page to return to Plant Details. */
  cancel() {
    cy.contains("button, a, .btn", "Cancel").click();
    cy.pageIsReady();
  },

  /** Clicks "My Purchases" in the Client App top navigation bar. */
  openMyPurchasesFromHeader() {
    cy.contains("header a, nav a, .navbar a", "My Purchases").click();
    cy.pageIsReady();
  },

  /** Yields the Confirm Purchase button so steps can check enabled/disabled state. */
  confirmButton: () => cy.contains("button", "Confirm Purchase"),

  /** Yields the card values shown on the Buy Plant page. */
  cardSummary: () =>
    cy.get("main, .card, body").first().then(($body) => {
      const $root = $body.find(".card").length ? $body.find(".card").first() : $body;
      return {
        text: $root.text(),
        unitPrice: readLabeledValue($root, "Unit Price"),
        availableStock: readLabeledValue($root, "Available Stock"),
        totalPrice: readLabeledValue($root, "Total Price"),
      };
    }),

  /** Marks the current window object to detect any unexpected full-page reload. */
  markCurrentDocument() {
    cy.window().then((win) => {
      win.__m6SameDocument = true;
    });
  },

  /** Yields true if no full-page reload occurred since markCurrentDocument(). */
  stayedOnSameDocument: () => cy.window().then((win) => Boolean(win.__m6SameDocument)),

  /** Exact pathname of a specific record page ("Buy Plant" or "Plant Details"). */
  exactAddressFor(page, label) {
    const id = idOf(label);
    if (page === "Buy Plant") return `/client/plants/${id}/buy`;
    if (page === "Plant Details") return `/client/plants/${id}`;
    throw new Error(`Unsupported record page "${page}"`);
  },

  /** Yields any visible error message on the Buy Plant page (field error or alert banner). */
  visibleFeedbackText: () =>
    cy.get("body").then(($body) => $body.text()),

  /** Counts any edit, cancel, or delete action buttons/links inside the My Purchases table. */
  countPurchaseRowActions: () =>
    cy.get("table.data-table").then(($table) =>
      $table
        .find("tbody button, tbody a")
        .toArray()
        .filter((el) => {
          const label = `${el.textContent} ${el.getAttribute("aria-label") || ""}`.trim();
          return /\b(edit|cancel|delete)\b/i.test(label);
        }).length
    ),
};
