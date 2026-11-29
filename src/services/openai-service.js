
import "dotenv/config";
import { requirementAnalysisSchema } from "../schemas/requirement-analysis-schema.js";
import { handleOpenAIError } from "./openai-error-handler.js";
import { createOpenAIClient } from "./openai-client.js";



const MODEL = "gpt-5.5";
let client;

function getClient() {
    if (!client) {
        client = createOpenAIClient(process.env.OPENAI_API_KEY);
    }

    return client;
}

export async function generateResponse(
    instructions,
    input,
    {
        schema = requirementAnalysisSchema,
        schemaName = "requirement_analysis"
    } = {}
) {
    let response;

    try {
        response = await getClient().responses.create({
            model: MODEL,
            instructions,
            input,
            text: {
                format: {
                    type: "json_schema",
                    name: schemaName,
                    strict: true,
                    schema
                }
            }
        });
    } catch (error) {
        handleOpenAIError(error);
    }

    if (response.status !== "completed") {
        throw new Error(
            `La respuesta de OpenAI no se completó. Estado: ${response.status}`
        );
    }

    const output = response.output_text;

    if (!output) {
        throw new Error("OpenAI no devolvió contenido.");
    }

    try {
        return JSON.parse(output);
    } catch (error) {
        throw new Error(
            `No se pudo interpretar la respuesta JSON: ${error.message}`,
            { cause: error }
        );
    }
}
