import { z } from "zod";
import type { DataTypeEnum } from "@/generated/prisma/enums";

export type ColumnConstraint = {
  dataType: DataTypeEnum;
  isRequired: boolean;
  enumOptions?: string[];
};

export type ValidateCellResult =
  | { ok: true; value: unknown }
  | { ok: false; message: string };

function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  if (!first) return "Validation failed";
  if (first.message && typeof first.message === "string") return first.message;
  if (first.code === "invalid_type")
    return `Expected ${first.expected}, received ${first.input}`;
  return "Invalid value";
}

function getCellSchema(column: ColumnConstraint): z.ZodType<unknown> {
  const { dataType, isRequired, enumOptions } = column;

  let base: z.ZodType<unknown>;

  switch (dataType) {
    case "string":
      base = z.string();
      break;

    case "number":
      base = z.union([
        z.number().finite(),
        z.string().transform((s) => {
          const n = Number(s);
          if (Number.isNaN(n)) throw new Error("Expected number");
          return n;
        }),
      ]);
      break;

    case "enum": {
      if (enumOptions && enumOptions.length > 0) {
        base = z.enum(enumOptions as [string, ...string[]], {
          error: (issue) => ({
            message: `Value must be one of: ${enumOptions.join(", ")}`,
          }),
        });
      } else {
        base = z.string();
      }
      break;
    }

    case "timestamp":
      base = z
        .union([
          z.iso.datetime({ offset: true }),
          z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}/, "Expected ISO 8601 date string"),
          z.number(),
          z.date(),
        ])
        .transform((v) => new Date(v).toISOString());
      break;

    case "object":
      base = z
        .record(z.string(), z.unknown())
        .refine(
          (v) => v !== null && typeof v === "object" && !Array.isArray(v),
          {
            message: "Expected JSON object",
          },
        );
      break;

    case "array":
      base = z.array(z.unknown());
      break;

    default:
      base = z.unknown();
  }

  const empty = (v: unknown) =>
    v === undefined || v === null || (typeof v === "string" && v.trim() === "");

  return z.preprocess(
    (raw) => {
      if (empty(raw)) return isRequired ? raw : null;
      return raw;
    },
    isRequired
      ? base.refine((v) => v !== null && v !== undefined && v !== "", {
          message: "Value is required",
        })
      : z.nullable(base),
  ) as z.ZodType<unknown>;
}

export function validateCellValue(
  raw: unknown,
  column: ColumnConstraint,
): ValidateCellResult {
  const schema = getCellSchema(column);
  const result = schema.safeParse(raw);

  if (result.success) {
    return { ok: true, value: result.data };
  }
  return {
    ok: false,
    message: formatZodError(result.error),
  };
}

export function getEnumOptionsFromDefault(
  defaultValue: unknown,
): string[] | undefined {
  if (Array.isArray(defaultValue)) {
    const options = defaultValue.filter(
      (v): v is string => typeof v === "string",
    );
    if (options.length > 0) return options;
  }
  return undefined;
}
