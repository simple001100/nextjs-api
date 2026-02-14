import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/modules/common/errors";
import { zodErrorToResponse } from "@/modules/common/zodError";
import { ColumnService } from "@/modules/columns/column.service";
import { ColumnRepository } from "@/modules/columns/column.repository";
import {
  createColumnSchema,
  tableIdParamsSchema,
} from "@/modules/columns/column.schema";
import { TableRepository } from "@/modules/tables/table.repository";
import { RouteContext, withAuth } from "@/modules/auth/withAuth";
import { logger } from "@/lib/logger";

const columnService = new ColumnService(
  new ColumnRepository(),
  new TableRepository(),
);

async function createColumn(request: NextRequest, context?: RouteContext) {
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
    const parsed = createColumnSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(zodErrorToResponse(parsed.error), {
        status: 400,
      });
    }

    const result = await columnService.create({
      ...parsed.data,
      tableId,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    logger.error({ err: error }, "Create column error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

async function listColumns(_request: NextRequest, context?: RouteContext) {
  try {
    const params = await context?.params;
    const paramsParsed = tableIdParamsSchema.safeParse(params ?? {});

    if (!paramsParsed.success) {
      return NextResponse.json(zodErrorToResponse(paramsParsed.error), {
        status: 400,
      });
    }

    const columns = await columnService.listByTableId(paramsParsed.data.id);
    return NextResponse.json(columns, { status: 200 });
  } catch (error: unknown) {
    logger.error({ err: error }, "List columns error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export const GET = withAuth(listColumns);
export const POST = withAuth(createColumn);
