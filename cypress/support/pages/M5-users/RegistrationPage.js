import { AppPage } from "../shared/AppPage";
import { LoginPage } from "../shared/LoginPage";

const FIELDS = {
  "Full Name": "register-full-name",
  Email: "register-email",
  Username: "register-username",
  Password: "register-password",
  "Confirm Password": "register-confirm-password",
};

export const RegistrationPage = {
  open() {
    AppPage.open("Register");
  },

  requiredFields: Object.keys(FIELDS),

  field(label) {
    const testId = FIELDS[label];
    if (!testId) throw new Error(`Unknown registration field "${label}".`);
    return cy.byTestId(testId);
  },

  fieldError(label) {
    const testId = FIELDS[label];
    if (!testId) throw new Error(`Unknown registration field "${label}".`);
    return cy.byTestId(`${testId}-error`);
  },

  submit(values) {
    Object.entries(FIELDS).forEach(([label, testId]) => {
      if (Object.prototype.hasOwnProperty.call(values, label)) {
        AppPage.fillIn(testId, values[label]);
      }
    });
    cy.byTestId("register-submit").click();
    cy.pageIsReady();
  },

  logIn(username, password) {
    LoginPage.logIn(username, password);
  },
};
