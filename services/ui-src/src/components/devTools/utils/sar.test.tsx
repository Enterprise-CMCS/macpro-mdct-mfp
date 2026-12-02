import {
  mockDynamicFieldId,
  mockStandardReportPageJson,
} from "utils/testing/mockForm";
import { mockReportFieldData } from "utils/testing/mockReport";
import { fillSARPage } from "./sar";

describe("Test dev sar functions", () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, "crypto", {
      value: {
        randomUUID: vi.fn(() => mockDynamicFieldId),
      },
    });
  });
  test("Test fillSARPage", () => {
    const newFieldData = fillSARPage(mockStandardReportPageJson, {});
    expect(newFieldData).toEqual({
      "mock-text-field": "mock text",
      "mock-date-field": "02/02/2026",
      "mock-number-field": 1234,
    });
  });
  test("Test fillSARPage returns original fieldData if no form", () => {
    const newFieldData = fillSARPage(
      {
        name: "mock-name",
        path: "mock-path",
      },
      {}
    );
    expect(newFieldData).toEqual({});
  });
  test("Test fillSARPage for initiative", () => {
    const newFieldData = fillSARPage(
      {
        name: "mock-init",
        path: "state-or-territory-specific-initiatives",
        overlayForm: {
          fields: [
            {
              id: "overlay-1",
              type: "text",
            },
          ],
        },
        modalForm: {
          fields: [
            {
              id: "initiative_wpTopic",
              props: {
                choices: [{ id: "mock-topic-1", label: "mock topic 1*" }],
              },
            },
          ],
        },
      } as any,
      mockReportFieldData
    );

    expect(newFieldData).toEqual({
      initiative: [
        {
          id: "mock-initiative-id",
          name: "mock-name",
          type: "initiative",
          mockObjectiveProgress: [
            {
              id: "mock-objective-1",
              objectiveProgress_description: "2",
              objectiveProgress_objectiveName: "mock-objective-name-1",
              objectiveProgress_targets: "3",
              objectiveTargets_projections_2024Q1: "1",
            },
            {
              id: "mock-objective-2",
              objectiveProgress_description: "0",
              objectiveProgress_objectiveName: "mock-objective-name-2",
              objectiveProgress_targets: "9",
              objectiveTargets_projections_2024Q1: "8",
            },
          ],
          "overlay-1": "mock text",
        },
      ],
    });
  });
});
