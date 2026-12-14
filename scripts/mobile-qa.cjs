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
      await p.getByText("Akademik yolculuk").waitFor();
      await capture("home");
      await tab("Ekle");
      await capture("add");
      await click("Örnek belgeyi incele");
      await p
        .getByRole("textbox", { name: "Başlık", exact: true })
        .fill("Robotik katılımı");
      await capture("review");
      await click("Portfolyoma ekle");
      await p.getByText("STEM Club", { exact: true }).waitFor();
      await capture("detail");
      await click("Düzenle");
      await p
        .getByRole("textbox", { name: "Başlık", exact: true })
        .fill("Robotik atölye katılımı");
      await click("Kaydet");
      await tab("Hikâyem");
      await capture("timeline");
      await p.getByRole("textbox", { name: "Kayıt ara" }).fill("katilimi");
      await p.getByText("Robotik atölye katılımı", { exact: true }).waitFor();
      await tab("Portfolyo");
      await capture("gallery");
      await click("Portfolyo oluştur");
      await click("○ Robotik atölye katılımı", "checkbox");
      await click("○ Robotik atölyesi", "checkbox");
      await click("Kapak yap");
      await click("Fotoğrafları ekle · Kapalı");
      await click("Önizleme");
      await p.getByText("PDF oluştur / Yazdır").waitFor();
      await capture("builder");
      const popup = p.waitForEvent("popup");
      await click("PDF oluştur / Yazdır");
      const print = await popup;
      await print.locator("section img").first().waitFor({ timeout: 8000 });
      assert.equal(await print.locator("section").count(), 2);
      assert(
        await print.evaluate(() =>
          Array.from(document.images).every(
            (img) =>
              img.src.startsWith("data:image/jpeg;base64,") &&
              img.naturalWidth > 0,
          ),
        ),
      );
      // window.print() owns the popup's print job. Render the same standalone
      // document separately so Chromium never runs two jobs on one page.
      const proof = await browser.newPage();
      await proof.setContent(await print.content());
      await proof.pdf({
        path: out + "/" + width + "-portfolio.pdf",
        preferCSSPageSize: true,
      });
      await proof.close();
      await print.close();
      await tab("Profil");
      await capture("profile");
      await tab("Ana sayfa");
      await click("D Deniz");
      await click("Ege");
      await p.getByText("Sınıf konseri", { exact: true }).first().waitFor();
      await tab("Profil");
      await click("Öğrenci ekle");
      const nickname = p.getByRole("textbox", { name: "Ad veya takma ad" });
      await nickname.fill("   ");
      assert(
        await p.getByRole("button", { name: "Profil oluştur" }).isDisabled(),
      );
      await nickname.fill("Ada");
      await capture("new-profile");
      await click("Profil oluştur");
      await p.getByText("İlk anıyı ekle").waitFor();
      await capture("first-memory");
      assert.equal(
        await p.getByText("Sınıf konseri", { exact: true }).count(),
        0,
      );
      await tab("Profil");
      await p
        .getByRole("button", { name: "Düzenle", exact: true })
        .last()
        .click();
      assert.equal(await nickname.inputValue(), "Ada");
      await nickname.fill("Ada Su");
      await p.getByRole("textbox", { name: "Sınıf", exact: true }).fill("5");
      await click("Değişiklikleri kaydet");
      await click("İlk anıyı ekle");
      await click("Elle ekle");
      const step = p.getByText(/3 \/ 3.*Kontrol et/);
      await step.waitFor();
      await click("Ege");
      await step.waitFor({ state: "hidden" });
      await click("Ada Su");
      await p.getByText(/3 \/ 3.*Kontrol et/).waitFor();
      await p
        .getByRole("textbox", { name: "Başlık", exact: true })
        .fill("İlk çizimim");
      await click("Portfolyoma ekle");
      await p.getByText("İlk çizimim", { exact: true }).first().waitFor();
      await tab("Ana sayfa");
      await click("A Ada Su");
      await click("Ege");
      await p.getByText("Sınıf konseri", { exact: true }).first().waitFor();
      assert.equal(
        await p.getByText("İlk çizimim", { exact: true }).count(),
        0,
      );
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
