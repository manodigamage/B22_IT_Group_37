/** Client accounts as the admin sees them (Swagger: /api/admin/users). */
const PATH = "/api/admin/users";

export const UserApi = {
  // query: { search, status, page, size, sortBy, sortDir }
  list: (token, query) => cy.apiRequest("GET", PATH, { token, query }),
  activate: (token, id) => cy.apiRequest("PATCH", `${PATH}/${id}/activate`, { token }),
  deactivate: (token, id) => cy.apiRequest("PATCH", `${PATH}/${id}/deactivate`, { token }),
};
