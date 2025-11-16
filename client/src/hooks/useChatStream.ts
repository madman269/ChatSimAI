import { useState } from "react";

export function useChatStream(personaId: string | undefined) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendMessageStream(content: string, onToken: (token: string) => void) {
    if (!personaId) return;
    setIsStreaming(true);
    setError(null);

    try {
      const res = await fetch(`/api/messages/${personaId}/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const part of parts) {
          if (part.startsWith("data: ")) {
            const data = part.slice(6);
            if (data === "[DONE]") return;
            onToken(data);
          }
        }
      }
    } catch (e: any) {
      console.error(e);
      setError(e.message);
    } finally {
      setIsStreaming(false);
    }
  }

  return { sendMessageStream, isStreaming, error };
}
