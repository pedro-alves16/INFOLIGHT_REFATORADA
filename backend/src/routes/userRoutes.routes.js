import express from "express";
import { dataSource } from "../config/dataSource.js";
import { userTest, User, userSchema } from "../model/entities/userModel.js";
import { billSchema } from "../model/entities/billModel.js";
import jwt from "jsonwebtoken";

const userRouter = express.Router();

function getAuthenticatedUserId(req, res) {
  if (!req.session.user?.id) {
    res.status(401).json({ error: "Faça login para acessar suas contas." });
    return null;
  }

  return req.session.user.id;
}

//rota para criar usuario
userRouter.post("/users/create", async (req, res) => {
  try {
    if (!dataSource.isInitialized) {
      return res.status(503).json({
        error: "O serviço de cadastro está indisponível no momento.",
      });
    }

    const { userName, email, password } = req.body;
    if (
      typeof userName !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !userName.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({ error: "Preencha todos os campos." });
    }

    const userRepository = dataSource.getRepository(userSchema);
    const hasUser = await userRepository.findOneBy({ email: email.trim() });

    if (hasUser) {
      return res.status(409).json({
        error: "Este e-mail já está cadastrado. Faça login.",
      });
    }

    const user = userRepository.create({
      userName: userName.trim(),
      email: email.trim(),
      password,
    });
    const result = await userRepository.save(user);

    return res.status(201).json({
      id: result.id,
      userName: result.userName,
      email: result.email,
    });
  } catch (error) {
    console.error("Falha ao criar usuário:", error.message);
    return res.status(500).json({
      error: "Não foi possível concluir o cadastro. Tente novamente.",
    });
  }
});

// ALTERAÇÃO: removido o comentário antigo desta rota de login.
userRouter.post("/users/login", async (req, res) => {
  const userRepository = dataSource.getRepository(userSchema);

  const userCredentials = req.body;

  const userFromDatabase = await userRepository.findOneBy({
    email: userCredentials.email,
  });

  if (!userFromDatabase) {
    console.log(userFromDatabase);
    return res.json({ error: "usuário não cadastrado, crie sua conta!" });
  }

  if (!userFromDatabase) {
    return res.json({
      error: "Usuário não encontrado",
    });
  }

  if (userCredentials.password === userFromDatabase.password) {
    req.session.user = {
      id: userFromDatabase.id,
      nome: userFromDatabase.userName,
      email: userFromDatabase.email,
    };

    return res.status(200).json({
      userName: userFromDatabase.userName,
      canLoggin: true,
    });
  }

  return res.json({
    error: "Senha incorreta",
  });
});

userRouter.get("/contas", async (req, res) => {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const billRepository = dataSource.getRepository(billSchema);
  const contas = await billRepository.find({
    where: { userId },
    order: { mes: "DESC" },
  });

  res.json(contas);
});

userRouter.post("/contas", async (req, res) => {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const { mes, valor, bandeira } = req.body;
  const valorNumerico = Number(valor);
  const bandeirasPermitidas = ["verde", "amarela", "vermelha"];

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes) || !Number.isFinite(valorNumerico) || valorNumerico <= 0 || !bandeirasPermitidas.includes(bandeira)) {
    return res.status(400).json({ error: "Dados da conta inválidos." });
  }

  // ALTERAÇÃO: a conta agora é criada diretamente com todos os dados recebidos.
  // ALTERAÇÃO: deixou de existir a busca e atualização de uma conta do mesmo mês.
  // Armazena as informações da conta de luz no banco de dados.
  const billRepository = dataSource.getRepository(billSchema);
  const conta = billRepository.create({
    userId,
    mes,
    valor: valorNumerico,
    bandeira,
  });

  const contaSalva = await billRepository.save(conta);
  // ALTERAÇÃO: novas contas sempre retornam HTTP 201 (Created).
  res.status(201).json(contaSalva);
  // Fim da seção de armazenamento da conta de luz.
});

userRouter.put("/contas/:id", async (req, res) => {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const { mes, valor, bandeira } = req.body;
  const valorNumerico = Number(valor);
  const bandeirasPermitidas = ["verde", "amarela", "vermelha"];

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes) || !Number.isFinite(valorNumerico) || valorNumerico <= 0 || !bandeirasPermitidas.includes(bandeira)) {
    return res.status(400).json({ error: "Dados da conta inválidos." });
  }

  const billRepository = dataSource.getRepository(billSchema);
  const conta = await billRepository.findOneBy({ id: Number(req.params.id), userId });
  if (!conta) return res.status(404).json({ error: "Conta não encontrada." });

  billRepository.merge(conta, { mes, valor: valorNumerico, bandeira });
  const contaAtualizada = await billRepository.save(conta);
  res.json(contaAtualizada);
});

userRouter.delete("/contas/:id", async (req, res) => {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const billRepository = dataSource.getRepository(billSchema);
  const resultado = await billRepository.delete({ id: Number(req.params.id), userId });
  if (!resultado.affected) return res.status(404).json({ error: "Conta não encontrada." });

  res.status(204).send();
});

userRouter.put("/users/update", async (req, res) => {
  const usuarioAtualizado = {
    userName: req.body.userName,
    email: req.body.email,
  };
  const userRepository = dataSource.getRepository(userSchema);

  const user = await userRepository.findOneBy({ id: res.locals.user.id });

  userRepository.merge(user, usuarioAtualizado);

  const results = await userRepository.save(user);
  res.json({ message: "usuario atualizado!" });
});

userRouter.put("/users/password", async (req, res) => {
  const userRepository = dataSource.getRepository(userSchema);

  const senhas = {
    senhaAntiga: req.body.senhaAntiga,
    senhaNova: req.body.senhaNova,
  };

  const user = await userRepository.findOneBy({ id: res.locals.user.id });
  if (user.password === senhas.senhaAntiga) {
    userRepository.merge(user, { password: senhas.senhaNova });
    const results = await userRepository.save(user);
    res.json({
      message: "senha alterada com sucesso!",
    });
  } else {
    res.json({
      error: "senha não alterada, algo deu errado!",
    });
    return;
  }
});

userRouter.delete("/users/delete", async (req, res) => {
  const userRepository = dataSource.getRepository(userSchema);

  const userPass = req.body.senha;

  const user = await userRepository.findOneBy({ id: res.locals.user.id });

  if (!user) {
    return res.json({ error: "usuário não encontrado!" });
  }

  if (user.password === userPass) {
    await userRepository.delete(user.id);
    return res.json({ message: "usuario deletado!" });
  }

  return res.json({ error: "senha incorreta, tente novamente!" });
});
export default userRouter;
