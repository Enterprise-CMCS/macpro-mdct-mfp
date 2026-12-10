import { Mock } from "vitest";
import { createBanner } from "./create";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { mockClient } from "aws-sdk-client-mock";
// types
import { APIGatewayProxyEvent, UserRoles } from "../../utils/types";
// utils
import { error } from "../../utils/constants/constants";
import { proxyEvent } from "../../utils/testing/proxyEvent";
import { StatusCodes } from "../../utils/responses/response-lib";
import { canWriteBanner } from "../../utils/auth/authorization";
import { authenticatedUser } from "../../utils/auth/authentication";

const dynamoClientMock = mockClient(DynamoDBDocumentClient);

vi.mock("../../utils/auth/authentication");
const mockedAuthenticateUser = vi.mocked(authenticatedUser);
mockedAuthenticateUser.mockResolvedValue({
  role: UserRoles.ADMIN,
  email: "admin@test.com",
  fullName: "admin user",
});

vi.mock("../../utils/auth/authorization", () => ({
  canWriteBanner: vi.fn().mockReturnValue(true),
}));

const testEvent: APIGatewayProxyEvent = {
  ...proxyEvent,
  body: `{"key":"mock-id","title":"test banner","description":"test description","link":"https://www.mocklink.com","startDate":1000,"endDate":2000}`,
  headers: { "cognito-identity-id": "test" },
};

const testInvalidEvent: APIGatewayProxyEvent = {
  ...proxyEvent,
  body: `{"key":"mock-id","title":"test banner","description":"test description","link":"https://www.mocklink.com","startDate":1000}`,
  headers: { "cognito-identity-id": "test" },
};

describe("Test createBanner API method", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("Test unauthorized banner creation throws 403 error", async () => {
    (canWriteBanner as Mock).mockReturnValueOnce(false);
    const res = await createBanner(testEvent, null);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(error.UNAUTHORIZED);
  });

  test("Test Successful Run of Banner Creation", async () => {
    const mockPut = vi.fn();
    dynamoClientMock.on(PutCommand).callsFake(mockPut);
    const res = await createBanner(testEvent, null);
    expect(res.statusCode).toBe(StatusCodes.Created);
    expect(res.body).toContain("test banner");
    expect(res.body).toContain("test description");
    expect(mockPut).toHaveBeenCalled();
  });

  test("Test invalid banner payload returns 400", async () => {
    const res = await createBanner(testInvalidEvent, null);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
  });
});
