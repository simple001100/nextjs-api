import prisma from "@/lib/prisma";
import type { DataTypeEnum } from "@/generated/prisma/enums";

export type CreateColumnData = {
  tableId: string;
  name: string;
  key: string;
  dataType: DataTypeEnum;
  position: number;
  width?: number;
  isRequired?: boolean;
  isUnique?: boolean;
  isHidden?: boolean;
  defaultValue?: unknown;
};

export type UpdateColumnData = {
  name?: string;
  key?: string;
  dataType?: DataTypeEnum;
  position?: number;
  width?: number;
  isRequired?: boolean;
  isUnique?: boolean;
  isHidden?: boolean;
  defaultValue?: unknown;
};

export class ColumnRepository {
  async findById(id: string) {
    return prisma.column.findUnique({
      where: { id },
      include: { table: true },
    });
  }

  async findByTableId(tableId: string) {
    return prisma.column.findMany({
      where: { tableId },
      orderBy: { position: "asc" },
    });
  }

  async findByTableIdAndKey(tableId: string, key: string) {
    return prisma.column.findUnique({
      where: { tableId_key: { tableId, key } },
    });
  }

  async getMaxPosition(tableId: string): Promise<number> {
    const result = await prisma.column.aggregate({
      where: { tableId },
      _max: { position: true },
    });
    return result._max.position ?? -1;
  }

  async create(data: CreateColumnData) {
    return prisma.column.create({
      data: {
        tableId: data.tableId,
        name: data.name,
        key: data.key,
        dataType: data.dataType,
        position: data.position,
        width: data.width ?? 150,
        isRequired: data.isRequired ?? false,
        isUnique: data.isUnique ?? false,
        isHidden: data.isHidden ?? false,
        defaultValue: data.defaultValue ?? undefined,
      },
    });
  }

  async update(id: string, data: UpdateColumnData) {
    return prisma.column.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.key !== undefined && { key: data.key }),
        ...(data.dataType !== undefined && { dataType: data.dataType }),
        ...(data.position !== undefined && { position: data.position }),
        ...(data.width !== undefined && { width: data.width }),
        ...(data.isRequired !== undefined && { isRequired: data.isRequired }),
        ...(data.isUnique !== undefined && { isUnique: data.isUnique }),
        ...(data.isHidden !== undefined && { isHidden: data.isHidden }),
        ...(data.defaultValue !== undefined && { defaultValue: data.defaultValue as object }),
      },
    });
  }

  async deleteById(id: string) {
    return prisma.column.delete({
      where: { id },
    });
  }
}
