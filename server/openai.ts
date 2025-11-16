import OpenAI from "openai";

// OpenAI API client
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/* -------------------------------------------------------------
   🧠 Non-streaming completion (already used in /api/messages/:id)
---------------------------------------------------------------- */
export async function getChatResponse(
  systemPrompt: string,
  conversationHistory: { role: "user" | "assistant"; content: string }[],
  userMessage: string
): Promise<string> {
  try {
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...conversationHistory,
      { role: "user", content: userMessage },
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages,
      max_completion_tokens: 2048,
    });

    return (
      response.choices[0].message.content ||
      "I apologize, but I couldn't generate a response."
    );
  } catch (error) {
    console.error("OpenAI API Error:", error);
    throw new Error("Failed to get AI response");
  }
}

/* -------------------------------------------------------------
   ⚡ Streaming version for live token updates (/stream route)
---------------------------------------------------------------- */
export async function getChatStream(
  systemPrompt: string,
  history: { role: "user" | "assistant"; content: string }[],
  userContent: string
) {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...history,
    { role: "user", content: userContent },
  ];

  const completion = await openai.chat.completions.create({
    model: "gpt-5",
    messages,
    stream: true, // enables streaming
  });

  // yield text chunks as they arrive
  async function* streamChunks() {
    for await (const chunk of completion) {
      const token = chunk.choices[0]?.delta?.content || "";
      if (token) yield token;
    }
  }

  return streamChunks();
}
