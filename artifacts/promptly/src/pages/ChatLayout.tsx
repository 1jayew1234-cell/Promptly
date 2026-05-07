import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateGeminiConversation,
  useGetGeminiConversation,
  useUpdateGeminiConversation,
  getListGeminiConversationsQueryKey,
  getGetGeminiConversationQueryKey,
} from "@workspace/api-client-react";
import { Sidebar } from "@/components/Sidebar";
import { InputBar } from "@/components/InputBar";
import { MessageBubble } from "@/components/MessageBubble";
import { ThinkingIndicator } from "@/components/ThinkingIndicator";
import { HomeEmpty } from "@/components/HomeEmpty";
import { generateTitle } from "@/lib/utils";
import { toast } from "sonner";

interface Message {
  id: number;
  conversationId: number;
  role: "user" | "assistant";
  content: string;
  feedback: string | null;
  attachments?: string | null;
}

interface Attachment {
  mimeType: string;
  data: string;
}

export default function ChatLayout() {
  const { id } = useParams<{ id?: string }>();
  const convId = id ? parseInt(id, 10) : null;
  const [, setLocation] = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [streamingContent, setStreamingContent] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const abortRef = useRef<AbortController | null>(null);

  const { data: conversation } = useGetGeminiConversation(
    convId ?? 0,
    { query: { enabled: !!convId, queryKey: getGetGeminiConversationQueryKey(convId ?? 0) } }
  );

  const createConvMutation = useCreateGeminiConversation();
  const updateConvMutation = useUpdateGeminiConversation();

  useEffect(() => {
    if (conversation?.messages) {
      setMessages(
        conversation.messages.map((m) => ({
          id: m.id,
          conversationId: m.conversationId,
          role: m.role as "user" | "assistant",
          content: m.content,
          feedback: m.feedback ?? null,
          attachments: m.attachments ?? null,
        }))
      );
    } else if (!convId) {
      setMessages([]);
    }
  }, [conversation, convId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent, isThinking]);

  const sendMessage = useCallback(
    async (text: string, attachments: Attachment[], targetConvId: number) => {
      setIsThinking(true);
      setIsStreaming(false);
      setStreamingContent("");

      const userMsg: Message = {
        id: Date.now(),
        conversationId: targetConvId,
        role: "user",
        content: text,
        feedback: null,
        attachments: attachments.length > 0 ? JSON.stringify(attachments) : null,
      };
      setMessages((prev) => [...prev, userMsg]);

      abortRef.current = new AbortController();

      try {
        const resp = await fetch(`/api/gemini/conversations/${targetConvId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: text,
            attachments: attachments.length > 0 ? JSON.stringify(attachments) : undefined,
          }),
          signal: abortRef.current.signal,
        });

        if (!resp.ok || !resp.body) {
          throw new Error("Failed to send message");
        }

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let userMsgId: number | null = null;
        let fullContent = "";

        setIsThinking(false);
        setIsStreaming(true);

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const data = JSON.parse(line.slice(6)) as {
                content?: string;
                done?: boolean;
                userMessageId?: number;
                assistantMessageId?: number;
                error?: string;
              };
              if (data.userMessageId) {
                userMsgId = data.userMessageId;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === userMsg.id ? { ...m, id: userMsgId! } : m
                  )
                );
              }
              if (data.content) {
                fullContent += data.content;
                setStreamingContent(fullContent);
              }
              if (data.done) {
                const assistantMsg: Message = {
                  id: data.assistantMessageId ?? Date.now() + 1,
                  conversationId: targetConvId,
                  role: "assistant",
                  content: fullContent,
                  feedback: null,
                };
                setMessages((prev) => [...prev, assistantMsg]);
                setStreamingMsgId(assistantMsg.id);
                setStreamingContent("");
                setIsStreaming(false);
                queryClient.invalidateQueries({ queryKey: getGetGeminiConversationQueryKey(targetConvId) });
                queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
              }
              if (data.error) {
                throw new Error(data.error);
              }
            } catch (e) {
              if (e instanceof SyntaxError) continue;
              throw e;
            }
          }
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setIsThinking(false);
        setIsStreaming(false);
        setStreamingContent("");
        toast.error("Failed to get response. Please try again.");
      }
    },
    [queryClient]
  );

  const handleSend = async (text: string, attachments: Attachment[]) => {
    if (!text.trim() && attachments.length === 0) return;

    let targetConvId = convId;

    if (!targetConvId) {
      const newConv = await new Promise<{ id: number; title: string }>((resolve, reject) => {
        createConvMutation.mutate(
          { data: { title: generateTitle(text) || "New Chat" } },
          {
            onSuccess: (conv) => {
              queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
              resolve(conv);
            },
            onError: reject,
          }
        );
      });
      targetConvId = newConv.id;
      setLocation(`/chat/${newConv.id}`);
    } else if (messages.length === 0) {
      updateConvMutation.mutate(
        { id: targetConvId, data: { title: generateTitle(text) || "New Chat" } },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
          },
        }
      );
    }

    await sendMessage(text, attachments, targetConvId);
  };

  const handleRegenerate = async () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUserMsg || !convId) return;
    const lastAssistant = messages.findLast((m) => m.role === "assistant");
    if (lastAssistant) {
      setMessages((prev) => prev.filter((m) => m.id !== lastAssistant.id));
    }
    await sendMessage(lastUserMsg.content, [], convId);
  };

  const isBusy = isThinking || isStreaming;

  return (
    <div className="flex h-screen bg-background overflow-hidden" data-testid="chat-layout">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((p) => !p)}
        currentConvId={convId ?? undefined}
        onNewChat={() => {
          setMessages([]);
          setStreamingContent("");
        }}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        {!convId || messages.length === 0 ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <HomeEmpty />
            <div className="mt-auto">
              <InputBar onSend={handleSend} disabled={isBusy} />
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto py-6 space-y-1">
              {messages.map((msg, idx) => (
                <MessageBubble
                  key={msg.id}
                  {...msg}
                  isLast={idx === messages.length - 1}
                  onRegenerate={
                    msg.role === "assistant" && idx === messages.length - 1
                      ? handleRegenerate
                      : undefined
                  }
                />
              ))}
              {isThinking && <ThinkingIndicator />}
              {isStreaming && streamingContent && (
                <div className="px-4 py-3 max-w-3xl mx-auto w-full">
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 mt-0.5">
                      <span className="w-5 h-5 block rounded-full bg-primary/20 animate-pulse" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="prose-promptly text-sm">
                        {streamingContent}
                        <span className="cursor-blink inline-block w-0.5 h-4 bg-foreground ml-0.5 align-middle" />
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            <InputBar onSend={handleSend} disabled={isBusy} />
          </div>
        )}
      </div>
    </div>
  );
}
