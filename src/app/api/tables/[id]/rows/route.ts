import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/modules/common/errors";
import { zodErrorToResponse } from "@/modules/common/zodError";
import { RowService } from "@/modules/rows/row.service";
import { RowRepository } from "@/modules/rows/row.repository";
import {
  createRowSchema,
  tableIdParamsSchema,
} from "@/modules/rows/row.schema";
import { TableRepository } from "@/modules/tables/table.repository";
import { ColumnRepository } from "@/modules/columns/column.repository";
import { RouteContext, withAuth } from "@/modules/auth/withAuth";
import { logger } from "@/lib/logger";

const rowService = new RowService(
  new RowRepository(),
  new TableRepository(),
  new ColumnRepository(),
);

async function listRows(_request: NextRequest, context?: RouteContext) {
  try {
    const params = await context?.params;
    const paramsParsed = tableIdParamsSchema.safeParse(params ?? {});

    if (!paramsParsed.success) {
      return NextResponse.json(zodErrorToResponse(paramsParsed.error), {
        status: 400,
      });
    }

    const rows = await rowService.listByTableId(paramsParsed.data.id);
    return NextResponse.json(rows, { status: 200 });
  } catch (error: unknown) {
    logger.error({ err: error }, "List rows error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

async function createRow(request: NextRequest, context?: RouteContext) {
  try {
    const params = await context?.params;
    const paramsParsed = tableIdParamsSchema.safeParse(params ?? {});

    if (!paramsParsed.success) {
      return NextResponse.json(zodErrorToResponse(paramsParsed.error), {
        status: 400,
      });
    }

    const tableId = paramsParsed.data.id;
    const body = await request.json();
    const parsed = createRowSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(zodErrorToResponse(parsed.error), {
        status: 400,
      });
    }

    const userId = context?.auth?.userId;
    const result = await rowService.create(tableId, parsed.data, userId);
    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    logger.error({ err: error }, "Create row error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export const GET = withAuth(listRows);
export const POST = withAuth(createRow);
