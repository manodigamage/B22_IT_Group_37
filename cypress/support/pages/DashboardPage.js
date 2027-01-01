/**
 * Page object for the Admin App "Dashboard" page (/admin/dashboard, SRS 6.2)
 * and reading counts across the four Admin list pages for side-by-side comparison.
 */
import { readLabeledValue } from "./BuyPlantPage";
import { AppPage } from "./shared/AppPage";
import { ListPage } from "./shared/ListPage";

const VIEW_LINKS = ["View categories", "View plants", "View sales", "View users"];

/** Finds the single summary card container that holds a specific "View ..." link. */
function cardForLink($body, linkText) {
  const target = linkText.toLowerCase();
  const link = $body
    .find("a")
    .toArray()
    .find((a) => a.textContent.trim().toLowerCase().includes(target));
  if (!link) return null;

  let current = link.parentElement;
  while (current && current !== $body[0]) {
    const parent = current.parentElement;
    if (!parent) break;
    const text = parent.textContent || "";
    const matchedLinks = VIEW_LINKS.filter((v) => text.toLowerCase().includes(v.toLowerCase()));
    if (matchedLinks.length > 1) break;
    current = parent;
  }
  return Cypress.$(current);
}

/** Collects every row across all pages of the currently open Admin list page. */
function collectAllRows() {
  const accumulated = [];

  function readCurrentAndNext(pageNumber) {
    return cy.get("body").then(($body) => {
      const $table = $body.find("table.data-table");
      if ($table.length) {
        accumulated.push(...ListPage.rows($table));
      }
      const nextPageSelector = `[data-testid="pagination"] [aria-label="Page ${pageNumber + 1}"]`;
      if ($body.find(nextPageSelector).length) {
        ListPage.goToPage(pageNumber + 1);
        return readCurrentAndNext(pageNumber + 1);
      }
      return accumulated;
    });
  }

  return readCurrentAndNext(1);
}

export const DashboardPage = {
  /** Yields true if the named navigation item is marked active/current in the Admin sidebar. */
  isNavHighlighted(item) {
    return cy.contains("nav a, aside a, .sidebar a, [role='navigation'] a", item).then(($link) => {
      const el = $link[0];
      const parent = el.parentElement;
      const ariaCurrent = el.getAttribute("aria-current") === "page";
      const classText = `${el.className || ""} ${(parent && parent.className) || ""}`;
      const dataActive = el.getAttribute("data-active") === "true";
      return ariaCurrent || dataActive || /\b(active|current|selected)\b/i.test(classText);
    });
  },

  /** Reads all four summary cards shown on /admin/dashboard. */
  readCards() {
    cy.pageIsReady();
    return cy.get("body").then(($body) => {
      const categoriesCard = cardForLink($body, "View categories");
      const plantsCard = cardForLink($body, "View plants");
      const salesCard = cardForLink($body, "View sales");
      const usersCard = cardForLink($body, "View users");

      return {
        categories: categoriesCard && {
          text: categoriesCard.text(),
          main: readLabeledValue(categoriesCard, "Main categories"),
          sub: readLabeledValue(categoriesCard, "Sub-categories"),
        },
        plants: plantsCard && {
          text: plantsCard.text(),
          total: readLabeledValue(plantsCard, "Total plants"),
          lowStock: readLabeledValue(plantsCard, "Low stock"),
        },
        sales: salesCard && {
          text: salesCard.text(),
          total: readLabeledValue(salesCard, "Total sales"),
          revenue: readLabeledValue(salesCard, "Total revenue"),
        },
        clientUsers: usersCard && {
          text: usersCard.text(),
          total: readLabeledValue(usersCard, "Total"),
          active: readLabeledValue(usersCard, "Active"),
          inactive: readLabeledValue(usersCard, "Inactive"),
        },
      };
    });
  },

  /** Opens Categories, Plants, Sales, and Users in turn and yields all rows from each list page. */
  collectAdminListsFromUi() {
    const lists = {};
    AppPage.open("Categories");
    return collectAllRows()
      .then((rows) => {
        lists.categories = rows;
        AppPage.open("Plants");
        return collectAllRows();
      })
      .then((rows) => {
        lists.plants = rows;
        AppPage.open("Sales");
        return collectAllRows();
      })
      .then((rows) => {
        lists.sales = rows;
        AppPage.open("Users");
        return collectAllRows();
      })
      .then((rows) => {
        lists.users = rows;
        return lists;
      });
  },
};
