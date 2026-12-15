import { expect, test } from "@playwright/test";
import { stateAbbreviation } from "../../utils/consts";
import {
  buildForgedJwt,
  makeAuthenticatedRawRequest,
} from "../../utils/requests";

const ownState = stateAbbreviation.toUpperCase();
const otherState = ownState === "PR" ? "SC" : "PR";

function reportsUrl(state: string): string {
  if (!process.env.API_URL) {
    throw new Error("Missing API_URL for JWT authorization test");
  }
  return `${process.env.API_URL}/reports/WP/${state}`;
}

test.describe("Authentic JWT", () => {
  test("state user can read their own reports", async () => {
    const response = await makeAuthenticatedRawRequest(
      "GET",
      reportsUrl(ownState),
      undefined,
      "STATE"
    );
    expect(response.status).toBe(200);
  });
});

test.describe("Forged JWT", () => {
  test("state user cannot claim an admin role", async () => {
    const response = await makeAuthenticatedRawRequest(
      "GET",
      reportsUrl(ownState),
      undefined,
      "STATE",
      buildForgedJwt()
    );
    expect(response.status).toBe(401);
  });
});

test.describe("Cross-state access", () => {
  test("state user cannot read another state's reports", async () => {
    const response = await makeAuthenticatedRawRequest(
      "GET",
      reportsUrl(otherState),
      undefined,
      "STATE"
    );
    expect(response.status).toBe(403);
  });
});
