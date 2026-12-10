import { FormField, FormLayoutElement } from "types";

export const getAnswerFromField = (field: FormField | FormLayoutElement) => {
  switch (field.type) {
    case "text":
    case "textarea":
      if ("validation" in field) {
        if (field.validation === "email") return [[field.id, "mock@mail.com"]];
        else if (field.validation === "url")
          return [[field.id, "https://www.test.com"]];
      }
      return [[field.id, "mock text"]];
    case "number":
      if (field?.props?.mask === "percentage") return [[field.id, 25]];
      return [[field.id, 1234]];
    case "date":
      return [[field.id, "02/02/2026"]];
    case "checkbox":
      const choices = field.props?.choices as { id: string; label: string }[];
      const choiceAnswer = [
        field.id,
        choices?.map((choice) => ({
          key: `${field.id}-${choice.id}`,
          value: choice.label,
        })),
      ];
      const choiceChildren: any[] = choices
        .filter((choice) => "children" in choice)
        .flatMap((choice) =>
          (choice.children as any[]).flatMap((child) =>
            getAnswerFromField(child as { id: string; type: string })
          )
        );
      return [choiceAnswer, ...choiceChildren];
    case "dynamic":
      return [
        [
          field.id,
          [{ id: crypto.randomUUID(), name: `mock ${field.props?.label}` }],
        ],
      ];
    case "radio":
      const choice = field.props?.choices?.[0] as { id: string; label: string };
      const children: any[] =
        "children" in choice
          ? (choice.children as []).flatMap((child) =>
              getAnswerFromField(child)
            )
          : [];
      return [
        [field.id, [{ key: `${field.id}-${choice.id}`, value: choice.label }]],
        ...children,
      ];
    default:
      return [];
  }
};

export const fillField = (fields: (FormField | FormLayoutElement)[]) => {
  const entries = fields.flatMap((field) => getAnswerFromField(field)) ?? [];
  return Object.fromEntries(entries);
};
