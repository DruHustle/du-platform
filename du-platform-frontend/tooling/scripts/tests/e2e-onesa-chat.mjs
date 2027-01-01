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

      // A visitor only types a question and sends it. Nothing has to be allowed first.
      assert.equal(await page.getByText(/sharing/i).count(), 0);
      await input.fill("A first question");
      assert(!(await send.isDisabled()), "A typed question must enable Send");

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

      await context.close();
      console.log(
        `PASS ${engine} ${width}px ${surface}: checking, offline recovery, welcome, single submit, blocks incomplete answers, failed input, retry cooldown, clean history, IME`
      );
    }
  }
  // Real phones: a finger opens the chat, also when it slides a little, and one more tap sends.
  for (const [width, height] of [
    [375, 812],
    [412, 915],
    [844, 390],
    [740, 300],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    let waiting = null;
    page.setDefaultTimeout(10_000);
    page.on("pageerror", error => errors.push(error.message));
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/ai/chat") {
        if (waiting)
          return waiting.promise.then(() => route.fulfill({ status: 500 }));
        return route.fulfill({ json: { reply: "I am Onesa." } });
      }
      if (url.pathname.startsWith("/api/"))
        return route.fulfill({
          json: { ready: true, ok: true, user: null, results: [] },
        });
      return url.origin === base ? route.continue() : route.abort();
    });
    await page.goto(`${base}/?lng=en`);
    const cookieButton = page.getByRole("button", { name: /accept cookies/i });
    if (await cookieButton.isVisible()) await cookieButton.tap();
    const bubble = page.locator('[data-onesa-bubble-trigger="true"]').first();
    const popup = page.locator('[data-onesa-chat-modal="true"]');
    const staysOpen = async how => {
      await popup.waitFor();
      // The click that belongs to the same tap must not close the chat again.
      await page.waitForTimeout(600);
      assert(await popup.isVisible(), `The chat must stay open after ${how}`);
    };
    const close = async () => {
      await popup.getByRole("button", { name: "Close", exact: true }).tap();
      await popup.waitFor({ state: "detached" });
    };

    // Scrolling hides and shows the address bar of a phone, which changes the height.
    for (const bar of [56, 0, 56, 0]) {
      await page.setViewportSize({ width, height: height + bar });
      await page.waitForTimeout(300);
      assert(
        await bubble.isVisible(),
        "The chat button must stay while the page is scrolled"
      );
    }
    // Turning the phone, and turning it back.
    for (const size of [
      { width: height, height: width },
      { width, height },
    ]) {
      await page.setViewportSize(size);
      await page.waitForTimeout(500);
      assert(
        await bubble.isVisible(),
        "The chat button must stay when the phone is turned"
      );
    }

    await bubble.tap();
    await staysOpen("a tap");
    await close();
    await bubble.press("Enter");
    await staysOpen("the Enter key");
    await close();
    if (engine === "chromium") {
      const touch = await context.newCDPSession(page);
      const slide = async distance => {
        const box = await bubble.boundingBox();
        const y = box.y + box.height / 2;
        const x = box.x + box.width / 2;
        const send = (type, touchPoints) =>
          touch.send("Input.dispatchTouchEvent", { type, touchPoints });
        await send("touchStart", [{ x, y }]);
        // Holding for a moment picks the button up, so that it can be moved.
        await page.waitForTimeout(250);
        for (const part of [0.5, 1])
          await send("touchMove", [{ x: x - distance * part, y }]);
        await send("touchEnd", []);
      };
      await slide(22);
      await staysOpen("a finger that slides a little");
      await close();
      await slide(90);
      await page.waitForTimeout(600);
      assert.equal(
        await popup.count(),
        0,
        "Moving the button must not open it"
      );
      await slide(-60);
      await bubble.tap();
      await staysOpen("a tap right after the button was moved");
    } else {
      await bubble.tap();
      await staysOpen("a second tap");
    }

    await popup
      .getByRole("textbox", { name: "Message to Onesa" })
      .fill("Tell me about Onesa");
    await popup.getByRole("button", { name: "Send", exact: true }).tap();
    await popup.getByText("I am Onesa.", { exact: true }).waitFor();

    const box = popup.getByRole("textbox", { name: "Message to Onesa" });
    waiting = Promise.withResolvers();
    const question = `My first question ${"is long ".repeat(60)}`.trim();
    await box.fill(question);
    await popup.getByRole("button", { name: "Send", exact: true }).tap();
    await popup.getByRole("button", { name: /thinking/i }).waitFor();
    await box.fill("My next one");
    waiting.resolve();
    await popup.getByRole("alert").waitFor();
    assert.equal(
      await box.inputValue(),
      `${question}\nMy next one`,
      "A question that failed must not be lost"
    );
    const edge = await popup.boundingBox();
    const send = await popup
      .getByRole("button", { name: "Send", exact: true })
      .boundingBox();
    assert(
      send.y + send.height <= edge.y + edge.height &&
        edge.y + edge.height <= height,
      "Send must fit on the screen, also below an error"
    );
    await context.close();
    console.log(
      `PASS ${engine} ${width}x${height} touch: button stays while scrolling and turning, opens with one tap and stays open, moves without opening, sends straight away, keeps a failed question`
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
