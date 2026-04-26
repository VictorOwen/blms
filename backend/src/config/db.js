import { Sequelize } from "sequelize";
import { env } from "./env.js";

export const sequelize = env.db.dialect === "sqlite"
  ? new Sequelize({
      dialect: "sqlite",
      storage: env.db.storage,
      logging: env.db.logging ? console.log : false,
      define: { underscored: true, timestamps: true },
    })
  : new Sequelize(env.db.name, env.db.user, env.db.password, {
      host: env.db.host,
      port: env.db.port,
      dialect: "postgres",
      logging: env.db.logging ? console.log : false,
      define: { underscored: true, timestamps: true },
    });

export async function connectDb() {
  await sequelize.authenticate();
  if (env.nodeEnv === "development") {
    await sequelize.sync({ alter: true });
  }
}
