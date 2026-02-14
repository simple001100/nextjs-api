import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/modules/common/errors";
import { zodErrorToResponse } from "@/modules/common/zodError";
import { ColumnService } from "@/modules/columns/column.service";
import { ColumnRepository } from "@/modules/columns/column.repository";
import {
  tableIdColumnIdParamsSchema,
  updateColumnSchema,
} from "@/modules/columns/column.schema";
import { TableRepository } from "@/modules/tables/table.repository";
import { RouteContext, withAuth } from "@/modules/auth/withAuth";
import { logger } from "@/lib/logger";

const columnService = new ColumnService(
  new ColumnRepository(),
  new TableRepository(),
);

async function updateColumn(request: NextRequest, context?: RouteContext) {
  try {
    const params = await context?.params;
    const paramsParsed = tableIdColumnIdParamsSchema.safeParse(params ?? {});

    if (!paramsParsed.success) {
      return NextResponse.json(zodErrorToResponse(paramsParsed.error), {
        status: 400,
      });
    }

    const { id: tableId, columnId } = paramsParsed.data;
    const body = await request.json();
    const parsed = updateColumnSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(zodErrorToResponse(parsed.error), {
        status: 400,
      });
    }

    const result = await columnService.update(tableId, columnId, parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    logger.error({ err: error }, "Update column error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

async function deleteColumn(_request: NextRequest, context?: RouteContext) {
  try {
    const params = await context?.params;
    const paramsParsed = tableIdColumnIdParamsSchema.safeParse(params ?? {});

    if (!paramsParsed.success) {
      return NextResponse.json(zodErrorToResponse(paramsParsed.error), {
        status: 400,
      });
    }

    const { id: tableId, columnId } = paramsParsed.data;
    const result = await columnService.delete(tableId, columnId);
    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    logger.error({ err: error }, "Delete column error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export const PATCH = withAuth(updateColumn);
export const DELETE = withAuth(deleteColumn);
