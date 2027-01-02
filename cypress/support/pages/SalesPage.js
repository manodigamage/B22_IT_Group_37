import { ctx } from "../context";
import { AppPage } from "./shared/AppPage";

export const SalesPage = {
  startSale() {
    cy.byTestId("sell-plant").click();
    cy.pageIsReady();
  },

  prepare(plantId, quantity) {
    cy.byTestId("sell-plant-select").select(String(plantId));
    AppPage.fillIn("sell-quantity", quantity);
    cy.pageIsReady();
  },

  submit() {
    cy.byTestId("sell-submit").click();
    cy.pageIsReady();
  },

  summary: () => cy.byTestId("sale-summary"),
  choices: () => cy.byTestId("sell-plant-select"),
  adminBadge: () => cy.byTestId("sales-table").find(".customer-admin"),

  openLink(size) {
    cy.intercept("GET", "/api/admin/sales?*").as("salesPage");
    cy.visitWithSessions(`/admin/sales?size=${size}`, ctx.uiSessions);
    cy.pageIsReady();
  },

  pageRequest: () => cy.wait("@salesPage"),
};
