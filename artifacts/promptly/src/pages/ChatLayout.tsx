import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Show, useClerk } from "@clerk/react";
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

const TYPEWRITER_CHARS_PER_TICK = 6;
const TYPEWRITER_INTERVAL_MS = 16;

export default function ChatLayout() {
  const { id } = useParams<{ id?: string }>();
  const convId = id ? parseInt(id, 10) : null;
  const [, setLocation] = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [targetContent, setTargetContent] = useState("");
  const [displayedContent, setDisplayedContent] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingDone, setStreamingDone] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const abortRef = useRef<AbortController | null>(null);
  const typewriterRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const displayedLenRef = useRef(0);
  const { openSignIn } = useClerk();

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
  }, [messages, displayedContent, isThinking]);

  const stopTypewriter = useCallback(() => {
    if (typewriterRef.current !== null) {
      clearInterval(typewriterRef.current);
      typewriterRef.current = null;
    }
  }, []);

  const startTypewriter = useCallback((fullText: string, onDone?: () => void) => {
    stopTypewriter();
    displayedLenRef.current = 0;
    setDisplayedContent("");

    typewriterRef.current = setInterval(() => {
      displayedLenRef.current = Math.min(
        displayedLenRef.current + TYPEWRITER_CHARS_PER_TICK,
        fullText.length
      );
      const slice = fullText.slice(0, displayedLenRef.current);
      setDisplayedContent(slice);
      if (displayedLenRef.current >= fullText.length) {
        stopTypewriter();
        onDone?.();
      }
    }, TYPEWRITER_INTERVAL_MS);
  }, [stopTypewriter]);

  useEffect(() => {
    if (!isStreaming) return;
    if (!targetContent) return;
    if (typewriterRef.current !== null) return;
    startTypewriter(targetContent);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStreaming]);

  useEffect(() => {
    if (!isStreaming) return;
    if (typewriterRef.current === null && targetContent) {
      startTypewriter(targetContent);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetContent]);

  useEffect(() => {
    if (!streamingDone) return;
    setStreamingDone(false);
  }, [streamingDone]);

  useEffect(() => {
    return () => stopTypewriter();
  }, [stopTypewriter]);

  const sendMessage = useCallback(
    async (text: string, attachments: Attachment[], targetConvId: number) => {
      setIsThinking(true);
      setIsStreaming(false);
      setStreamingDone(false);
      setTargetContent("");
      setDisplayedContent("");
      displayedLenRef.current = 0;
      stopTypewriter();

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

        if (!resp.ok || !resp.body) throw new Error("Failed to send message");

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let sseBuffer = "";
        let userMsgId: number | null = null;
        let fullContent = "";

        setIsThinking(false);
        setIsStreaming(true);

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          sseBuffer += decoder.decode(value, { stream: true });
          const lines = sseBuffer.split("\n");
          sseBuffer = lines.pop() ?? "";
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
                  prev.map((m) => (m.id === userMsg.id ? { ...m, id: userMsgId! } : m))
                );
              }
              if (data.content) {
                fullContent += data.content;
                setTargetContent(fullContent);
              }
              if (data.done) {
                const assistantMsg: Message = {
                  id: data.assistantMessageId ?? Date.now() + 1,
                  conversationId: targetConvId,
                  role: "assistant",
                  content: fullContent,
                  feedback: null,
                };
                const finalContent = fullContent;
                const finalMsg = assistantMsg;
                stopTypewriter();
                setDisplayedContent(finalContent);
                setTargetContent("");
                setIsStreaming(false);
                setMessages((prev) => [...prev, finalMsg]);
                queryClient.invalidateQueries({ queryKey: getGetGeminiConversationQueryKey(targetConvId) });
                queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
              }
              if (data.error) throw new Error(data.error);
            } catch (e) {
              if (e instanceof SyntaxError) continue;
              throw e;
            }
          }
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        stopTypewriter();
        setIsThinking(false);
        setIsStreaming(false);
        setTargetContent("");
        setDisplayedContent("");
        toast.error("Failed to get response. Please try again.");
      }
    },
    [queryClient, stopTypewriter]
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
        { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() }) }
      );
    }

    await sendMessage(text, attachments, targetConvId);
  };

  const handleRegenerate = async () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUserMsg || !convId) return;
    const lastAssistant = messages.findLast((m) => m.role === "assistant");
    if (lastAssistant) setMessages((prev) => prev.filter((m) => m.id !== lastAssistant.id));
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
          setTargetContent("");
          setDisplayedContent("");
          stopTypewriter();
        }}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        {!convId || messages.length === 0 ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <HomeEmpty onSuggestion={(text) => handleSend(text, [])} />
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
              {isStreaming && (
                <div className="px-4 py-3 max-w-3xl mx-auto w-full">
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 mt-1">
                      <div className="w-5 h-5 rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 opacity-90" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="prose-promptly text-sm leading-relaxed whitespace-pre-wrap break-words">
                        {displayedContent}
                        <span className="cursor-blink inline-block w-0.5 h-[1em] bg-current ml-0.5 align-middle opacity-80" />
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
