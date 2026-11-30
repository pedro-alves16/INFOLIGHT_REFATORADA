import "reflect-metadata";
import dotenv from "dotenv";
import { dataSource } from "../config/dataSource.js";
import { userSchema } from "../model/entities/userModel.js";
import { billSchema } from "../model/entities/billModel.js";
import { apiCommunicationLogSchema } from "../model/entities/apiCommunicationLogModel.js";

dotenv.config();

await dataSource.initialize();

try {
  const userRepository = dataSource.getRepository(userSchema);
  const billRepository = dataSource.getRepository(billSchema);
  const logRepository = dataSource.getRepository(apiCommunicationLogSchema);

  let demoUser = await userRepository.findOneBy({ email: "demo@infolight.com" });

  if (!demoUser) {
    demoUser = userRepository.create({
      userName: "Usuario Demo",
      email: "demo@infolight.com",
      password: "demo123",
    });
    demoUser = await userRepository.save(demoUser);
  }

  await billRepository.delete({ userId: demoUser.id });

  const bills = [
    ["2026-01", 286.42, "verde"],
    ["2026-02", 302.18, "amarela"],
    ["2026-03", 278.96, "verde"],
    ["2026-04", 315.73, "vermelha"],
    ["2026-05", 294.55, "amarela"],
    ["2026-06", 331.20, "vermelha"],
  ].map(([mes, valor, bandeira]) =>
    billRepository.create({ userId: demoUser.id, mes, valor, bandeira }),
  );

  await billRepository.save(bills);

  await logRepository
    .createQueryBuilder()
    .delete()
    .where("endpoint IN (:...endpoints)", {
      endpoints: ["POST /contas", "PUT /contas/1", "DELETE /contas/1"],
    })
    .execute();

  await logRepository.save([
    logRepository.create({
      endpoint: "POST /contas",
      request: { mes: "2026-01", valor: 286.42, bandeira: "verde" },
      response: { id: 1, mes: "2026-01", valor: 286.42, bandeira: "verde" },
    }),
    logRepository.create({
      endpoint: "PUT /contas/1",
      request: { mes: "2026-01", valor: 290.00, bandeira: "amarela" },
      response: { id: 1, mes: "2026-01", valor: 290.00, bandeira: "amarela" },
    }),
    logRepository.create({
      endpoint: "DELETE /contas/1",
      request: { id: 1 },
      response: { affected: true },
    }),
  ]);

  console.log(`Dados falsos criados para o usuário ${demoUser.email}.`);
  console.log("Usuário de demonstração: demo@infolight.com");
  console.log("Senha de demonstração: demo123");
} finally {
  await dataSource.destroy();
}
