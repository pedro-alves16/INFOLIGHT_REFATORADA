const botaoEnvio = document.getElementById("botao_cadastro");
const inputUser = document.getElementById("input_nome");
const inputEmail = document.getElementById("input_email");
const inputSenha = document.getElementById("input_password");

function showMessage(message) {
  if (typeof Toastify === "function") {
    Toastify({
      text: message,
      className: "info",
      style: { background: "#c0392b" },
      position: "center",
    }).showToast();
    return;
  }

  window.alert(message);
}

botaoEnvio.addEventListener("click", async (e) => {
  e.preventDefault();

  removeError();

  if (inputUser.value.length < 5) {
    console.log("menor que 3");
    createError(inputUser);
    return;
  }

  if (!inputEmail.value.includes("@")) {
    console.log("erro email");
    createError(inputEmail);
    return;
  }

  if (inputSenha.value.length < 3) {
    console.log("erro senha");
    createError(inputSenha);
    return;
  }

  botaoEnvio.disabled = true;

  try {
    const res = await axios.post("/users/create", {
      userName: inputUser.value.trim(),
      email: inputEmail.value.trim(),
      password: inputSenha.value,
    });

    if (res.data.error) {
      showMessage(res.data.error);
      return;
    }

    window.location.href = "/users/login";
  } catch (error) {
    showMessage(
      error.response?.data?.error ||
        "Não foi possível criar a conta. Verifique sua conexão e tente novamente.",
    );
  } finally {
    botaoEnvio.disabled = false;
  }
});

function createError(input) {
  const divPai = input.closest(".input_div");
  const container = divPai.querySelector(".caixinha_mail");
  const errorMsg = divPai.querySelector(".error_msg");

  console.log("caiu no erro");

  container.style.borderColor = "red";
  errorMsg.style.display = "block";
}

function removeError() {
  const inputsArray = document.querySelectorAll("input");

  inputsArray.forEach((input) => {
    const divPai = input.closest(".input_div");
    const container = divPai.querySelector(".caixinha_mail");
    const errorMsg = divPai.querySelector(".error_msg");

    container.style.borderColor = "grey";
    errorMsg.style.display = "none";
  });
}
