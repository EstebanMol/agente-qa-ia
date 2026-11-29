import OpenAI from "openai";

export function createOpenAIClient(apiKey) {
    if (typeof apiKey !== "string" || apiKey.trim() === "") {
        throw new Error(
            "Falta configurar OPENAI_API_KEY. Verificá el archivo .env."
        );
    }

    return new OpenAI({ apiKey });
}