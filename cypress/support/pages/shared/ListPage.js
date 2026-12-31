/**
 * The list pages: Categories, Plants, Sales, Users, My Purchases and the Plant Catalog.
 * They all search, filter, sort and page in the same way (SRS 2.4), so they share this page object.
 */
import { AppPage } from "./AppPage";

const TABLE = "table.data-table";
const CATALOG = '[data-testid="plant-grid"]';

// The Plant Catalog shows cards instead of a table. This is what its cards have instead of columns.
const CARD_PARTS = { Name: ".plant-name", Category: ".plant-category", Price: ".plant-price", Stock: ".stock-badge" };

/** The text of a cell. Parts such as "4" and its "Low" badge get a space in between; a lone dash means empty. */
function textOf(cell) {
  const walker = cell.ownerDocument.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
  const parts = [];
  while (walker.nextNode()) parts.push(walker.currentNode.textContent.trim());
  return parts.filter(Boolean).join(" ").replace(/^—$/, "");
}

export const ListPage = {
  search(text) {
    cy.get("#search").clear();
    cy.get("#search").type(`${text}{enter}`);
    cy.pageIsReady();
  },

  /** label: what the user sees above the filter, e.g. "Status". A date is written like 2026-12-31. */
  filter(label, value) {
    AppPage.field(label).then(($filter) => {
      if ($filter.is("select")) {
        cy.wrap($filter).select(value); // the app applies it at once
      } else {
        cy.wrap($filter).type(value);
        cy.get("#search").type("{enter}"); // the app applies dates with the next search
      }
    });
    cy.pageIsReady();
  },

  reset() {
    cy.get("#reset-filters").click();
    cy.pageIsReady();
  },

  sortBy(column) {
    cy.contains(`${TABLE} th button`, column).click();
    cy.pageIsReady();
  },

  goToPage(number) {
    cy.get(`[data-testid="pagination"] [aria-label="Page ${number}"]`).click();
    cy.pageIsReady();
  },

  /** Chooses an action for one row or card: "Edit", "Delete", "Activate", "Deactivate" or "Buy". */
  choose(action, name) {
    // The app labels these buttons "Delete Fern", and "Delete sale of Fern to Kasun" in the list of sales.
    const button = JSON.stringify(`${action} ${name}`);
    const saleButton = JSON.stringify(`${action} sale of ${name} to `);
    cy.get(`[aria-label=${button}], [aria-label^=${saleButton}]`).click();
    cy.pageIsReady();
  },

  list: () => cy.get(`${TABLE}, ${CATALOG}`),
  summary: () => cy.byTestId("list-summary"),

  /** Every row, top to bottom, e.g. { Name: "Fern", Price: "12.50" }. A "No plants found" row is left out. */
  rows($list) {
    if ($list.is(CATALOG)) {
      const cards = $list.find(".plant-card").toArray();
      return cards.map((card) => Cypress._.mapValues(CARD_PARTS, (part) => textOf(card.querySelector(part))));
    }
    const headers = $list.find("th").toArray().map(textOf);
    const rows = $list.find("tbody tr").toArray();
    return rows
      .filter((row) => row.cells.length === headers.length)
      .map((row) => Cypress._.zipObject(headers, [...row.cells].map(textOf)));
  },

  /** What each row is about: the plant, the category or the username. */
  names($list) {
    return ListPage.rows($list).map((row) => row.Name || row.Plant || row.Username);
  },
};
