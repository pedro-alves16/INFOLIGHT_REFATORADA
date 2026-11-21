import { EntitySchema } from "typeorm";

export class ApiCommunicationLog {}

// Cada registro representa uma comunicação com a API.
export const apiCommunicationLogSchema = new EntitySchema({
  name: "ApiCommunicationLog",
  target: ApiCommunicationLog,
  tableName: "api_communication_logs",
  columns: {
    id: {
      primary: true,
      type: "int",
      generated: true,
    },
    // Rota acessada e método HTTP, por exemplo: "POST /users/login".
    endpoint: {
      type: "varchar",
      length: 255,
    },
    // JSON enviado pelo cliente na requisição.
    request: {
      type: "jsonb",
    },
    // JSON retornado pela aplicação como resposta.
    response: {
      type: "jsonb",
    },
  },
});
