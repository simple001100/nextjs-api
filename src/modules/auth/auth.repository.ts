import "dotenv/config";
import prisma from "@/lib/prisma";

export class AuthRepository {
  async findUserByName(name: string) {
    return prisma.user.findUnique({
      where: { name },
    });
  }

  async createUser(name: string, passwordHash: string) {
    return prisma.user.create({
      data: {
        name,
        password: passwordHash,
      },
    });
  }
}
