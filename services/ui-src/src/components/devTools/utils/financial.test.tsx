import {
  mockDynamicFieldId,
  mockStandardReportPageJson,
} from "utils/testing/mockForm";
import { fillFinancialPage } from "./financial";

describe("Test dev financial functions", () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, "crypto", {
      value: {
        randomUUID: vi.fn(() => mockDynamicFieldId),
      },
    });
  });
  test("Test fillFinancialPage", () => {
    const newFieldData = fillFinancialPage(
      { ...mockStandardReportPageJson, path: "general-information" },
      {}
    );
    expect(newFieldData).toEqual({
      "mock-text-field": "mock text",
      "mock-date-field": "02/02/2026",
      "mock-number-field": 1234,
    });
  });
  test("Test fillFinancialPage returns original fieldData if no form", () => {
    const newFieldData = fillFinancialPage(
      {
        name: "mock-name",
        path: "mock-path",
      },
      {}
    );
    expect(newFieldData).toEqual([]);
  });
});
