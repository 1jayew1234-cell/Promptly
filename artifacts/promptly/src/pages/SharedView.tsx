import { useParams, Link } from "wouter";
import { useGetSharedConversation } from "@workspace/api-client-react";
import { MessageBubble } from "@/components/MessageBubble";
import { PromptlyWordmark } from "@/components/PromptlyLogo";
import { ExternalLink } from "lucide-react";

export default function SharedView() {
  const { token } = useParams<{ token: string }>();
  const { data: conversation, isLoading, isError } = useGetSharedConversation(token ?? "");

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-muted-foreground text-sm">
          <span className="thinking-dot w-2 h-2 rounded-full bg-primary block" />
          <span className="thinking-dot w-2 h-2 rounded-full bg-primary block" />
          <span className="thinking-dot w-2 h-2 rounded-full bg-primary block" />
        </div>
      </div>
    );
  }

  if (isError || !conversation) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background text-foreground">
        <h1 className="text-2xl font-light">Conversation not found</h1>
        <p className="text-muted-foreground text-sm">This shared conversation may have been deleted or the link is invalid.</p>
        <Link href="/" className="text-primary text-sm underline underline-offset-2">Open Promptly</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <PromptlyWordmark />
          <div className="flex items-center gap-4">
            <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full" data-testid="shared-banner">
              Shared conversation — view only
            </span>
            <Link href="/" className="flex items-center gap-1.5 text-xs text-primary hover:opacity-80 transition-opacity">
              <ExternalLink size={12} />
              Open Promptly
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 py-8">
        <div className="max-w-3xl mx-auto">
          <h1 className="px-4 text-xl font-medium mb-6 text-foreground/80" data-testid="shared-title">
            {conversation.title}
          </h1>
          <div className="space-y-1">
            {conversation.messages.map((msg, idx) => (
              <MessageBubble
                key={msg.id}
                id={msg.id}
                conversationId={conversation.id}
                role={msg.role as "user" | "assistant"}
                content={msg.content}
                feedback={msg.feedback ?? null}
                attachments={msg.attachments ?? null}
                isLast={idx === conversation.messages.length - 1}
              />
            ))}
          </div>
        </div>
      </main>

      <footer className="border-t border-border py-4">
        <p className="text-center text-xs text-muted-foreground">
          Shared via <span className="text-primary">Promptly</span> — AI can make mistakes. Check its responses.
        </p>
      </footer>
    </div>
  );
}
