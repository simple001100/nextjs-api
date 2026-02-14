import prisma from "@/lib/prisma";

export type CreateTableData = {
  name: string;
  description?: string | null;
  createdBy?: string | null;
};

export class TableRepository {
  async findByName(name: string) {
    return prisma.table.findUnique({
      where: { name },
    });
  }

  async findById(id: string) {
    return prisma.table.findUnique({
      where: { id },
    });
  }

  async findAll() {
    return prisma.table.findMany({
      select: {
        id: true,
        name: true,
        description: true,
        createdBy: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async create(data: CreateTableData) {
    return prisma.table.create({
      data: {
        name: data.name,
        description: data.description ?? undefined,
        createdBy: data.createdBy ?? undefined,
      },
    });
  }

  async deleteById(id: string) {
    return prisma.table.delete({
      where: { id },
    });
  }
}
