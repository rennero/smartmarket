import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function parseDatabaseConfig() {
  const fallback = {
    host: "127.0.0.1",
    port: 3306,
    user: "root",
    password: "",
    database: "smartmart_db",
  };

  const rawUrl = process.env.DATABASE_URL?.trim();
  if (!rawUrl) {
    return fallback;
  }

  try {
    const parsed = new URL(rawUrl);
    const parsedPort = parsed.port ? Number(parsed.port) : 3306;
    const dbName = parsed.pathname.replace(/^\/+/, "").trim();

    return {
      host: parsed.hostname || fallback.host,
      port: Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : fallback.port,
      user: parsed.username ? decodeURIComponent(parsed.username) : fallback.user,
      password: parsed.password ? decodeURIComponent(parsed.password) : "",
      database: dbName || fallback.database,
    };
  } catch {
    return fallback;
  }
}

function createPrismaClient(): PrismaClient {
  const db = parseDatabaseConfig();
  const adapter = new PrismaMariaDb({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    database: db.database,
    connectionLimit: 15,
    connectTimeout: 5000,
    acquireTimeout: 6000,
    idleTimeout: 60,
    allowPublicKeyRetrieval: true,
  });

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
