import { TableRepository, type CreateTableData } from "./table.repository";
import { AppError } from "@/modules/common/errors";

export class TableService {
  constructor(private readonly repo: TableRepository) {}

  async create(data: CreateTableData) {
    const existing = await this.repo.findByName(data.name);
    if (existing) {
      throw new AppError({
        code: "TABLE_ALREADY_EXISTS",
        message: "Table with this name already exists",
        statusCode: 409,
      });
    }

    const table = await this.repo.create(data);
    return {
      id: table.id,
      name: table.name,
      description: table.description,
      createdAt: table.createdAt,
      updatedAt: table.updatedAt,
      createdBy: table.createdBy,
    };
  }

  async list() {
    const tables = await this.repo.findAll();
    return tables.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      createdBy: t.createdBy,
      createdAt: t.createdAt,
    }));
  }

  async findById(id: string) {
    const table = await this.repo.findById(id);
    if (!table) {
      throw new AppError({
        code: "TABLE_NOT_FOUND",
        message: "Table not found",
        statusCode: 404,
      });
    }
    return {
      id: table.id,
      name: table.name,
      description: table.description,
      createdAt: table.createdAt,
      updatedAt: table.updatedAt,
      createdBy: table.createdBy,
    };
  }

  async deleteById(id: string) {
    const table = await this.repo.findById(id);
    if (!table) {
      throw new AppError({
        code: "TABLE_NOT_FOUND",
        message: "Table not found",
        statusCode: 404,
      });
    }

    await this.repo.deleteById(id);
    return { id };
  }
}
