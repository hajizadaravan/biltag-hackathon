"use strict";

const childProcess = require("node:child_process");
const path = require("node:path");

const maxKeyBytes = 2_048;
const maxInputBytes = 64 * 1024;
const maxResponseBytes = 512 * 1024;
const maxOutputTokens = 8_192;
const keychainTimeout = 10_000;
const cloudTimeout = 90_000;

const endpoints = new Map([
  ["OpenAI", "https://api.openai.com/v1/responses"],
  ["OpenRouter", "https://openrouter.ai/api/v1/chat/completions"],
]);

function checkProvider(model) {
  if (!endpoints.has(model)) throw new Error("Bulut sağlayıcısı desteklenmiyor.");
}

function helperPath() {
  const packaged =
    __dirname.split(path.sep).includes("app.asar") ||
    (process.versions.electron && !process.defaultApp);
  return packaged && process.resourcesPath
    ? path.join(process.resourcesPath, "credentials")
    : path.resolve(__dirname, "../bin/credentials");
}

function runKeychain(operation, model, input) {
  return new Promise((resolve, reject) => {
    const failed = () => reject(new Error("Mac Anahtar Zinciri işlemi başarısız oldu."));
    try {
      const child = childProcess.execFile(
        helperPath(),
        [operation, model],
        {
          timeout: keychainTimeout,
          killSignal: "SIGKILL",
          maxBuffer: maxKeyBytes,
        },
        (error, stdout) => {
          if (!error) resolve(stdout);
          else if (error.code === 3 && operation !== "set") resolve(null);
          else if (error.code === "ENOENT")
            reject(new Error("Mac Anahtar Zinciri yardımcısı bulunamadı."));
          else if (error.killed && error.signal === "SIGKILL")
            reject(new Error("Mac Anahtar Zinciri işlemi zaman aşımına uğradı."));
          else failed();
        },
      );
      child.stdin.on("error", () => {});
      child.stdin.end(input);
    } catch {
      failed();
    }
  });
}

function validKey(key) {
  return key.length <= maxKeyBytes && !/[^!-~]/.test(key);
}

async function setKey(model, key) {
  checkProvider(model);
  if (typeof key !== "string" || !validKey(key.trim()))
    throw new Error("API anahtarı geçersiz.");
  await runKeychain("set", model, key.trim());
}

async function hasKey(model) {
  checkProvider(model);
  return (await runKeychain("has", model)) !== null;
}

function requestBody(model, instructions, input) {
  if (model === "OpenAI") {
    return {
      model: "gpt-5.4-mini",
      instructions,
      input,
      store: false,
      max_output_tokens: maxOutputTokens,
    };
  }
  return {
    model: "openrouter/free",
    messages: [
      { role: "system", content: instructions },
      { role: "user", content: input },
    ],
    stream: false,
    provider: { max_price: { prompt: 0, completion: 0, request: 0 } },
    max_tokens: maxOutputTokens,
  };
}

function statusMessage(model, status) {
  if (status === 401 || status === 403)
    return `${model} API anahtarını veya erişim iznini kabul etmedi.`;
  if (status === 402)
    return model === "OpenRouter"
      ? "OpenRouter ücretsiz istek için yeterli kota bildirmedi."
      : "OpenAI API bakiyesi yetersiz.";
  if (status === 429) return `${model} kullanım sınırına ulaşıldı.`;
  return `${model} isteği başarısız oldu (HTTP ${status}).`;
}

async function responseText(response) {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxResponseBytes) return null;
      chunks.push(value);
    }
    return Buffer.concat(chunks, size).toString("utf8");
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function lessonText(model, data) {
  if (model === "OpenAI") {
    if (data?.status !== "completed" || !Array.isArray(data.output)) return;
    const parts = data.output
      .filter((item) => item?.type === "message" && item.role === "assistant")
      .flatMap((item) => item.content);
    if (parts.some((part) => part?.type === "refusal")) return;
    return parts
      .filter((part) => part?.type === "output_text" && typeof part.text === "string")
      .map((part) => part.text)
      .join("");
  }
  const choice = data?.choices?.[0];
  if (!data?.error && choice?.finish_reason === "stop" && !choice.message?.refusal)
    return choice.message?.content;
}

async function complete(model, instructions, input, language) {
  checkProvider(model);
  if (typeof instructions !== "string" || typeof input !== "string")
    throw new Error("Bulut isteğinin içeriği geçersiz.");
  instructions = require("./ai-language.cjs").withLanguage(instructions, language);
  if (Buffer.byteLength(instructions) + Buffer.byteLength(input) > maxInputBytes)
    throw new Error("Bulut isteği boyut sınırını aştı.");
  const body = JSON.stringify(requestBody(model, instructions, input));
  if (Buffer.byteLength(body) > maxInputBytes)
    throw new Error("Bulut isteği boyut sınırını aştı.");

  const key = await runKeychain("get", model);
  if (key === null) throw new Error(`${model} için API anahtarı ekleyin.`);
  if (!key || !validKey(key))
    throw new Error("Mac Anahtar Zinciri geçerli bir API anahtarı döndürmedi.");

  const signal = AbortSignal.timeout(cloudTimeout);
  const connectionError = () =>
    new Error(
      signal.aborted
        ? `${model} isteği zaman aşımına uğradı.`
        : `${model} bağlantısı başarısız oldu.`,
    );
  let response;
  try {
    response = await fetch(endpoints.get(model), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body,
      redirect: "error",
      signal,
    });
  } catch {
    throw connectionError();
  }
  if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    throw new Error(statusMessage(model, response.status));
  }

  let text;
  try {
    text = await responseText(response);
  } catch {
    throw connectionError();
  }
  if (text === null) throw new Error(`${model} yanıtı boyut sınırını aştı.`);
  try {
    const result = lessonText(model, JSON.parse(text));
    if (typeof result === "string" && result.trim() && !result.includes(key)) {
      JSON.parse(result);
      return result;
    }
  } catch {
    // Do not expose parser exceptions or provider response bodies.
  }
  throw new Error(`${model} geçerli bir ders JSON'u döndürmedi.`);
}

module.exports = { setKey, hasKey, complete };
