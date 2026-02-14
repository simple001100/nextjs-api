import { z } from "zod";

export type ValidationErrorResponse = {
  error: {
    code: "VALIDATION_ERROR";
    message: string;
    details?: { issues: z.ZodIssue[] };
  };
};

export function zodErrorToResponse(error: z.ZodError): ValidationErrorResponse {
  const first = error.issues[0];
  const message = first?.message ?? "Validation failed";
  return {
    error: {
      code: "VALIDATION_ERROR",
      message,
      details: { issues: error.issues },
    },
  };
}
