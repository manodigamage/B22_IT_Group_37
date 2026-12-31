/**
 * Clean-up after every scenario, also when it failed (hooks.js calls it).
 *
 * The app has no reset button, so each scenario deletes what it created: everything whose name ends with the
 * scenario's letters (see newName), plus whatever the API clients created under another name.
 *
 * Order matters: a plant with sales and a category with plants or sub-categories cannot be deleted.
 * Client accounts stay, because the app cannot delete them. Their names are unique, so they never clash.
 */
import { CategoryApi } from "./api/CategoryApi";
import { PlantApi } from "./api/PlantApi";
import { SaleApi } from "./api/SaleApi";
import { ctx } from "./context";
import { asAdmin } from "./test_data";

export function deleteTestData() {
  if (ctx.created.length === 0 && Object.keys(ctx.names).length === 0) return;

  asAdmin((token) => {
    const query = { search: ctx.tag, size: 100 };

    SaleApi.list(token, query).then((res) => {
      const sales = recordsIn(res).filter((sale) => isOurs(sale.plantName) || isOurs(sale.customer));
      sales.forEach((sale) => remove(SaleApi, token, sale));
    });

    PlantApi.list(token, query).then((res) => {
      ours("plant", res).forEach((plant) => remove(PlantApi, token, plant));
    });

    CategoryApi.list(token, query).then((res) => {
      const [subs, mains] = Cypress._.partition(ours("category", res), (category) => category.parentId);
      [...subs, ...mains].forEach((category) => remove(CategoryApi, token, category));
    });
  });
}

const isOurs = (name) => String(name).endsWith(ctx.tag);

// This runs in afterEach, where an error would skip the rest of the feature file. So nothing here may fail.
const recordsIn = (res) => Cypress._.get(res.body, "data.content", []);

/** This scenario's records: the ones found by name, plus the ones only the API clients know about. */
function ours(kind, res) {
  const found = recordsIn(res).filter((record) => isOurs(record.name));
  const created = ctx.created.filter((record) => record.kind === kind);
  return Cypress._.uniqBy([...found, ...created], "id");
}

function remove(api, token, { id }) {
  api.remove(token, id).then((res) => {
    if (res.status !== 200 && res.status !== 404) cy.log(`Clean-up left something behind: ${res.body.message}`);
  });
}
