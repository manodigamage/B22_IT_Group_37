/** The plant catalog that guests and clients see (Swagger: /api/client/public). No token needed. */
const PATH = "/api/client/public/plants";

export const CatalogApi = {
  // query: { search, categoryId, page, size, sortBy, sortDir }
  list: (query) => cy.apiRequest("GET", PATH, { query }),
  getById: (id) => cy.apiRequest("GET", `${PATH}/${id}`),
  categories: () => cy.apiRequest("GET", "/api/client/public/categories"),
};
