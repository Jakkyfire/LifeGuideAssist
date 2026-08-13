import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createGoogleGenerativeAI } from "@ai-sdk/google";

export function createFailoverFetch(candidateKeys) {
  const keys = (Array.isArray(candidateKeys) ? candidateKeys : [candidateKeys])
    .map((k) => (typeof k === "string" ? k.trim() : ""))
    .filter(Boolean);
  const uniqueKeys = Array.from(new Set(keys));

  return async (url, init = {}) => {
    let lastResponse = null;
    let lastError = null;

    for (let i = 0; i < uniqueKeys.length; i++) {
      const currentKey = uniqueKeys[i];
      const headers = new Headers(init.headers || {});
      headers.set("Authorization", `Bearer ${currentKey}`);

      try {
        const res = await fetch(url, { ...init, headers });
        if (res.ok) {
          return res;
        }

        console.warn(`HF key candidate #${i + 1} returned HTTP ${res.status}. Failing over to next key...`);
        lastResponse = res;
      } catch (err) {
        console.warn(`HF key candidate #${i + 1} network error:`, err?.message || err);
        lastError = err;
      }
    }

    if (lastResponse) return lastResponse;
    throw lastError || new Error("All automated Hugging Face API failover keys were exhausted.");
  };
}

export function createHuggingFaceProvider(apiKey, candidateKeys = []) {
  const allKeys = [
    apiKey,
    ...(Array.isArray(candidateKeys) ? candidateKeys : []),
    process.env.HF_TOKEN_1,
    process.env.HF_TOKEN_2,
    process.env.HF_TOKEN_3,
    process.env.HUGGINGFACE_API_KEY,
    process.env.HF_TOKEN,
  ].filter(Boolean);

  return createOpenAICompatible({
    name: "huggingface",
    baseURL: "https://router.huggingface.co/v1",
    apiKey: typeof apiKey === "string" ? apiKey : process.env.HF_TOKEN_1 || "hf_dummy",
    fetch: createFailoverFetch(allKeys),
  });
}

export function getAIModel(customKey, customModel, candidateKeys = []) {
  const trimmedKey = typeof customKey === "string" ? customKey.trim() : "";
  const isGeminiKey = trimmedKey.startsWith("AIza");

  if (isGeminiKey) {
    const googleProvider = createGoogleGenerativeAI({ apiKey: trimmedKey });
    return googleProvider(customModel || "gemini-1.5-flash");
  }

  const hf = createHuggingFaceProvider(trimmedKey || process.env.HF_TOKEN_1 || "hf_dummy", candidateKeys);
  const modelName =
    customModel && !customModel.toLowerCase().includes("gemini")
      ? customModel
      : process.env.HF_MODEL || "Qwen/Qwen2.5-Coder-32B-Instruct";

  return hf(modelName);
}
