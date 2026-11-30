const dialogConta = document.getElementById("dialogConta");
const formConta = document.getElementById("formConta");
const tabelaConsumos = document.getElementById("tabelaConsumos");
const tabelaVazia = document.getElementById("tabelaVazia");
const paginacaoContas = document.getElementById("paginacaoContas");
const paginaAnterior = document.getElementById("paginaAnterior");
const paginaProxima = document.getElementById("paginaProxima");
const indicadorPagina = document.getElementById("indicadorPagina");
const anoAnterior = document.getElementById("anoAnterior");
const anoProximo = document.getElementById("anoProximo");
const anoSelecionado = document.getElementById("anoSelecionado");
const tituloRegistros = document.getElementById("tituloRegistros");
const dialogEyebrow = document.getElementById("dialogEyebrow");
const dialogTitulo = document.getElementById("dialogTitulo");
const botaoSalvarConta = document.getElementById("botaoSalvarConta");
const arquivoContaPdf = document.getElementById("arquivoContaPdf");
const statusImportacaoPdf = document.getElementById("statusImportacaoPdf");
const contas = [];
let contaEmEdicaoId = null;

// Cada ano possui no máximo 12 meses e a tabela continua paginada em blocos de 4.
const contasPorPagina = 4;
let paginaAtual = 1;
let anoAtual = new Date().getFullYear();

const nomesBandeiras = { verde: "Verde", amarela: "Amarela", vermelha: "Vermelha" };
const coresBandeiras = {
  verde: "rgba(44, 155, 107, 0.78)",
  amarela: "rgba(232, 177, 43, 0.82)",
  vermelha: "rgba(218, 79, 65, 0.82)",
};
const formatarValor = (valor) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
const formatarMes = (mes) => new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date(`${mes}-01T00:00:00`));
const obterAnosDisponiveis = () => [...new Set(contas.map((conta) => Number(conta.mes.slice(0, 4))))].sort((a, b) => a - b);

// Seleciona os quatro registros da página atual.
function renderizarTabela() {
  const contasDoAno = contas.filter((conta) => Number(conta.mes.slice(0, 4)) === anoAtual);
  const ordenadas = [...contasDoAno].sort((a, b) => b.mes.localeCompare(a.mes)).slice(0, 12);
  const totalPaginas = Math.max(1, Math.ceil(ordenadas.length / contasPorPagina));
  paginaAtual = Math.min(paginaAtual, totalPaginas);
  const inicio = (paginaAtual - 1) * contasPorPagina;
  const contasDaPagina = ordenadas.slice(inicio, inicio + contasPorPagina);
  tabelaConsumos.innerHTML = contasDaPagina.map((conta) => `
    <tr><th scope="row">${formatarMes(conta.mes)}</th><td>${formatarValor(conta.valor)}</td><td><span class="bandeira bandeira-${conta.bandeira}">${nomesBandeiras[conta.bandeira]}</span></td><td><div class="acoes-conta"><button class="botao-acao-conta botao-editar-conta" type="button" data-acao="editar" data-id="${conta.id}">Editar</button><button class="botao-acao-conta botao-excluir-conta" type="button" data-acao="excluir" data-id="${conta.id}">Excluir</button></div></td></tr>
  `).join("");
  tabelaVazia.hidden = ordenadas.length > 0;
  paginacaoContas.hidden = totalPaginas === 1;
  indicadorPagina.textContent = `Página ${paginaAtual} de ${totalPaginas}`;
  paginaAnterior.disabled = paginaAtual === 1;
  paginaProxima.disabled = paginaAtual === totalPaginas;
  anoSelecionado.textContent = anoAtual;
  tituloRegistros.textContent = `Registros mensais de ${anoAtual}`;
  const anosDisponiveis = obterAnosDisponiveis();
  anoAnterior.disabled = !anosDisponiveis.some((ano) => ano < anoAtual);
  anoProximo.disabled = !anosDisponiveis.some((ano) => ano > anoAtual);
}
// Fim da seção de paginação dos registros mensais.

const grafico = new Chart(document.getElementById("meuGrafico"), {
  type: "bar",
  data: { labels: [], datasets: [{ label: "Conta de luz (R$)", data: [], backgroundColor: [], borderColor: "#2c9b6b", borderRadius: 6, borderWidth: 1 }] },
  options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: "#687872", usePointStyle: true, padding: 18 } } }, scales: { x: { grid: { display: false }, ticks: { color: "#687872" } }, y: { beginAtZero: true, grid: { color: "#e6eee9" }, ticks: { color: "#687872" } } } },
});

document.addEventListener("infolight:themechange", ({ detail }) => {
  const dark = detail.theme === "dark";
  const textColor = dark ? "#9da0a6" : "#687872";
  grafico.options.plugins.legend.labels.color = textColor;
  grafico.options.scales.x.ticks.color = textColor;
  grafico.options.scales.y.ticks.color = textColor;
  grafico.options.scales.y.grid.color = dark ? "#3e3e42" : "#e6eee9";
  grafico.data.datasets[0].borderColor = dark ? "#4ec9b0" : "#2c9b6b";
  grafico.update();
});
function atualizarResumo() {
  const ordenadas = [...contas].sort((a, b) => b.mes.localeCompare(a.mes));
  const ultima = ordenadas[0];
  document.getElementById("ultimaContaValor").textContent = ultima ? formatarValor(ultima.valor) : formatarValor(0);
  document.getElementById("ultimaContaPeriodo").textContent = ultima ? formatarMes(ultima.mes) : "Nenhuma conta cadastrada";
  const media = contas.length ? contas.reduce((total, conta) => total + conta.valor, 0) / contas.length : 0;
  document.getElementById("valorMedio").textContent = formatarValor(media);
  document.getElementById("valorMedioPeriodo").textContent = `média de ${contas.length} ${contas.length === 1 ? "mês" : "meses"}`;
  const anterior = ordenadas[1];
  const variacao = ultima && anterior ? ((ultima.valor - anterior.valor) / anterior.valor) * 100 : 0;
  document.getElementById("variacaoMensal").textContent = `${variacao > 0 ? "+" : ""}${variacao.toFixed(1).replace(".", ",")}%`;
  document.getElementById("variacaoMensalTexto").textContent = anterior ? `comparado a ${formatarMes(anterior.mes)}` : "Cadastre mais uma conta";
}

function atualizarDashboard() {
  renderizarTabela();
  atualizarResumo();
  const ordenadas = contas
    .filter((conta) => Number(conta.mes.slice(0, 4)) === anoAtual)
    .sort((a, b) => a.mes.localeCompare(b.mes))
    .slice(0, 12);
  grafico.data.labels = ordenadas.map((conta) => formatarMes(conta.mes));
  grafico.data.datasets[0].data = ordenadas.map((conta) => conta.valor);
  grafico.data.datasets[0].backgroundColor = ordenadas.map((conta) => coresBandeiras[conta.bandeira]);
  grafico.update();
}

async function carregarContas() {
  const resposta = await fetch("/contas", { credentials: "same-origin" });
  if (resposta.status === 401) {
    window.location.href = "/users/login";
    return;
  }
  if (!resposta.ok) return atualizarDashboard();
  const dados = await resposta.json();
  contas.splice(0, contas.length, ...dados.map((conta) => ({ id: conta.id, mes: conta.mes, valor: Number(conta.valor), bandeira: conta.bandeira })));
  if (contas.length) {
    anoAtual = Math.max(...contas.map((conta) => Number(conta.mes.slice(0, 4))));
  }
  atualizarDashboard();
}

function abrirDialogParaAdicionar() {
  contaEmEdicaoId = null;
  formConta.reset();
  dialogEyebrow.textContent = "NOVA CONTA DE LUZ";
  dialogTitulo.textContent = "Adicionar conta";
  botaoSalvarConta.textContent = "Salvar conta";
  arquivoContaPdf.value = "";
  statusImportacaoPdf.textContent = "Selecione um PDF para preencher os campos automaticamente.";
  statusImportacaoPdf.className = "";
  dialogConta.showModal();
}

function abrirDialogParaEditar(conta) {
  contaEmEdicaoId = conta.id;
  formConta.elements.mes.value = conta.mes;
  formConta.elements.valor.value = conta.valor;
  formConta.elements.bandeira.value = conta.bandeira;
  dialogEyebrow.textContent = "EDITAR CONTA DE LUZ";
  dialogTitulo.textContent = "Editar conta";
  botaoSalvarConta.textContent = "Salvar alterações";
  arquivoContaPdf.value = "";
  statusImportacaoPdf.textContent = "Você também pode importar outro PDF para atualizar os campos.";
  statusImportacaoPdf.className = "";
  dialogConta.showModal();
}

arquivoContaPdf.addEventListener("change", async () => {
  const arquivo = arquivoContaPdf.files[0];
  if (!arquivo) return;
  if (arquivo.type !== "application/pdf" && !arquivo.name.toLowerCase().endsWith(".pdf")) {
    statusImportacaoPdf.textContent = "Selecione um arquivo PDF válido.";
    statusImportacaoPdf.className = "erro-importacao-pdf";
    arquivoContaPdf.value = "";
    return;
  }

  const dados = new FormData();
  dados.append("arquivo", arquivo);
  statusImportacaoPdf.textContent = "Lendo a conta...";
  statusImportacaoPdf.className = "carregando-importacao-pdf";
  try {
    const resposta = await fetch("/contas/importar-pdf", {
      method: "POST",
      credentials: "same-origin",
      body: dados,
    });
    if (resposta.status === 401) {
      window.location.href = "/users/login";
      return;
    }
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(resultado.error || "Não foi possível ler o PDF.");
    if (resultado.mes) formConta.elements.mes.value = resultado.mes;
    if (resultado.valor !== null) formConta.elements.valor.value = resultado.valor;
    if (resultado.bandeira) formConta.elements.bandeira.value = resultado.bandeira;
    if (resultado.camposPendentes.length) {
      statusImportacaoPdf.textContent = "PDF lido. Confira e preencha os campos que não foram encontrados.";
      statusImportacaoPdf.className = "alerta-importacao-pdf";
    } else {
      statusImportacaoPdf.textContent = "PDF lido. Confira os dados antes de salvar.";
      statusImportacaoPdf.className = "sucesso-importacao-pdf";
    }
  } catch (error) {
    statusImportacaoPdf.textContent = error.message;
    statusImportacaoPdf.className = "erro-importacao-pdf";
  }
});

document.querySelector(".botao-adicionar-conta").addEventListener("click", abrirDialogParaAdicionar);
document.getElementById("fecharDialog").addEventListener("click", () => dialogConta.close());
document.getElementById("cancelarDialog").addEventListener("click", () => dialogConta.close());
tabelaConsumos.addEventListener("click", async (evento) => {
  const botao = evento.target.closest("button[data-acao]");
  if (!botao) return;

  const conta = contas.find((item) => item.id === Number(botao.dataset.id));
  if (!conta) return;
  if (botao.dataset.acao === "editar") return abrirDialogParaEditar(conta);
  if (!window.confirm(`Excluir a conta de ${formatarMes(conta.mes)}?`)) return;

  try {
    const resposta = await fetch(`/contas/${conta.id}`, { method: "DELETE", credentials: "same-origin" });
    if (resposta.status === 401) return (window.location.href = "/users/login");
    if (!resposta.ok) {
      const erro = await resposta.json().catch(() => null);
      return window.alert(erro?.error || "Não foi possível excluir a conta.");
    }
    await carregarContas();
  } catch {
    window.alert("Não foi possível conectar ao servidor.");
  }
});
paginaAnterior.addEventListener("click", () => {
  if (paginaAtual > 1) {
    paginaAtual -= 1;
    renderizarTabela();
  }
});
paginaProxima.addEventListener("click", () => {
  const contasDoAno = contas.filter((conta) => Number(conta.mes.slice(0, 4)) === anoAtual);
  if (paginaAtual < Math.ceil(Math.min(contasDoAno.length, 12) / contasPorPagina)) {
    paginaAtual += 1;
    renderizarTabela();
  }
});
anoAnterior.addEventListener("click", () => {
  const anosDisponiveis = obterAnosDisponiveis().filter((ano) => ano < anoAtual);
  if (!anosDisponiveis.length) return;
  anoAtual = Math.max(...anosDisponiveis);
  paginaAtual = 1;
  atualizarDashboard();
});
anoProximo.addEventListener("click", () => {
  const anosDisponiveis = obterAnosDisponiveis().filter((ano) => ano > anoAtual);
  if (!anosDisponiveis.length) return;
  anoAtual = Math.min(...anosDisponiveis);
  paginaAtual = 1;
  atualizarDashboard();
});

// Seção que coleta os dados preenchidos e envia a conta de luz para o backend.
formConta.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const dados = new FormData(formConta);
  const editando = contaEmEdicaoId !== null;
  try {
    const resposta = await fetch(editando ? `/contas/${contaEmEdicaoId}` : "/contas", {
      method: editando ? "PUT" : "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mes: dados.get("mes"), valor: Number(dados.get("valor")), bandeira: dados.get("bandeira") }),
    });

    if (resposta.status === 401) {
      window.location.href = "/users/login";
      return;
    }

    if (!resposta.ok) {
      const erro = await resposta.json().catch(() => null);
      return window.alert(erro?.error || "Não foi possível salvar a conta.");
    }

    await carregarContas();
    anoAtual = Number(dados.get("mes").slice(0, 4));
    paginaAtual = 1;
    atualizarDashboard();
    formConta.reset();
    contaEmEdicaoId = null;
    dialogConta.close();
  } catch {
    window.alert("Não foi possível conectar ao servidor.");
  }
});
// Fim da seção de envio dos dados preenchidos da conta de luz.

carregarContas().catch(() => atualizarDashboard());

console.log('https://drive.google.com/file/d/1hIfRe3LAfOXJbbmHI5hSi8F8xgyCMWkL/view?usp=drive_link');
