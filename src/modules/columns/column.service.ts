import { AppError } from "@/modules/common/errors";
import type { DataTypeEnum } from "@/generated/prisma/enums";
import { TableRepository } from "@/modules/tables/table.repository";
import {
  ColumnRepository,
  type CreateColumnData,
  type UpdateColumnData,
} from "./column.repository";

const DATA_TYPE_HINTS: Record<DataTypeEnum, string> = {
  string: "Строка текста",
  number: "Число",
  enum: "Перечисление",
  timestamp: "Дата и время (ISO 8601)",
  object: "JSON-объект",
  array: "JSON-массив",
};

export class ColumnService {
  constructor(
    private readonly repo: ColumnRepository,
    private readonly tableRepo: TableRepository,
  ) {}

  async create(data: CreateColumnData) {
    const table = await this.tableRepo.findById(data.tableId);
    if (!table) {
      throw new AppError({
        code: "TABLE_NOT_FOUND",
        message: "Table not found",
        statusCode: 404,
      });
    }

    const existingByKey = await this.repo.findByTableIdAndKey(
      data.tableId,
      data.key,
    );
    if (existingByKey) {
      throw new AppError({
        code: "COLUMN_KEY_ALREADY_EXISTS",
        message: `Column with key "${data.key}" already exists in this table`,
        statusCode: 409,
      });
    }

    const column = await this.repo.create(data);
    return this.toResponse(column);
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
    const columns = await this.repo.findByTableId(tableId);
    return columns.map((c) => this.toResponse(c));
  }

  async update(tableId: string, columnId: string, data: UpdateColumnData) {
    const column = await this.repo.findById(columnId);
    if (!column) {
      throw new AppError({
        code: "COLUMN_NOT_FOUND",
        message: "Column not found",
        statusCode: 404,
      });
    }

    if (column.tableId !== tableId) {
      throw new AppError({
        code: "COLUMN_NOT_FOUND",
        message: "Column not found",
        statusCode: 404,
      });
    }

    if (data.key !== undefined && data.key !== column.key) {
      const existingByKey = await this.repo.findByTableIdAndKey(
        tableId,
        data.key,
      );
      if (existingByKey) {
        throw new AppError({
          code: "COLUMN_KEY_ALREADY_EXISTS",
          message: `Column with key "${data.key}" already exists in this table`,
          statusCode: 409,
        });
      }
    }

    const updated = await this.repo.update(columnId, data);
    return this.toResponse(updated);
  }

  async delete(tableId: string, columnId: string) {
    const column = await this.repo.findById(columnId);
    if (!column) {
      throw new AppError({
        code: "COLUMN_NOT_FOUND",
        message: "Column not found",
        statusCode: 404,
      });
    }

    if (column.tableId !== tableId) {
      throw new AppError({
        code: "COLUMN_NOT_FOUND",
        message: "Column not found",
        statusCode: 404,
      });
    }

    await this.repo.deleteById(columnId);
    return { id: columnId };
  }

  private toResponse(column: {
    id: string;
    tableId: string;
    name: string;
    key: string;
    dataType: DataTypeEnum;
    position: number;
    width: number;
    isRequired: boolean;
    isUnique: boolean;
    isHidden: boolean;
    defaultValue: unknown;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: column.id,
      tableId: column.tableId,
      name: column.name,
      key: column.key,
      dataType: column.dataType,
      position: column.position,
      width: column.width,
      isRequired: column.isRequired,
      isUnique: column.isUnique,
      isHidden: column.isHidden,
      defaultValue: column.defaultValue,
      validationRules: DATA_TYPE_HINTS[column.dataType],
      createdAt: column.createdAt,
      updatedAt: column.updatedAt,
    };
  }
}
