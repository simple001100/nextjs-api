import { NextResponse, NextRequest } from "next/server";
import { toErrorResponse } from "@/modules/common/errors";
import { zodErrorToResponse } from "@/modules/common/zodError";
import { TableService } from "@/modules/tables/table.service";
import { TableRepository } from "@/modules/tables/table.repository";
import { ColumnService } from "@/modules/columns/column.service";
import { ColumnRepository } from "@/modules/columns/column.repository";
import { RowService } from "@/modules/rows/row.service";
import { RowRepository } from "@/modules/rows/row.repository";
import { tableIdParamsSchema } from "@/modules/tables/table.schema";
import { RouteContext, withAuth } from "@/modules/auth/withAuth";
import { logger } from "@/lib/logger";

const tableService = new TableService(new TableRepository());
const columnService = new ColumnService(
  new ColumnRepository(),
  new TableRepository(),
);
const rowService = new RowService(
  new RowRepository(),
  new TableRepository(),
  new ColumnRepository(),
);

async function getTable(request: NextRequest, context?: RouteContext) {
  try {
    const params = await context?.params;
    const paramsParsed = tableIdParamsSchema.safeParse(params ?? {});

    if (!paramsParsed.success) {
      return NextResponse.json(zodErrorToResponse(paramsParsed.error), {
        status: 400,
      });
    }

    const tableId = paramsParsed.data.id;
    const [table, columns, rows] = await Promise.all([
      tableService.findById(tableId),
      columnService.listByTableId(tableId),
      rowService.listByTableId(tableId),
    ]);

    return NextResponse.json(
      {
        ...table,
        columns,
        rows,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    logger.error({ err: error }, "Get table error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

async function deleteTable(_request: NextRequest, context?: RouteContext) {
  try {
    const params = await context?.params;
    const paramsParsed = tableIdParamsSchema.safeParse(params ?? {});

    if (!paramsParsed.success) {
      return NextResponse.json(zodErrorToResponse(paramsParsed.error), {
        status: 400,
      });
    }

    const result = await tableService.deleteById(paramsParsed.data.id);

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    logger.error({ err: error }, "Delete table error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export const GET = withAuth(getTable);
export const DELETE = withAuth(deleteTable);
