import { Mock } from "vitest";
import handlerLib from "./handler-lib";
import { proxyEvent } from "../utils/testing/proxyEvent";
import * as logger from "../utils/debugging/debug-lib";
import { ok, StatusCodes } from "../utils/responses/response-lib";
import { authenticatedUser } from "../utils/auth/authentication";
import { UserRoles } from "../utils/types";
import { StateAbbr } from "../utils/constants/constants";

vi.mock("../utils/debugging/debug-lib", () => ({
  init: vi.fn(),
  debug: vi.fn(),
  error: vi.fn(),
  flush: vi.fn(),
}));

const mockUser = {
  role: UserRoles.STATE_USER,
  state: "CO" as StateAbbr,
  email: "state@test.com",
  fullName: "state user",
};

vi.mock("../utils/auth/authentication");
const mockedAuthenticateUser = vi.mocked(authenticatedUser);

describe("Test Lambda Handler Lib", () => {
  test("Test successful authorized lambda workflow", async () => {
    (authenticatedUser as Mock).mockResolvedValue(mockUser);
    const testFunc = vi.fn().mockReturnValue(ok("test"));
    const handler = handlerLib(testFunc);

    const res = await handler(proxyEvent, null);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toContain("test");
    expect(logger.init).toHaveBeenCalled();
    expect(logger.debug).toHaveBeenCalledWith(
      "API event: %O",
      expect.objectContaining({
        body: proxyEvent.body,
        pathParameters: proxyEvent.pathParameters,
        queryStringParameters: proxyEvent.queryStringParameters,
      })
    );
    expect(logger.flush).toHaveBeenCalled();
    expect(mockedAuthenticateUser).toHaveBeenCalled();
    expect(testFunc).toHaveBeenCalledWith(proxyEvent, mockUser, null);
  });

  test("Test unsuccessful authorization lambda workflow", async () => {
    const testFunc = vi.fn();
    const handler = handlerLib(testFunc);

    (authenticatedUser as Mock).mockResolvedValue(undefined);
    const res = await handler(proxyEvent, null);

    expect(res.statusCode).toBe(StatusCodes.Unauthenticated);
    expect(res.body).toMatch("User is not authorized to access this resource.");
  });

  test("Test Errored lambda workflow", async () => {
    (authenticatedUser as Mock).mockResolvedValue(mockUser);
    const err = new Error("Test Error");
    const testFunc = vi.fn().mockImplementation(() => {
      throw err;
    });
    const handler = handlerLib(testFunc);

    const res = await handler(proxyEvent, null);

    expect(testFunc).toHaveBeenCalledWith(proxyEvent, mockUser, null);
    expect(logger.error).toHaveBeenCalledWith("Error: %O", err);
    expect(logger.flush).toHaveBeenCalled();
    expect(res.statusCode).toBe(StatusCodes.InternalServerError);
    expect(res.body).toStrictEqual(JSON.stringify({ error: "Test Error" }));
    expect(mockedAuthenticateUser).toHaveBeenCalled();
    expect(testFunc).toHaveBeenCalledWith(proxyEvent, mockUser, null);
  });
});
