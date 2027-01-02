// Optional development dependency: playwright with Chromium. Local synthetic data only.
const { chromium } = require("playwright");
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const out = process.env.QA_OUTPUT || "/tmp/everfolio-qa";
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
  });
  try {
    for (const [width, height, theme] of [
      [390, 844, "light"],
      [320, 690, "dark"],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        colorScheme: theme,
        locale: "tr-TR",
      });
      p.setDefaultTimeout(10000);
      const flags = [];
      p.on("pageerror", (e) => flags.push(e.message));
      const capture = async (name) => {
        await p.screenshot({ path: out + "/" + width + "-" + name + ".png" });
        assert.equal(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
        );
      };
      const click = (name, role = "button") =>
        p.getByRole(role, { name, exact: true }).click();
      const tab = (name) => click(name, "tab");
      await p.goto("http://127.0.0.1:8792/?demo=1");
      await p.getByText("Son anılar", { exact: true }).waitFor();
      await p.getByText("Yıllara göre hikâyen", { exact: true }).waitFor();
      await p.getByText(/^Anı \(\d+\)$/).waitFor();
      await capture("home");

      // The current sample is read-only; writes require signing in.
      assert(await p.getByRole("tab", { name: "Ekle", exact: true }).isDisabled());
      await tab("Eklediklerim");
      await capture("timeline");
      await p.getByRole("textbox", { name: "Hikâyelerde ara" }).fill("İlk tenis kupam");
      const memory = p.getByText("İlk tenis kupam", { exact: true }).first();
      await memory.waitFor();
      await memory.click();
      await p.getByText("İlk tenis kupam", { exact: true }).first().waitFor();
      await capture("detail");
      assert.equal(await p.getByRole("button", { name: "Düzenle", exact: true }).count(), 0);

      await tab("Portfolyom");
      await p.getByText("Okul başvurum", { exact: true }).first().waitFor();
      await capture("gallery");
      await p.getByText("Okul başvurum", { exact: true }).first().click();
      await p.getByRole("button", { name: "Portfolyom", exact: true }).waitFor();
      await capture("portfolio");
      await click("Portfolyom");
      await tab("Herkese Açık");
      await p.getByText("Bilim günlüğüm", { exact: true }).waitFor();
      await capture("public");
      await p.getByPlaceholder("Başlık veya isim ara").fill("Bilim günlüğüm");
      await p.getByText("Bilim günlüğüm", { exact: true }).click();
      await p.getByRole("button", { name: "Portfolyom", exact: true }).waitFor();
      await capture("public-detail");
      await tab("Ayarlar");
      await p.getByText("Örnek profil · Bu hesabı yalnızca görüntüleyebilirsin.", { exact: true }).waitFor();
      await capture("profile");
      await tab("Sayfam");
      await p.getByText("Son anılar", { exact: true }).waitFor();
      assert.deepEqual(flags, []);
      console.log("PASS", width, theme);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
