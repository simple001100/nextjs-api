import { z } from "zod";
import {
  DataTypeEnum as DataTypeEnumConst,
  type DataTypeEnum,
} from "@/generated/prisma/enums";

const dataTypeValues = Object.values(DataTypeEnumConst) as [
  DataTypeEnum,
  ...DataTypeEnum[],
];

const dataTypeEnum = z.enum(dataTypeValues);

export const tableIdParamsSchema = z.object({
  id: z.string().min(1, "Table id is required"),
});

export const tableIdColumnIdParamsSchema = z.object({
  id: z.string().min(1, "Table id is required"),
  columnId: z.string().min(1, "Column id is required"),
});

export const createColumnSchema = z.object({
  name: z.string().min(1, "name is required").max(255).trim(),
  key: z.string().min(1, "key is required").max(100).trim(),
  dataType: dataTypeEnum,
  position: z.number().int().min(0),
  width: z.number().int().min(1).default(150),
  isRequired: z.boolean().default(false),
  isUnique: z.boolean().default(false),
  isHidden: z.boolean().default(false),
});

export const updateColumnSchema = z
  .object({
    name: z.string().min(1).max(255).trim(),
    key: z.string().min(1).max(100).trim(),
    dataType: dataTypeEnum,
    position: z.number().int().min(0),
    width: z.number().int().min(1),
    isRequired: z.boolean(),
    isUnique: z.boolean(),
    isHidden: z.boolean(),
    defaultValue: z.unknown(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type CreateColumnInput = z.infer<typeof createColumnSchema>;
export type UpdateColumnInput = z.infer<typeof updateColumnSchema>;
