// Shared boot used by the integration tests. Forces an in-memory SQLite
// regardless of what dev .env says, then loads the model graph.
process.env.DB_DIALECT = "sqlite";
process.env.DB_STORAGE = ":memory:";
process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-secret";

const { sequelize } = await import("../config/db.js");
await import("../models/index.js");

export async function resetDb() {
  await sequelize.sync({ force: true });
}

export { sequelize };
