import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { PromptlyLogo } from "./PromptlyLogo";
import { MessageToolbar } from "./MessageToolbar";
import { cn } from "@/lib/utils";

interface Attachment {
  mimeType: string;
  data: string;
}

interface MessageBubbleProps {
  id: number;
  conversationId: number;
  role: "user" | "assistant";
  content: string;
  feedback: string | null;
  attachments?: string | null;
  isLast?: boolean;
  isStreaming?: boolean;
  onRegenerate?: () => void;
}

function CodeBlock({ children, className }: { children?: React.ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  const code = String(children ?? "").replace(/\n$/, "");
  const isInline = !className;

  if (isInline) {
    return (
      <code className="font-mono text-sm bg-muted px-1.5 py-0.5 rounded text-primary">
        {children}
      </code>
    );
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group rounded-lg overflow-hidden bg-muted/70 border border-border my-3">
      <div className="flex items-center justify-between px-4 py-2 bg-muted/50 border-b border-border">
        <span className="text-xs text-muted-foreground font-mono">
          {className?.replace("language-", "") ?? "code"}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto">
        <code className="font-mono text-sm text-foreground">{code}</code>
      </pre>
    </div>
  );
}

export function MessageBubble({
  id,
  conversationId,
  role,
  content,
  feedback,
  attachments,
  isLast,
  isStreaming,
  onRegenerate,
}: MessageBubbleProps) {
  const parsedAttachments: Attachment[] = (() => {
    if (!attachments) return [];
    try { return JSON.parse(attachments) as Attachment[]; }
    catch { return []; }
  })();

  if (role === "user") {
    return (
      <div className="flex justify-end px-4 py-2 max-w-3xl mx-auto w-full" data-testid={`message-user-${id}`}>
        <div className="max-w-[75%]">
          {parsedAttachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2 justify-end">
              {parsedAttachments.map((att, i) => (
                att.mimeType.startsWith("image/") && (
                  <img
                    key={i}
                    src={`data:${att.mimeType};base64,${att.data}`}
                    alt="attachment"
                    className="max-w-48 max-h-48 rounded-lg object-cover border border-border"
                  />
                )
              ))}
            </div>
          )}
          <div className="bg-secondary/60 rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed">
            {content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-3 max-w-3xl mx-auto w-full" data-testid={`message-assistant-${id}`}>
      <div className="flex gap-3">
        <div className="flex-shrink-0 mt-0.5">
          <PromptlyLogo size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <div className={cn("prose-promptly text-sm", isStreaming && "")}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code: ({ className, children, ...props }) => (
                  <CodeBlock className={className} {...props}>{children}</CodeBlock>
                ),
                pre: ({ children }) => <>{children}</>,
              }}
            >
              {content}
            </ReactMarkdown>
            {isStreaming && (
              <span className="cursor-blink inline-block w-0.5 h-4 bg-foreground ml-0.5 align-middle" />
            )}
          </div>
          {!isStreaming && (
            <MessageToolbar
              messageId={id}
              conversationId={conversationId}
              content={content}
              currentFeedback={feedback}
              onRegenerate={isLast ? onRegenerate : undefined}
            />
          )}
        </div>
      </div>
    </div>
  );
}
