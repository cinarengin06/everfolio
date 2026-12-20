const sendForm = document.querySelector("#send");
const confirmForm = document.querySelector("#confirm");
const emailField = document.querySelector("#email");
const codeField = document.querySelector("#token");
const statusMessage = document.querySelector("#status");
const resendButton = sendForm.querySelector("button");
let busy = false;
let resendTimer;

async function post(path, body, accessToken) {
  const headers = {
    "Content-Type": "application/json",
    apikey: planimoConfig.key,
  };
  if (accessToken) headers.Authorization = "Bearer " + accessToken;
  const response = await fetch(planimoConfig.url + path, {
    method: "POST",
    cache: "no-store",
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

sendForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy || resendTimer) return;
  busy = true;
  resendButton.disabled = true;
  statusMessage.textContent = "Kod isteniyor…";
  try {
    await post("/auth/v1/otp", { email: emailField.value.trim(), create_user: false });
    emailField.readOnly = true;
    confirmForm.hidden = false;
    codeField.value = "";
    codeField.focus();
    statusMessage.textContent = "Gelen kodu gir. Bir dakika sonra yeni kod isteyebilirsin.";
    resendButton.textContent = "Kodu tekrar gönder";
    resendTimer = setTimeout(() => {
      resendTimer = undefined;
      resendButton.disabled = false;
    }, 60_000);
  } catch {
    statusMessage.textContent = "Kod gönderilemedi. Biraz sonra tekrar dene veya desteğe yaz.";
  } finally {
    busy = false;
    resendButton.disabled = Boolean(resendTimer);
  }
});

confirmForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  busy = true;
  const button = confirmForm.querySelector("button");
  button.disabled = true;
  statusMessage.textContent = "Kod doğrulanıyor…";
  try {
    const session = await post("/auth/v1/verify", {
      email: emailField.value.trim(),
      type: "email",
      token: codeField.value.trim(),
    });
    if (!session.access_token) throw new Error("Missing session");
    statusMessage.textContent = "Hesap siliniyor…";
    const result = await post("/functions/v1/delete-account", {
      confirm: "DELETE_MY_ACCOUNT",
    }, session.access_token);
    if (result.deleted !== true) throw new Error("Deletion failed");
    clearTimeout(resendTimer);
    sendForm.reset();
    confirmForm.reset();
    sendForm.hidden = true;
    confirmForm.hidden = true;
    statusMessage.textContent = "Planimo hesabın silindi.";
  } catch {
    codeField.value = "";
    statusMessage.textContent = "Hesap silme işlemi doğrulanamadı. Yeni bir kod iste veya desteğe yaz.";
    codeField.focus();
  } finally {
    busy = false;
    button.disabled = false;
  }
});
