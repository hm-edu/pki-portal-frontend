function range(start, stop, step: number): number[] {
    const a: number[] = [start];
    let b: number = start;
    while (b < stop) {
        a.push(b += step || 1);
    }
    return a;
}

describe("domains", () => {
    it("domains loggedout", () => {
        cy.viewport(1280, 1024);
        cy.visit("/server");
        cy.get(".MuiButton-outlined").should("be.visible").and("contain", "Anmelden");
        cy.get(".MuiAlert-message").should("be.visible").and("contain", "Bitte melden Sie sich an!");
        cy.get("#new").should("not.exist");
    });
    it("domains loggedin empty", () => {
        cy.viewport(1280, 1024);
        cy.login().as("getSession");
        cy.intercept("POST", "https://domain.api.hm.edu/portal.v1.DomainsService/ListDomains", {
            statusCode: 200,
            body: {},
        }).as("getDomains");
        cy.visit("/domains");
        cy.wait(["@getSession", "@getDomains"]);
        cy.get("#new").should("be.visible");
        cy.get(".MuiDataGrid-overlay").should("be.visible").and("contain", "Keine Einträge");
    });
    it("domains loggedin data", () => {
        cy.viewport(1280, 1024);
        cy.login().as("getSession");
        const data = range(0, 100, 1).map(element => {
            return {
                "id": element,
                "fqdn": `test-${element}.hm.edu`,
                "owner": "max.mustermann@hm.edu",
                "delegations": [],
                "approved": element % 2 == 0,
                "permissions": { "canDelete": !(element % 2), "canApprove": !!(element % 2), "canTransfer": !(element % 2), "canDelegate": !(element % 2) },
            };
        });
        cy.intercept("POST", "https://domain.api.hm.edu/portal.v1.DomainsService/ListDomains", {
            statusCode: 200,
            body: { domains: data },
        }).as("getDomains");
        cy.visit("/domains");
        cy.wait(["@getSession", "@getDomains"]);
        cy.get("#new").should("be.visible");
        cy.get(".MuiDataGrid-overlay").should("not.exist");
        cy.get("[data-id=\"0\"] > [data-field=\"fqdn\"] ").should("be.visible").and("contain", "test-0.hm.edu");
        cy.get("[data-id=\"0\"] > .MuiDataGrid-cell--textLeft > .MuiBox-root > :nth-child(3)").should("be.enabled");
        cy.get("[data-id=\"1\"] > .MuiDataGrid-cell--textLeft > .MuiBox-root > :nth-child(3)").should("not.be.enabled");
        cy.get("body").then(elem => {
            // Check that elem[0] fits in viewport
            cy.window().then(win => {
                expect(elem[0].getBoundingClientRect().bottom).to.be.within(0, win.innerHeight);
            });
        });

    });
    it("domains loggedin delete", () => {
        cy.viewport(1280, 1024);
        cy.login().as("getSession");
        const data = range(0, 100, 1).map(element => {
            return {
                "id": element,
                "fqdn": `test-${element}.hm.edu`,
                "owner": "max.mustermann@hm.edu",
                "delegations": [],
                "approved": element % 2 == 0,
                "permissions": { "canDelete": !(element % 2), "canApprove": !!(element % 2), "canTransfer": !(element % 2), "canDelegate": !(element % 2) },
            };
        });
        cy.intercept("POST", "https://domain.api.hm.edu/portal.v1.DomainsService/ListDomains", {
            statusCode: 200,
            body: { domains: data },
        }).as("getDomains");
        const active: Record<string, Array<unknown>> = {
            "test-0.hm.edu": [{
                "id": 12345,
                "commonName": "test-0.hm.edu",
                "status": "Issued",
                "serial": "Test1234",
                "subjectAlternativeNames": ["test-0.hm.edu"],
                "expires": "2024-05-02T23:59:59Z",
                "notBefore": "2023-05-03T00:00:00Z",
                "issuedBy": "test.test@hm.edu (EAB: Test)",
                "created": "2023-05-03T08:11:57.943448Z",
                "source": "ACME",
                "dbId": 1,
            }, {
                "id": 12346,
                "commonName": "test-0.hm.edu",
                "status": "Issued",
                "serial": "Test12345",
                "subjectAlternativeNames": ["test-0.hm.edu"],
                "expires": "2024-05-02T23:59:59Z",
                "notBefore": "2023-05-03T00:00:00Z",
                "issuedBy": "test.test@hm.edu (EAB: Test)",
                "created": "2023-05-03T08:11:57.943448Z",
                "source": "ACME",
                "dbId": 1,
            }],
        };
        cy.intercept("POST", "https://pki.api.hm.edu/portal.v1.SslService/ListActiveCertificates", (req) => {
            const domain = (req.body as { domain: string }).domain;
            req.alias = domain == "test-0.hm.edu" ? "getActive" : "getActive1";
            req.reply({ statusCode: 200, body: { certificates: active[domain] ?? [] } });
        });
        cy.visit("/domains");
        cy.wait(["@getSession", "@getDomains"]);
        cy.get("#new").should("be.visible");
        cy.get(".MuiDataGrid-overlay").should("not.exist");
        cy.get("[data-id=\"0\"] > [data-field=\"fqdn\"]").should("be.visible").and("contain", "test-0.hm.edu");
        cy.get("[data-id=\"0\"] > .MuiDataGrid-cell--textLeft > .MuiBox-root > :nth-child(3)").should("be.enabled");
        cy.get("[data-id=\"1\"] > .MuiDataGrid-cell--textLeft > .MuiBox-root > :nth-child(3)").should("not.be.enabled");
        cy.get("body").then(elem => {
            // Check that elem[0] fits in viewport
            cy.window().then(win => {
                expect(elem[0].getBoundingClientRect().bottom).to.be.within(0, win.innerHeight);
            });
        });
        cy.get("[data-id=\"0\"] > .MuiDataGrid-cell--textLeft > .MuiBox-root > :nth-child(2)").should("be.enabled");
        cy.get("[data-id=\"0\"] > .MuiDataGrid-cell--textLeft > .MuiBox-root > :nth-child(2)").click();
        cy.wait(["@getActive"]);
        cy.get("#toBeRevoked").should("be.visible").and("contain", "Serial: Test12345");
        cy.get("body").type("{esc}");
        cy.get("[data-id=\"2\"] > .MuiDataGrid-cell--textLeft > .MuiBox-root > :nth-child(2)").click();
        cy.wait(["@getActive1"]);
        cy.get("#toBeRevoked").should("not.exist");
    });
    it("domains loggedin error loading", () => {
        cy.viewport(1280, 1024);
        cy.login().as("getSession");
        cy.intercept("POST", "https://domain.api.hm.edu/portal.v1.DomainsService/ListDomains", {
            statusCode: 500,
            body: { code: "internal", message: "internal error" },
        }).as("getDomains");
        cy.visit("/domains");
        cy.wait(["@getSession", "@getDomains"]);
        cy.get(".MuiAlert-message").should("be.visible").and("contain", "Ein unerwarteter Fehler ist aufgetreten.");
        cy.get("#new").should("not.exist");
    });
});
