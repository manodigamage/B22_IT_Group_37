/** Is the app running? (Swagger: /api/health) */
export const HealthApi = {
  check: () => cy.apiRequest("GET", "/api/health"),
};
