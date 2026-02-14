import { z } from "zod";

export const createTableSchema = z.object({
  name: z.string().min(1, "name is required").max(255).trim(),
  description: z.string().max(10000).trim().nullish(),
});

export const tableIdParamsSchema = z.object({
  id: z.string().min(1, "Table id is required"),
});

export type CreateTableInput = z.infer<typeof createTableSchema>;
