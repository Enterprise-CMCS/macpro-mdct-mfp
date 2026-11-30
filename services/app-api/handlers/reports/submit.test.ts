import { Mock } from "vitest";
import { submitReport } from "./submit";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { mockClient } from "aws-sdk-client-mock";
// utils
import { proxyEvent } from "../../utils/testing/proxyEvent";
import { error } from "../../utils/constants/constants";
import {
  mockApiKey,
  mockDynamoData,
  mockDynamoDataWPCompleted,
  mockReportFieldData,
  mockReportJson,
} from "../../utils/testing/setupTest";
import {
  getReportFieldData,
  getReportFormTemplate,
  getReportMetadata,
  putReportFieldData,
  putReportMetadata,
} from "../../storage/reports";
import { authenticatedUser } from "../../utils/auth/authentication";
// types
import { APIGatewayProxyEvent, UserRoles } from "../../utils/types";
import { StatusCodes } from "../../utils/responses/response-lib";

mockClient(DynamoDBDocumentClient);

vi.mock("../../storage/reports", () => ({
  getReportFieldData: vi.fn(),
  getReportFormTemplate: vi.fn(),
  getReportMetadata: vi.fn(),
  putReportFieldData: vi.fn(),
  putReportMetadata: vi.fn(),
}));

vi.mock("../../utils/auth/authentication");
const mockedAuthenticateUser = vi.mocked(authenticatedUser);
mockedAuthenticateUser.mockResolvedValue({
  role: UserRoles.STATE_USER,
  state: "NJ",
  email: "state@test.com",
  fullName: "state user",
});

vi.mock("../../utils/auth/authorization", () => ({
  canWriteState: vi.fn().mockReturnValue(true),
}));

const testSubmitEvent: APIGatewayProxyEvent = {
  ...proxyEvent,
  headers: { "cognito-identity-id": "test", "x-api-key": mockApiKey },
  pathParameters: {
    reportType: "WP",
    state: "NJ",
    id: "mock-report-id",
  },
};

describe("Test submitReport API method", () => {
  test("Test Report not found in DynamoDB", async () => {
    (getReportMetadata as Mock).mockResolvedValue(undefined);
    const res = await submitReport(testSubmitEvent, null);
    expect(res.statusCode).toBe(StatusCodes.NotFound);
  });

  test("Test Successful Report Submittal", async () => {
    (getReportMetadata as Mock).mockResolvedValue(mockDynamoDataWPCompleted);
    (getReportFormTemplate as Mock).mockResolvedValue(mockReportJson);
    (getReportFieldData as Mock).mockResolvedValue(mockReportFieldData);

    const res = await submitReport(testSubmitEvent, null);
    const body = JSON.parse(res.body!);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(body.lastAlteredBy).toContain("Thelonious States");
    expect(body.submissionName).toContain("testProgram");
    expect(body.isComplete).toStrictEqual(true);
    expect(body.status).toStrictEqual("Submitted");
    expect(body.submittedBy).toStrictEqual("Thelonious States");
    expect(body.submittedOnDate).toBeTruthy();
    expect(body.locked).toBe(true);
    expect(putReportMetadata).toHaveBeenCalled();
    expect(putReportFieldData).toHaveBeenCalled();
  });

  test("Test WP reports get locked and have submission count updated.", async () => {
    (getReportMetadata as Mock).mockResolvedValue(mockDynamoDataWPCompleted);
    (getReportFormTemplate as Mock).mockResolvedValue(mockReportJson);
    (getReportFieldData as Mock).mockResolvedValue(mockReportFieldData);

    const res = await submitReport(testSubmitEvent, null);
    const body = JSON.parse(res.body!);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(body.lastAlteredBy).toContain("Thelonious States");
    expect(body.submissionName).toContain("testProgram");
    expect(body.isComplete).toStrictEqual(true);
    expect(body.status).toStrictEqual("Submitted");
    expect(body.submittedBy).toStrictEqual("Thelonious States");
    expect(body.submittedOnDate).toBeTruthy();
    expect(body.locked).toBe(true);
    expect(body.submissionCount).toBe(1);
  });

  test("Test report submittal fails if incomplete.", async () => {
    (getReportMetadata as Mock).mockResolvedValue(mockDynamoData);

    const res = await submitReport(testSubmitEvent, null);
    const body = JSON.parse(res.body!);

    expect(res.statusCode).toBe(StatusCodes.Conflict);
    expect(body).toStrictEqual(error.REPORT_INCOMPLETE);
  });

  test("Test reportKeys not provided throws 400 error", async () => {
    const noKeyEvent: APIGatewayProxyEvent = {
      ...testSubmitEvent,
      pathParameters: {},
    };
    const res = await submitReport(noKeyEvent, null);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(error.NO_KEY);
  });

  test("Test reportKeys empty throws 400 error", async () => {
    const noKeyEvent: APIGatewayProxyEvent = {
      ...testSubmitEvent,
      pathParameters: { state: "", id: "" },
    };
    const res = await submitReport(noKeyEvent, null);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(error.NO_KEY);
  });
});
