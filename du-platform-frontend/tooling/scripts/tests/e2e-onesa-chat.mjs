import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium, webkit } from "playwright";

// Exercise the production UI without credentials or external service calls.
const root = resolve("du-platform-frontend/web/dist");
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
};
await readFile(resolve(root, "index.html"));
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(
      new URL(request.url, "http://localhost").pathname
    );
    const file = resolve(
      root,
      `.${extname(pathname) ? pathname : "/index.html"}`
    );
    if (!file.startsWith(root + sep)) throw new Error("Invalid path");
    const body = await readFile(file);
    response.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
    });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end();
  }
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${server.address().port}`;
const channel = process.env.ONESA_BROWSER_CHANNEL || "chrome";
const engine = process.env.ONESA_BROWSER_ENGINE || "chromium";
assert(["chromium", "webkit"].includes(engine), "Unsupported test browser");
const browser = await (engine === "webkit" ? webkit : chromium).launch({
  ...(engine === "chromium"
    ? { channel: channel === "chromium" ? undefined : channel }
    : {}),
  headless: true,
});
const errors = [];

try {
  for (const width of [375, 1440]) {
    for (const surface of ["page", "popup"]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10_000);
      page.on("pageerror", error => errors.push(error.message));
      const requests = [];
      let healthReady = false,
        healthRequests = 0,
        releaseHealth;
      const initialHealth = new Promise(resolve => {
        releaseHealth = resolve;
      });
      let respond = async route =>
        route.fulfill({ json: { reply: "I am Onesa.", truncated: false } });
      await context.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (url.pathname === "/api/ai/ready") {
          healthRequests += 1;
          if (healthRequests === 1) await initialHealth;
          return route.fulfill({ json: { ready: healthReady } });
        }
        if (url.pathname === "/api/ai/chat") {
          requests.push(route.request().postDataJSON());
          return respond(route);
        }
        if (url.pathname.startsWith("/api/"))
          return route.fulfill({
            json: { ready: true, ok: true, user: null, results: [] },
          });
        if (url.hostname === "fonts.googleapis.com")
          return route.fulfill({ contentType: "text/css", body: "" });
        if (url.origin !== base) return route.abort();
        return route.continue();
      });

      await page.goto(
        `${base}${surface === "page" ? "/onesa-ai-chat" : "/"}?lng=en`
      );
      const cookieButton = page.getByRole("button", {
        name: /accept cookies/i,
      });
      if (await cookieButton.isVisible()) await cookieButton.click();
      if (surface === "popup")
        await page
          .locator('[data-onesa-bubble-trigger="true"]')
          .first()
          .click();
      const scope =
        surface === "popup"
          ? page.locator('[data-onesa-chat-modal="true"]')
          : page.locator(".chat-workspace");
      const input = scope.getByRole("textbox", { name: "Message to Onesa" });
      const send = scope.getByRole("button", { name: "Send", exact: true });
      const conversation = scope.getByRole("log");
      await conversation.waitFor();
      await scope.getByText("Checking…", { exact: true }).waitFor();
      releaseHealth();
      await scope.getByText("Offline", { exact: true }).waitFor();
      healthReady = true;
      await page.evaluate(() => window.dispatchEvent(new Event("online")));
      await scope.getByText("Online", { exact: true }).waitFor();
      assert.equal(
        healthRequests,
        2,
        "Reconnection must bypass a cached failure without waiting 15 seconds"
      );
      assert(
        (await conversation.textContent()).trim().length > 0,
        "Opening chat must show an introductory assistant message"
      );
      assert.equal(
        requests.length,
        0,
        "Opening chat must not send a generation request"
      );
      assert(await send.isDisabled(), "Empty messages must not be sent");

      const allowSharing = scope.getByRole("button", {
        name: "Allow sharing",
        exact: true,
      });
      const stopSharing = scope.getByRole("button", {
        name: "Stop sharing",
        exact: true,
      });
      const tryToSend = async () => {
        await input.press("Enter");
        await input.evaluate(element =>
          element.form.dispatchEvent(
            new Event("submit", { bubbles: true, cancelable: true })
          )
        );
        await send.click({ force: true });
        await page.waitForTimeout(100);
      };
      const draft = "A draft from before I allowed sharing";
      await input.fill(draft);
      assert(
        await send.isDisabled(),
        "Send must stay off until sharing is allowed"
      );
      await input.press("Enter");
      assert(
        await scope
          .getByRole("group", { name: "Sharing this chat" })
          .evaluate(element => element === document.activeElement),
        "Trying to send must lead to the sharing notice"
      );
      await tryToSend();
      assert.equal(requests.length, 0, "Nothing may be sent before permission");
      assert.equal(await input.inputValue(), draft, "The draft must survive");
      await allowSharing.click();
      await stopSharing.waitFor();
      assert.equal(
        requests.length,
        0,
        "Allowing sharing must not send a draft"
      );
      assert.equal(await input.inputValue(), draft, "The draft must survive");
      assert(!(await send.isDisabled()), "Permission must enable Send");

      let release;
      const pending = new Promise(done => {
        release = done;
      });
      respond = async route => route.fulfill({ json: await pending });
      await input.fill("Tell me about Onesa");
      await input.evaluate(element => {
        element.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Enter",
            bubbles: true,
            cancelable: true,
          })
        );
        element.form.dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true })
        );
      });
      await scope.getByRole("button", { name: /Thinking/ }).waitFor();
      // Allow both network tasks from the same event batch to reach the handler.
      await page.waitForTimeout(100);
      assert.equal(
        requests.length,
        1,
        "Rapid Enter and submit must share one request"
      );
      release({ reply: "I am Onesa.", truncated: false });
      await scope.getByText("I am Onesa.", { exact: true }).waitFor();
      assert.equal(
        await scope.getByText("I am Onesa.", { exact: true }).count(),
        1
      );

      respond = async route =>
        route.fulfill({
          json: { reply: "A cut-off answer ending with", truncated: true },
        });
      await input.fill("Please give a complete answer");
      await send.click();
      await scope
        .getByRole("alert")
        .filter({ hasText: "Onesa couldn't finish this answer." })
        .waitFor();
      assert.equal(
        await scope
          .getByText("A cut-off answer ending with", { exact: true })
          .count(),
        0,
        "Cut-off replies must never be rendered"
      );
      assert.equal(
        await input.inputValue(),
        "Please give a complete answer",
        "An incomplete answer must keep the request available for retry"
      );

      respond = async route =>
        route.fulfill({
          status: 503,
          json: {
            code: "ONESA_INCOMPLETE_REPLY",
            message:
              "Onesa could not finish a complete response. Please try again.",
          },
        });
      const failure = page.waitForResponse(
        response =>
          response.url().endsWith("/api/ai/chat") && response.status() === 503
      );
      await send.click();
      await failure;
      await scope
        .getByRole("alert")
        .filter({ hasText: "Onesa couldn't finish this answer." })
        .waitFor();
      assert.equal(await input.inputValue(), "Please give a complete answer");

      respond = async route => route.fulfill({ json: { reply: {} } });
      const retryPrompt = "Please answer my travel question";
      await input.fill(retryPrompt);
      await send.click();
      await scope.getByRole("alert").waitFor();
      assert.equal(
        await input.inputValue(),
        retryPrompt,
        "Failed input must be restored"
      );
      assert.equal(
        await scope.locator("p").filter({ hasText: retryPrompt }).count(),
        0,
        "A failed request must not remain in conversation history"
      );

      respond = async route =>
        route.fulfill({ status: 429, json: { retryAfterMs: 2000 } });
      await send.click();
      await scope.getByRole("alert").filter({ hasText: /2s/ }).waitFor();
      assert(await send.isDisabled(), "Retry cooldown must disable submit");
      const count = requests.length;
      await input.press("Enter");
      await page.waitForTimeout(100);
      assert.equal(
        requests.length,
        count,
        "Enter must also respect the retry cooldown"
      );

      respond = async route =>
        route.fulfill({
          json: { reply: "Your retry succeeded.", truncated: false },
        });
      await page.waitForFunction(() => {
        const textarea = document.querySelector(
          'textarea[aria-label="Message to Onesa"]'
        );
        return (
          textarea &&
          !textarea.form.querySelector('button[type="submit"]').disabled
        );
      });
      await send.click();
      await scope.getByText("Your retry succeeded.").waitFor();
      assert.equal(
        requests
          .at(-1)
          .messages.filter(
            message =>
              message.role === "user" && message.content === retryPrompt
          ).length,
        1,
        "Retry must send the prompt once"
      );

      await input.fill("A message still being composed");
      const beforeComposition = requests.length;
      await input.evaluate(element =>
        element.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Enter",
            isComposing: true,
            bubbles: true,
            cancelable: true,
          })
        )
      );
      await page.waitForTimeout(100);
      assert.equal(
        requests.length,
        beforeComposition,
        "IME confirmation must not submit a message"
      );

      let answerLate;
      const late = new Promise(done => {
        answerLate = done;
      });
      respond = async route =>
        route.fulfill({ json: await late }).catch(() => {});
      const withdrawn = "I change my mind about this message";
      const beforeWithdrawal = requests.length + 1;
      await input.fill(withdrawn);
      await send.click();
      await scope.getByRole("button", { name: /Thinking/ }).waitFor();
      for (let i = 0; requests.length < beforeWithdrawal && i < 100; i++)
        await page.waitForTimeout(20);
      assert.equal(
        requests.length,
        beforeWithdrawal,
        "The message must be sent"
      );
      await stopSharing.click();
      await allowSharing.waitFor();
      answerLate({ reply: "A reply that came too late.", truncated: false });
      await send.waitFor();
      await tryToSend();
      assert.equal(
        requests.length,
        beforeWithdrawal,
        "Nothing may be sent after sharing is withdrawn"
      );
      assert.equal(
        await input.inputValue(),
        withdrawn,
        "Withdrawing must put the message back into the draft"
      );
      assert.equal(await conversation.getByText(withdrawn).count(), 0);
      assert.equal(await scope.getByText("came too late").count(), 0);
      assert.equal(await scope.getByRole("alert").count(), 0);

      respond = async route =>
        route.fulfill({ json: { reply: "Sharing works again." } });
      await allowSharing.click();
      await send.click();
      await scope.getByText("Sharing works again.").waitFor();
      assert(
        !JSON.stringify(requests.at(-1)).includes("too late"),
        "A late reply must not return with the next message"
      );
      // The page and the popup share one choice, which lasts for the browser tab.
      await page.goto(`${base}${surface === "page" ? "/" : "/onesa-ai-chat"}`);
      if (surface === "page")
        await page
          .locator('[data-onesa-bubble-trigger="true"]')
          .first()
          .click();
      await page
        .getByRole("button", { name: "Stop sharing", exact: true })
        .waitFor();
      await context.close();
      console.log(
        `PASS ${engine} ${width}px ${surface}: checking, offline recovery, welcome, sharing permission, single submit, blocks incomplete answers, failed input, retry cooldown, clean history, IME, withdrawal`
      );
    }
  }
  // A phone held sideways leaves little room, but Allow must stay easy to reach.
  for (const [width, height] of [
    [667, 375],
    [844, 390],
  ]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    page.on("pageerror", error => errors.push(error.message));
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/ai/chat")
        return route.fulfill({ json: { reply: "I am Onesa." } });
      if (url.pathname.startsWith("/api/"))
        return route.fulfill({
          json: { ready: true, ok: true, user: null, results: [] },
        });
      return url.origin === base ? route.continue() : route.abort();
    });
    await page.goto(`${base}/?lng=en`);
    const cookieButton = page.getByRole("button", { name: /accept cookies/i });
    if (await cookieButton.isVisible()) await cookieButton.click();
    await page.locator('[data-onesa-bubble-trigger="true"]').first().click();
    const popup = page.locator('[data-onesa-chat-modal="true"]');
    const input = popup.getByRole("textbox", { name: "Message to Onesa" });
    await input.fill("Tell me about Onesa");
    await input.press("Enter");
    const allow = popup.getByRole("button", {
      name: "Allow sharing",
      exact: true,
    });
    await page.waitForFunction(
      element => {
        const box = element.getBoundingClientRect();
        return [box.top + 2, box.top + box.height / 2, box.bottom - 2].every(
          y =>
            element.contains(
              document.elementFromPoint(box.left + box.width / 2, y)
            )
        );
      },
      await allow.elementHandle()
    );
    await allow.click();
    await popup.getByRole("button", { name: "Send", exact: true }).click();
    await popup.getByText("I am Onesa.", { exact: true }).waitFor();
    await context.close();
    console.log(
      `PASS ${engine} ${width}x${height} popup: the whole Allow button can be reached`
    );
  }
  assert.deepEqual(
    errors,
    [],
    "Chat interactions must not raise browser errors"
  );
} finally {
  await browser.close();
  await new Promise(done => server.close(done));
}
