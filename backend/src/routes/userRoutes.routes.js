import express from "express";
import { dataSource } from "../config/dataSource.js";
import { userTest, User, userSchema } from "../model/entities/userModel.js";
import { billSchema } from "../model/entities/billModel.js";
import jwt from "jsonwebtoken";
import multer from "multer";
import { PDFParse } from "pdf-parse";

const userRouter = express.Router();

// Recebe o PDF em memória, limita o tamanho e aceita somente arquivos PDF.
const uploadPdf = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const isPdf = file.mimetype === "application/pdf" || /\.pdf$/i.test(file.originalname);
    callback(isPdf ? null : new Error("Envie um arquivo PDF."), isPdf);
  },
});

// Converte erros do upload em respostas HTTP claras para a dashboard.
function processarUploadPdf(req, res, next) {
  uploadPdf.single("arquivo")(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "O PDF deve ter no máximo 10 MB." });
    }
    return res.status(400).json({ error: error.message || "Não foi possível receber o PDF." });
  });
}

function normalizarTexto(texto) {
  return texto.replace(/\s+/g, " ").trim();
}

function converterValorBrasileiro(valor) {
  const semSeparadorMilhar = valor.replace(/\./g, "").replace(",", ".");
  const numero = Number(semSeparadorMilhar);
  return Number.isFinite(numero) ? numero : null;
}

const mesesPorAbreviacao = {
  jan: "01",
  fev: "02",
  mar: "03",
  abr: "04",
  mai: "05",
  jun: "06",
  jul: "07",
  ago: "08",
  set: "09",
  out: "10",
  nov: "11",
  dez: "12",
};

function extrairDadosConta(texto) {
  const textoNormalizado = normalizarTexto(texto);
  const textoMinusculo = textoNormalizado.toLocaleLowerCase("pt-BR");
  // A Light apresenta a referência e o total no formato "FEV/2026 ... R$ 288,19".
  const resumoLight = textoMinusculo.match(
    /\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\/(20\d{2})\s+\d{2}\/\d{2}\/20\d{2}\s+r\$\s*([\d.]+,\d{2})/,
  );
  // Mantém padrões alternativos para contas de outras distribuidoras.
  const referencia = textoMinusculo.match(
    /(?:refer[eê]ncia|m[eê]s de refer[eê]ncia|compet[eê]ncia)[^\d]{0,15}(0?[1-9]|1[0-2])[\/.-](20\d{2})/,
  );
  const data = textoMinusculo.match(/\b(0?[1-9]|[12]\d|3[01])[\/.-](0?[1-9]|1[0-2])[\/.-](20\d{2})\b/);
  const mes = resumoLight
    ? `${resumoLight[2]}-${mesesPorAbreviacao[resumoLight[1]]}`
    : referencia
    ? `${referencia[2]}-${referencia[1].padStart(2, "0")}`
    : data
      ? `${data[3]}-${data[2].padStart(2, "0")}`
      : null;

  // Prioriza o total do resumo da Light para não capturar impostos ou débitos anteriores.
  const valorEncontrado = resumoLight || textoNormalizado.match(
    /(?:total\s+a\s+pagar|valor\s+a\s+pagar|valor\s+total|total\s+da\s+fatura)[^\dR$]{0,20}R?\$?\s*([\d.]+,\d{2})/i,
  );
  const valor = valorEncontrado ? converterValorBrasileiro(resumoLight ? resumoLight[3] : valorEncontrado[1]) : null;
  const bandeiraEncontrada = textoMinusculo.match(/bandeira(?:\s+tarif[aá]ria)?\s*[:\-]?\s*(verde|amarela|vermelha)/i);
  // Quando o PDF não informa a bandeira, a interface permite corrigir o valor padrão.
  const bandeira = bandeiraEncontrada ? bandeiraEncontrada[1].normalize("NFD").replace(/[\u0300-\u036f]/g, "") : "verde";

  return { mes, valor, bandeira };
}

function getAuthenticatedUserId(req, res) {
  if (!req.session.user?.id) {
    res.status(401).json({ error: "Faça login para acessar suas contas." });
    return null;
  }

  return req.session.user.id;
}

function requireAuthenticatedUser(req, res, next) {
  if (!getAuthenticatedUserId(req, res)) return;
  next();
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

// Extrai os dados do PDF sem salvar automaticamente: o usuário revisa antes de criar a conta.
userRouter.post("/contas/importar-pdf", requireAuthenticatedUser, processarUploadPdf, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Selecione um arquivo PDF." });

  const parser = new PDFParse({ data: req.file.buffer });
  try {
    const resultado = await parser.getText();
    if (!resultado.text?.trim()) {
      return res.status(422).json({ error: "Este PDF não contém texto selecionável para leitura." });
    }
    const dados = extrairDadosConta(resultado.text);
    return res.json({
      ...dados,
      camposPendentes: ["mes", "valor"].filter((campo) => dados[campo] === null),
    });
  } catch (error) {
    console.error("Falha ao ler conta em PDF:", error.message);
    return res.status(422).json({ error: "Não foi possível ler este PDF. Confira se ele contém texto selecionável." });
  } finally {
    await parser.destroy();
  }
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
