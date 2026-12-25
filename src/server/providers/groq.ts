import {
  OpenAICompatibleAdapter,
  OpenAICompatibleAdapterOptions,
} from "./nvidia-nim";

export class GroqAdapter extends OpenAICompatibleAdapter {
  constructor(options: OpenAICompatibleAdapterOptions = {}) {
    super(
      {
        apiKey: options.apiKey ?? process.env.GROQ_API_KEY ?? "",
        baseUrl: options.baseUrl ?? process.env.GROQ_BASE_URL,
        model: options.model ?? process.env.GROQ_MODEL ?? "",
      },
      "groq",
      "https://api.groq.com/openai/v1"
    );
  }
}
