import typeorm from "typeorm";
import { userSchema } from "../model/entities/userModel.js";
import { billSchema } from "../model/entities/billModel.js";
import { apiCommunicationLogSchema } from "../model/entities/apiCommunicationLogModel.js";
import dotenv from "dotenv";

dotenv.config();

const dataSource = new typeorm.DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  synchronize: true,
  ssl: {
    rejectUnauthorized: false,
  },
  // Com synchronize ativo, esta entidade também é criada/atualizada no banco.
  entities: [userSchema, billSchema, apiCommunicationLogSchema],
});

export { dataSource };
