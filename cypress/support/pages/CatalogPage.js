import { idOf, nameOf } from "../context";
import { AppPage } from "./shared/AppPage";
import { ListPage } from "./shared/ListPage";
import { LoginPage } from "./shared/LoginPage";

function cardFor(label) {
  return cy
    .get('[data-testid="plant-grid"]')
    .contains(".plant-name", nameOf(label))
    .closest(".plant-card");
}

export const CatalogPage = {
  openClientHome() {
    AppPage.open("Client App");
  },

  inspectCategoryChoices() {
    return AppPage.field("Category").then(($select) => {
      const options = [...$select[0].options];
      return options.map((option) => {
        const group = option.parentElement.tagName === "OPTGROUP" ? option.parentElement.label.trim() : "";
        const label = option.textContent.trim();
        return group ? `${group} > ${label}` : label;
      });
    });
  },

  sortByPriceAscending() {
    ListPage.filter("Sort by", "Price (low to high)");
  },

  filterMainCategory(label) {
    ListPage.filter("Category", `All ${nameOf(label)}`);
  },

  stockBadge(label) {
    return cardFor(label).find(".stock-badge");
  },

  buyButton(label) {
    return cardFor(label).find(".btn-buy");
  },

  buy(label) {
    CatalogPage.buyButton(label).click();
    cy.pageIsReady();
  },

  price(label) {
    return cardFor(label).find(".plant-price");
  },

  openDetails(label) {
    cardFor(label).find(".plant-name").click();
    cy.pageIsReady();
  },

  signInAfterBuying(label) {
    CatalogPage.buy(label);
    LoginPage.logIn(Cypress.expose("clientUsername"), Cypress.expose("clientPassword"));
  },

  openPlantDetails(label) {
    AppPage.open("Plant Details", { label });
  },

  returnToCatalog() {
    cy.contains("a", "Back to Catalog").click();
    cy.pageIsReady();
  },

  currentAddress() {
    return AppPage.address();
  },

  buyPlantAddress(label) {
    return `/client/plants/${idOf(label)}/buy`;
  },

  plantDetailsAddress(label) {
    return `/client/plants/${idOf(label)}`;
  },
};
