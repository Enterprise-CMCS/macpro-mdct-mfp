import { fillField, getAnswerFromField } from "./reports";
import {
  mockDynamicFieldId,
  mockStandardReportPageJson,
} from "utils/testing/mockForm";

describe("Test dev report functions", () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, "crypto", {
      value: {
        randomUUID: vi.fn(() => mockDynamicFieldId),
      },
    });
  });
  test("fillField", () => {
    const entries = fillField(mockStandardReportPageJson.form.fields);
    expect(entries).toEqual({
      "mock-text-field": "mock text",
      "mock-date-field": "02/02/2026",
      "mock-number-field": 1234,
    });
  });
  test("getAnswerFromField", () => {
    const fields = [
      {
        id: "mock-checkbox",
        type: "checkbox",
        props: {
          choices: [
            {
              id: "check-1",
              label: "checkbox 1",
              children: [{ id: "mock-child-textbox", type: "text" }],
            },
          ],
        },
        validation: "",
        answer: [
          [
            "mock-checkbox",
            [{ key: "mock-checkbox-check-1", value: "checkbox 1" }],
          ],
          ["mock-child-textbox", "mock text"],
        ],
      },
      {
        id: "mock-dynamic",
        type: "dynamic",
        props: {
          label: "dynamic 1",
        },
        validation: "",
        answer: [
          [
            "mock-dynamic",
            [
              {
                id: mockDynamicFieldId,
                name: "mock dynamic 1",
              },
            ],
          ],
        ],
      },
      {
        id: "mock-url",
        type: "text",
        props: {
          label: "url 1",
        },
        validation: "url",
        answer: [["mock-url", "https://www.test.com"]],
      },
      {
        id: "mock-radio",
        type: "radio",
        props: {
          choices: [
            {
              id: "radio-1",
              label: "radio 1",
              children: [{ id: "mock-child-textbox", type: "text" }],
            },
          ],
        },
        validation: "",
        answer: [
          ["mock-radio", [{ key: "mock-radio-radio-1", value: "radio 1" }]],
          ["mock-child-textbox", "mock text"],
        ],
      },
      {
        id: "mock-bad-type",
        type: "fake",
        answer: [],
      },
    ];

    for (const field of fields) {
      const answers = getAnswerFromField(field);
      expect(answers).toEqual(field.answer);
    }
  });
});
