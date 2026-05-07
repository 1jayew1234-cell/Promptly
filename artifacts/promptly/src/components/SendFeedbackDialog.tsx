import { useState } from "react";
import { Monitor } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface SendFeedbackDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SendFeedbackDialog({ open, onClose }: SendFeedbackDialogProps) {
  const [feedback, setFeedback] = useState("");
  const [emailConsent, setEmailConsent] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!feedback.trim()) return;
    setSending(true);
    await new Promise((r) => setTimeout(r, 800));
    setSending(false);
    toast.success("Feedback sent — thank you!");
    setFeedback("");
    setEmailConsent(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md p-0 gap-0">
        <DialogHeader className="px-5 pt-5 pb-4 border-b border-border">
          <DialogTitle className="text-base font-semibold">Send feedback to Promptly</DialogTitle>
        </DialogHeader>
        <div className="px-5 py-4 space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground block mb-1.5">
              Describe your feedback <span className="text-muted-foreground font-normal">(required)</span>
            </label>
            <Textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Tell us what prompted this feedback…"
              className="min-h-[120px] resize-none text-sm"
              autoFocus
              data-testid="input-feedback"
            />
            <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
              Please don't include any sensitive information
            </p>
          </div>

          <div className="rounded-lg border border-border p-3">
            <p className="text-sm text-muted-foreground mb-2">
              A screenshot will help us better understand your feedback.
            </p>
            <button
              className="w-full flex items-center justify-center gap-2 border border-border rounded-lg py-2.5 text-sm text-foreground hover:bg-accent transition-colors"
              data-testid="btn-capture-screenshot"
            >
              <Monitor size={15} className="text-primary" />
              Capture screenshot
            </button>
          </div>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={emailConsent}
              onChange={(e) => setEmailConsent(e.target.checked)}
              className="mt-0.5 accent-primary"
              data-testid="checkbox-email-consent"
            />
            <span className="text-sm text-muted-foreground">
              We may email you for more information or updates
            </span>
          </label>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Some account and system information may be sent to Promptly. We will use it to fix problems and improve your experience.
          </p>
        </div>
        <div className="flex justify-end gap-3 px-5 pb-5 pt-2">
          <Button variant="outline" onClick={onClose} size="sm">Cancel</Button>
          <Button onClick={handleSend} disabled={!feedback.trim() || sending} size="sm" data-testid="btn-send-feedback">
            {sending ? "Sending…" : "Send"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
