const en = new URLSearchParams(location.search).get("lang") === "en";
document.documentElement.lang = en ? "en" : "tr";
for (const el of document.querySelectorAll("[data-en]"))
  if (en) el.textContent = el.dataset.en;
for (const a of document.querySelectorAll("a[href$='.html']"))
  if (en) a.search = "?lang=en";
const form = document.querySelector("form");
if (form) {
  const email = form.elements.email,
    token = form.elements.token,
    statusText = document.querySelector("[role=status]");
  let session;
  async function post(path, body, jwt) {
    const response = await fetch(config.url + path, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        apikey: config.key,
        ...(jwt ? { Authorization: "Bearer " + jwt } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw Error();
    return response.json();
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    const button = form.querySelector("button");
    if (button.disabled) return;
    button.disabled = true;
    statusText.textContent = "…";
    const address = email.value.trim();
    try {
      if (session) {
        if (!window.confirm(en ? "Permanently delete your account?" : "Hesabını kalıcı olarak silmek istediğine emin misin?")) return;
        if (await post("/rest/v1/rpc/request_account_deletion", { confirmation: "DELETE" }, session) !== true) throw Error();
        session = undefined;
        form.hidden = true;
        statusText.textContent = en ? "Deletion requested." : "Silme talebin alındı.";
      } else if (token.disabled) {
        await post("/auth/v1/otp", { email: address, create_user: false });
        email.readOnly = true;
        token.disabled = false;
        document.querySelector("#confirm").hidden = false;
        button.textContent = en ? "Sign in" : "Giriş yap";
        button.style.background = "#a62e42";
        token.focus();
        statusText.textContent = en
          ? "Enter the code sent to your account email."
          : "Hesabının e-posta adresine gelen kodu gir.";
      } else {
        const result = await post("/auth/v1/verify", {
          email: address,
          type: "email",
          token: token.value,
        });
        if (!result.access_token) throw Error();
        session = result.access_token;
        token.disabled = true;
        document.querySelector("#confirm").hidden = true;
        button.textContent = en ? "Delete my account" : "Hesabımı sil";
        statusText.textContent = en ? "Signed in." : "Giriş yapıldı.";
      }
    } catch {
      token.value = "";
      statusText.textContent = en
        ? "Could not confirm. Reload to retry or contact support."
        : "İşlem doğrulanamadı. Sayfayı yenileyerek tekrar dene veya desteğe yaz.";
    } finally {
      button.disabled = false;
    }
  };
}
