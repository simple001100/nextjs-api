import { z } from "zod";

export const tableIdParamsSchema = z.object({
  id: z.string().uuid("Invalid table id"),
});

export const tableIdRowIdParamsSchema = z.object({
  id: z.string().uuid("Invalid table id"),
  rowId: z.string().uuid("Invalid row id"),
});

/** Cells: object with column keys and values (validated in service by column types). */
const cellsRecordSchema = z
  .record(z.string().min(1), z.unknown())
  .optional()
  .default({});

export const createRowSchema = z.object({
  position: z.number().int().min(0).optional(),
  cells: cellsRecordSchema,
});

export const updateRowSchema = z
  .object({
    position: z.number().int().min(0),
    cells: z.record(z.string().min(1), z.unknown()),
  })
  .partial()
  .refine((data) => Object.keys(data ?? {}).length > 0, {
    message: "At least one field (position or cells) must be provided",
  });

export type CreateRowInput = z.infer<typeof createRowSchema>;
export type UpdateRowInput = z.infer<typeof updateRowSchema>;
