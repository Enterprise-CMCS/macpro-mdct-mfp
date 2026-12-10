import { AnyObject, ReportRoute } from "types";
import { getAnswerFromField } from "./reports";

export const fillFinancialPage = (
  template: ReportRoute,
  fieldData: AnyObject
) => {
  const page = template.path.split("/").at(-1);
  switch (page) {
    case "general-information":
    case "fmap-percentages":
      {
        if ("form" in template) {
          const entries =
            template.form?.fields.flatMap((field) =>
              getAnswerFromField(field)
            ) ?? [];
          const newFields = Object.fromEntries(entries);
          return { ...newFields };
        }
      }
      return fieldData;
    default:
      return [];
  }
};
