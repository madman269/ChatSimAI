import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Send, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Message, Persona } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

export default function Chat() {
  const [, params] = useRoute("/chat/:personaId");
  const [, setLocation] = useLocation();
  const personaId = params?.personaId;
  const [messageText, setMessageText] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: persona, isLoading: personaLoading } = useQuery<Persona>({
    queryKey: ["/api/personas", personaId],
    queryFn: async () => {
      const res = await fetch(`/api/personas/${personaId}`);
      if (!res.ok) throw new Error("Failed to fetch persona");
      return res.json();
    },
    enabled: !!personaId,
  });

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["/api/messages", personaId],
    queryFn: async () => {
      const res = await fetch(`/api/messages/${personaId}`);
      if (!res.ok) throw new Error("Failed to fetch messages");
      return res.json();
    },
    enabled: !!personaId,
  });

  // 🧠 Streaming helper
  async function sendMessageStream(content: string) {
    if (!personaId) return;
    setIsStreaming(true);
    setStreamingText("");

    try {
      const res = await fetch(`/api/messages/${personaId}/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!res.ok || !res.body) throw new Error("Stream request failed");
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
            if (data === "[DONE]") {
              setIsStreaming(false);
              await queryClient.invalidateQueries({ queryKey: ["/api/messages", personaId] });
              return;
            }
            setStreamingText((t) => t + data);
            queryClient.setQueryData<Message[]>(["/api/messages", personaId], (prev = []) =>
              prev.map((m) =>
                m.id === "streaming" ? { ...m, content: (m.content || "") + data } : m
              )
            );
          }
        }
      }
    } catch (err) {
      console.error(err);
      setIsStreaming(false);
    }
  }

  // 🪄 Send message (with optimistic UI + streaming)
  const handleSend = async () => {
    if (!messageText.trim() || isStreaming) return;

    const userContent = messageText.trim();
    setMessageText("");

    // Optimistic user message
    queryClient.setQueryData<Message[]>(["/api/messages", personaId], (prev = []) => [
      ...prev,
      {
        id: Date.now().toString(),
        content: userContent,
        isUser: "true",
        createdAt: new Date().toISOString(),
      },
    ]);

    // Placeholder AI bubble
    queryClient.setQueryData<Message[]>(["/api/messages", personaId], (prev = []) => [
      ...prev,
      {
        id: "streaming",
        content: "",
        isUser: "false",
        createdAt: new Date().toISOString(),
      },
    ]);

    await sendMessageStream(userContent);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingText]);

  if (!personaId) {
    setLocation("/");
    return null;
  }

  const isLoading = personaLoading || messagesLoading;

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="h-14 border-b flex items-center gap-3 px-2 flex-shrink-0">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/")} data-testid="button-back">
          <ChevronLeft className="w-6 h-6" />
        </Button>

        {personaLoading ? (
          <div className="flex items-center gap-3 flex-1">
            <Skeleton className="w-10 h-10 rounded-full" />
            <Skeleton className="h-4 w-32" />
          </div>
        ) : persona ? (
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar className="w-10 h-10 flex-shrink-0">
              <AvatarImage src={persona.avatar} alt={persona.name} />
              <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                {persona.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold truncate" data-testid="text-persona-name">
                {persona.name}
              </h2>
              <p className="text-xs text-muted-foreground truncate">{persona.description}</p>
            </div>
          </div>
        ) : null}
      </header>

      {/* Messages Area */}
      <ScrollArea className="flex-1 px-4 py-4">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className={i % 2 === 0 ? "flex justify-end" : ""}>
                <Skeleton className={`h-16 ${i % 2 === 0 ? "w-[70%]" : "w-[60%]"} rounded-2xl`} />
              </div>
            ))}
          </div>
        ) : messages && messages.length > 0 ? (
          <div className="space-y-2 pb-4">
            {messages.map((message, index) => {
              const isUser = message.isUser === "true";
              const showTimestamp =
                index === messages.length - 1 || messages[index + 1]?.isUser !== message.isUser;

              return (
                <div key={message.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[70%] ${isUser ? "ml-auto" : "mr-auto"}`}>
                    <div
                      className={`rounded-2xl px-4 py-2 ${
                        isUser
                          ? "bg-message-sent text-primary-foreground"
                          : "bg-message-received text-foreground"
                      }`}
                      data-testid={`message-${message.id}`}
                    >
                      <p className="text-base leading-relaxed break-words">{message.content}</p>
                    </div>
                    {showTimestamp && (
                      <p
                        className={`text-xs text-muted-foreground mt-1 ${
                          isUser ? "text-right" : "text-left"
                        }`}
                      >
                        {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Live streaming message */}
            {isStreaming && (
              <div className="flex justify-start">
                <div className="max-w-[70%] mr-auto bg-message-received rounded-2xl px-4 py-2">
                  <p className="text-base leading-relaxed break-words">
                    {streamingText || (
                      <span className="flex gap-1">
                        <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" />
                      </span>
                    )}
                  </p>
                </div>
              </div>
            )}

            <div ref={scrollRef} />
          </div>
        ) : (
          <div className="flex flex-col h-full items-center justify-center text-sm text-muted-foreground">
            Send a message to start the conversation
          </div>
        )}
      </ScrollArea>

      {/* Input Bar */}
      <div className="border-t p-3 flex gap-2 flex-shrink-0">
        <Input
          type="text"
          placeholder="Send message"
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          onKeyPress={handleKeyPress}
          disabled={isStreaming}
          className="flex-1 rounded-full bg-muted border-0 focus-visible:ring-1 focus-visible:ring-ring"
          data-testid="input-message"
        />
        <Button
          size="icon"
          onClick={handleSend}
          disabled={!messageText.trim() || isStreaming}
          className="rounded-full flex-shrink-0"
          data-testid="button-send"
        >
          {isStreaming ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </Button>
      </div>
    </div>
  );
}
