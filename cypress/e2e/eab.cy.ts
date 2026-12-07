describe("eab", () => {
    it("eab loggedout", () => {
        cy.viewport(1280, 1024);
        cy.visit("/eab");
        cy.get(".MuiButton-outlined").should("be.visible").and("contain", "Anmelden");
        cy.get(".MuiAlert-message").should("be.visible").and("contain", "Bitte melden Sie sich an!");
        cy.get("#newServer").should("not.exist");
    });
    it("eab loggedin empty", () => {
        cy.viewport(1280, 1024);
        cy.login().as("getSession");
        cy.intercept("POST", "https://eab.api.hm.edu/portal.v1.EabService/ListKeys", {
            statusCode: 200,
            body: {},
        }).as("getEab");
        cy.visit("/eab");
        cy.wait(["@getSession", "@getEab"]);
        cy.get("#new").should("be.visible");
        cy.get(".MuiDataGrid-overlay").should("be.visible").and("contain", "Keine Einträge");
    });
    it("eab loggedin load & delete", () => {
        cy.viewport(1280, 1024);
        cy.login().as("getSession");
        cy.intercept("POST", "https://eab.api.hm.edu/portal.v1.EabService/ListKeys", {
            statusCode: 200,
            body: { keys: [{ "id": "Test", "keyBytes": "", "boundAt": "2022-11-01T07:30:57.615887734Z", "comment": "test.hm.edu" }, { "id": "Test1", "keyBytes": "", "comment": "test1.hm.edu" }, { "id": "Test2", "keyBytes": "", "boundAt": null, "comment": "test2.hm.edu" }] },
        }).as("getEab");
        cy.visit("/eab");
        cy.wait(["@getSession", "@getEab"]);
        cy.get("#new").should("be.visible");
        cy.get("[data-id=\"Test\"] > .MuiDataGrid-cell--textLeft > .MuiButtonBase-root").should("be.visible").and("contain", "Löschen").click();
    });
    it("eab loggedin error loading", () => {
        cy.viewport(1280, 1024);
        cy.login().as("getSession");
        cy.intercept("POST", "https://eab.api.hm.edu/portal.v1.EabService/ListKeys", {
            statusCode: 500,
            body: { code: "internal", message: "internal error" },
        }).as("getEab");
        cy.visit("/eab");
        cy.wait(["@getSession", "@getEab"]);
        cy.get(".MuiAlert-message").should("be.visible").and("contain", "Ein unerwarteter Fehler ist aufgetreten.");
        cy.get("#new").should("not.exist");
    });
});
