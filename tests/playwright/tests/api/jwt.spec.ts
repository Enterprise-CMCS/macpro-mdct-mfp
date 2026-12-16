import { expect, test } from "@playwright/test";
import {
  buildForgedJwt,
  getStateUserState,
  makeAuthenticatedRawRequest,
} from "../../utils/requests";

test.use({ trace: "off" });

function reportsUrl(state: string): string {
  if (!process.env.API_URL) {
    throw new Error("Missing API_URL for JWT authorization test");
  }
  return `${process.env.API_URL}/reports/WP/${state}`;
}

test.describe("Authentic JWT", () => {
  test("should allow state user to read their own reports", async () => {
    const response = await makeAuthenticatedRawRequest(
      "GET",
      reportsUrl(getStateUserState()),
      undefined,
      "STATE"
    );
    expect(response.status).toBe(200);
  });
});

test.describe("Forged JWT", () => {
  test("should not allow state user to claim an admin role", async () => {
    const response = await makeAuthenticatedRawRequest(
      "GET",
      reportsUrl(getStateUserState()),
      undefined,
      "STATE",
      buildForgedJwt()
    );
    expect(response.status).toBe(401);
  });
});

test.describe("Cross-state access", () => {
  test("should not allow state user to read another state's reports", async () => {
    const ownState = getStateUserState();
    const otherState = ownState === "PR" ? "SC" : "PR";
    const response = await makeAuthenticatedRawRequest(
      "GET",
      reportsUrl(otherState),
      undefined,
      "STATE"
    );
    expect(response.status).toBe(403);
    expect(response.rawText).toBe(
      JSON.stringify("User is not authorized to access this resource.")
    );
  });
});
