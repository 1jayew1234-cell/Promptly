import { useState } from "react";
import {
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Share2,
  Copy,
  MoreHorizontal,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import {
  useSubmitGeminiMessageFeedback,
  useShareGeminiConversation,
  getListGeminiConversationsQueryKey,
  getGetGeminiConversationQueryKey,
} from "@workspace/api-client-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface MessageToolbarProps {
  messageId: number;
  conversationId: number;
  content: string;
  currentFeedback: string | null;
  onRegenerate?: () => void;
}

export function MessageToolbar({
  messageId,
  conversationId,
  content,
  currentFeedback,
  onRegenerate,
}: MessageToolbarProps) {
  const [copied, setCopied] = useState(false);
  const queryClient = useQueryClient();
  const feedbackMutation = useSubmitGeminiMessageFeedback();
  const shareMutation = useShareGeminiConversation();

  const handleFeedback = (feedback: string) => {
    if (currentFeedback === feedback) return;
    feedbackMutation.mutate(
      { id: conversationId, data: { messageId, feedback } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetGeminiConversationQueryKey(conversationId) });
          toast.success(feedback === "thumbsup" ? "Glad that was helpful!" : "Thanks for the feedback");
        },
      }
    );
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    shareMutation.mutate(
      { id: conversationId },
      {
        onSuccess: (data) => {
          navigator.clipboard.writeText(data.shareUrl);
          queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
          toast.success("Share link copied to clipboard");
        },
        onError: () => toast.error("Failed to generate share link"),
      }
    );
  };

  return (
    <div className="flex items-center gap-0.5 mt-1 ml-9" data-testid="message-toolbar">
      <button
        className={cn("message-toolbar-btn", currentFeedback === "thumbsup" && "text-primary bg-primary/10")}
        onClick={() => handleFeedback("thumbsup")}
        title="Helpful"
        data-testid="btn-thumbsup"
      >
        <ThumbsUp size={14} />
      </button>
      <button
        className={cn("message-toolbar-btn", currentFeedback === "thumbsdown" && "text-destructive bg-destructive/10")}
        onClick={() => handleFeedback("thumbsdown")}
        title="Not helpful"
        data-testid="btn-thumbsdown"
      >
        <ThumbsDown size={14} />
      </button>
      {onRegenerate && (
        <button
          className="message-toolbar-btn"
          onClick={onRegenerate}
          title="Regenerate response"
          data-testid="btn-regenerate"
        >
          <RefreshCw size={14} />
        </button>
      )}
      <button
        className="message-toolbar-btn"
        onClick={handleShare}
        title="Share conversation"
        data-testid="btn-share"
      >
        <Share2 size={14} />
      </button>
      <button
        className="message-toolbar-btn"
        onClick={handleCopy}
        title="Copy to clipboard"
        data-testid="btn-copy"
      >
        {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="message-toolbar-btn" title="More options" data-testid="btn-more">
            <MoreHorizontal size={14} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-40">
          <DropdownMenuItem onClick={handleCopy}>Copy text</DropdownMenuItem>
          <DropdownMenuItem onClick={handleShare}>Share</DropdownMenuItem>
          <DropdownMenuItem onClick={onRegenerate} disabled={!onRegenerate}>Regenerate</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
