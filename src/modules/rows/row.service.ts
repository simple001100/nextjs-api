import { AppError } from "@/modules/common/errors";
import type { DataTypeEnum } from "@/generated/prisma/enums";
import {
  validateCellValue,
  getEnumOptionsFromDefault,
  type ColumnConstraint,
} from "@/modules/cells/cell-validator";
import { TableRepository } from "@/modules/tables/table.repository";
import { ColumnRepository } from "@/modules/columns/column.repository";
import {
  RowRepository,
  type CreateRowData,
  type CreateCellData,
  type UpdateRowData,
} from "./row.repository";
import type { CreateRowInput, UpdateRowInput } from "./row.schema";

type ColumnWithMeta = {
  id: string;
  key: string;
  dataType: DataTypeEnum;
  isRequired: boolean;
  defaultValue: unknown;
};

export class RowService {
  constructor(
    private readonly repo: RowRepository,
    private readonly tableRepo: TableRepository,
    private readonly columnRepo: ColumnRepository,
  ) {}

  async create(tableId: string, input: CreateRowInput, createdBy?: string) {
    const table = await this.tableRepo.findById(tableId);
    if (!table) {
      throw new AppError({
        code: "TABLE_NOT_FOUND",
        message: "Table not found",
        statusCode: 404,
      });
    }

    const columns = await this.columnRepo.findByTableId(tableId);
    const position =
      input.position ?? (await this.repo.getMaxPosition(tableId)) + 1;

    const cellValues = this.validateAndResolveCells(
      columns as ColumnWithMeta[],
      input.cells ?? {},
      "create",
    );

    const row = await this.repo.create({
      tableId,
      position,
      createdBy: createdBy ?? null,
    });

    const cellPayloads: CreateCellData[] = columns.map((col) => ({
      tableId,
      rowId: row.id,
      columnId: col.id,
      value: cellValues[col.key] ?? col.defaultValue ?? null,
      updatedBy: createdBy ?? null,
    }));

    await this.repo.createCells(cellPayloads);

    const updated = await this.repo.findById(row.id);
    return this.toResponse(updated!);
  }

  async listByTableId(tableId: string) {
    const table = await this.tableRepo.findById(tableId);
    if (!table) {
      throw new AppError({
        code: "TABLE_NOT_FOUND",
        message: "Table not found",
        statusCode: 404,
      });
    }
    const rows = await this.repo.findByTableId(tableId);
    return rows.map((r) => this.toResponse(r));
  }

  async update(
    tableId: string,
    rowId: string,
    input: UpdateRowInput,
    updatedBy?: string,
  ) {
    const row = await this.repo.findByIdForTable(rowId, tableId);
    if (!row) {
      throw new AppError({
        code: "ROW_NOT_FOUND",
        message: "Row not found",
        statusCode: 404,
      });
    }

    const columns = await this.columnRepo.findByTableId(tableId);
    const columnsByKey = new Map(
      (columns as ColumnWithMeta[]).map((c) => [c.key, c]),
    );

    if (input.position !== undefined) {
      await this.repo.update(rowId, { position: input.position });
    }

    if (input.cells && Object.keys(input.cells).length > 0) {
      for (const [key, rawValue] of Object.entries(input.cells)) {
        const column = columnsByKey.get(key);
        if (!column) {
          throw new AppError({
            code: "VALIDATION_ERROR",
            message: `Unknown column key: ${key}`,
            statusCode: 400,
          });
        }
        const constraint: ColumnConstraint = {
          dataType: column.dataType,
          isRequired: column.isRequired,
          enumOptions: getEnumOptionsFromDefault(column.defaultValue),
        };
        const result = validateCellValue(rawValue, constraint);
        if (!result.ok) {
          throw new AppError({
            code: "VALIDATION_ERROR",
            message: `Cell "${key}": ${result.message}`,
            statusCode: 400,
          });
        }
        await this.repo.upsertCell(rowId, column.id, {
          tableId,
          value: result.value,
          updatedBy: updatedBy ?? null,
        });
      }
    }

    const updated = await this.repo.findById(rowId);
    return this.toResponse(updated!);
  }

  /**
   * Validates all cells for create flow and returns resolved values (including defaults).
   */
  private validateAndResolveCells(
    columns: ColumnWithMeta[],
    cells: Record<string, unknown>,
    _mode: "create",
  ): Record<string, unknown> {
    const resolved: Record<string, unknown> = {};
    for (const column of columns) {
      const raw = cells[column.key] ?? column.defaultValue ?? undefined;
      const constraint: ColumnConstraint = {
        dataType: column.dataType,
        isRequired: column.isRequired,
        enumOptions: getEnumOptionsFromDefault(column.defaultValue),
      };
      const result = validateCellValue(raw, constraint);
      if (!result.ok) {
        throw new AppError({
          code: "VALIDATION_ERROR",
          message: `Cell "${column.key}": ${result.message}`,
          statusCode: 400,
        });
      }
      resolved[column.key] = result.value;
    }
    return resolved;
  }

  private toResponse(row: {
    id: string;
    tableId: string;
    position: number;
    createdAt: Date;
    updatedAt: Date;
    createdBy: string | null;
    cells: Array<{
      id: string;
      columnId: string;
      value: unknown;
      version: number;
      column: { id: string; key: string; name: string; dataType: DataTypeEnum };
    }>;
  }) {
    const cellsByKey: Record<string, { value: unknown; version: number }> = {};
    for (const cell of row.cells) {
      cellsByKey[cell.column.key] = {
        value: cell.value,
        version: cell.version,
      };
    }
    return {
      id: row.id,
      tableId: row.tableId,
      position: row.position,
      cells: cellsByKey,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      createdBy: row.createdBy,
    };
  }
}
