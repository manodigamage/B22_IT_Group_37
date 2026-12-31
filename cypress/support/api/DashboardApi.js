/** The numbers on the admin's Dashboard (Swagger: /api/admin/dashboard). */
export const DashboardApi = {
  summary: (token) => cy.apiRequest("GET", "/api/admin/dashboard/summary", { token }),
};
