describe("server", () => {
    it("server loggedout", () => {
        cy.viewport(1280, 1024);
        cy.visit("/server");
        cy.get(".MuiButton-outlined").should("be.visible").and("contain", "Anmelden");
        cy.get(".MuiAlert-message").should("be.visible").and("contain", "Bitte melden Sie sich an!");
        cy.get("#newServer").should("not.exist");
    });
    it("server loggedin empty", () => {
        cy.viewport(1280, 1024);
        cy.login().as("getSession");
        cy.intercept("POST", "https://pki.api.hm.edu/portal.v1.SslService/ListCertificates", {
            statusCode: 200,
            body: {},
        }).as("getSsl");
        cy.visit("/server");
        cy.wait(["@getSession", "@getSsl"]);
        cy.get("#newServer").should("be.visible");
        cy.get(".MuiDataGrid-overlay").should("be.visible").and("contain", "Keine Einträge");
    });
    it("server loggedin content", () => {
        cy.viewport(1280, 1024);
        cy.login().as("getSession");
        cy.intercept("POST", "https://pki.api.hm.edu/portal.v1.SslService/ListCertificates", {
            statusCode: 200,
            body: {
                certificates: [
                    {
                        "id": 7836658,
                        "commonName": "test.ee.hm.edu",
                        "status": "Issued",
                        "serial": "test",
                        "subjectAlternativeNames": [
                            "test.ee.hm.edu",
                        ],
                        "expires": "2025-01-05T23:59:59Z",
                        "notBefore": "2024-01-06T00:00:00Z",
                        "issuedBy": "Test",
                        "created": "2024-01-06T23:00:46.151014Z",
                        "source": "ACME",
                        "dbId": 1360,
                        "ca": "sectigo",
                    },
                ],
            },
        }).as("getSsl");
        cy.visit("/server");
        cy.wait(["@getSession", "@getSsl"]);
        cy.get("#newServer").should("be.visible");
        cy.get('.MuiDataGrid-row--lastVisible > [data-field="commonName"]').should('contain', 'test.ee.hm.edu');
    });
    it("server loggedin error loading", () => {
        cy.viewport(1280, 1024);
        cy.login().as("getSession");
        cy.intercept("POST", "https://pki.api.hm.edu/portal.v1.SslService/ListCertificates", {
            statusCode: 500,
            body: { code: "internal", message: "internal error" },
        }).as("getSsl");
        cy.visit("/server");
        cy.wait(["@getSession", "@getSsl"]);
        cy.get(".MuiAlert-message").should("be.visible").and("contain", "Ein unerwarteter Fehler ist aufgetreten.");
        cy.get("#newServer").should("not.exist");
    });
});
