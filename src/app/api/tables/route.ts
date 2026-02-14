import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/modules/common/errors";
import { zodErrorToResponse } from "@/modules/common/zodError";
import { TableService } from "@/modules/tables/table.service";
import { TableRepository } from "@/modules/tables/table.repository";
import { createTableSchema } from "@/modules/tables/table.schema";
import { RouteContext, withAuth } from "@/modules/auth/withAuth";
import { logger } from "@/lib/logger";

const tableService = new TableService(new TableRepository());

async function listTables(_request: NextRequest, context?: RouteContext) {
  try {
    const tables = await tableService.list();
    return NextResponse.json({ tables });
  } catch (error: unknown) {
    logger.error({ err: error }, "List tables error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

async function createTable(request: NextRequest, context?: RouteContext) {
  try {
    const body = await request.json();
    const parsed = createTableSchema.safeParse(body ?? {});

    if (!parsed.success) {
      return NextResponse.json(zodErrorToResponse(parsed.error), {
        status: 400,
      });
    }

    const createdBy = context?.auth.userId ?? null;
    const result = await tableService.create({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      createdBy,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    logger.error({ err: error }, "Create table error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export const GET = withAuth(listTables);
export const POST = withAuth(createTable);
