import { useState, useRef, useCallback, useEffect } from "react";
import {
  Plus,
  Mic,
  MicOff,
  Send,
  ImageIcon,
  FileText,
  Camera,
  X,
  ArrowUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface Attachment {
  mimeType: string;
  data: string;
  name: string;
}

interface InputBarProps {
  onSend: (text: string, attachments: Omit<Attachment, "name">[]) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function InputBar({ onSend, disabled, placeholder }: InputBarProps) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [text]);

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;
    onSend(trimmed, attachments.map(({ name: _n, ...rest }) => rest));
    setText("");
    setAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }, [text, attachments, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileUpload = (accept: string) => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept;
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    for (const file of files) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        const base64 = result.split(",")[1];
        setAttachments((prev) => [
          ...prev,
          { mimeType: file.type, data: base64, name: file.name },
        ]);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const toggleVoice = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }
    type SpeechRecognitionCtor = new () => {
      continuous: boolean;
      interimResults: boolean;
      onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onend: (() => void) | null;
      onerror: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const win = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast.error("Voice input is not supported in this browser");
      return;
    }
    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => Array.from(r)[0].transcript)
        .join("");
      setText(transcript);
    };
    recognition.onend = () => setIsRecording(false);
    recognition.onerror = () => {
      setIsRecording(false);
      toast.error("Voice recognition error");
    };
    recognition.start();
    recognitionRef.current = recognition;
    setIsRecording(true);
  };

  const openCamera = async () => {
    setCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      toast.error("Could not access camera");
      setCameraOpen(false);
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d")?.drawImage(videoRef.current, 0, 0);
    const base64 = canvas.toDataURL("image/jpeg").split(",")[1];
    setAttachments((prev) => [
      ...prev,
      { mimeType: "image/jpeg", data: base64, name: "camera-capture.jpg" },
    ]);
    closeCamera();
    toast.success("Photo captured");
  };

  const closeCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const removeAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const canSend = (text.trim().length > 0 || attachments.length > 0) && !disabled;

  return (
    <div className="px-4 pb-4 max-w-3xl mx-auto w-full">
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {attachments.map((att, i) => (
            <div key={i} className="relative group" data-testid={`attachment-${i}`}>
              {att.mimeType.startsWith("image/") ? (
                <img
                  src={`data:${att.mimeType};base64,${att.data}`}
                  alt={att.name}
                  className="w-16 h-16 rounded-lg object-cover border border-border"
                />
              ) : (
                <div className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2 text-xs text-muted-foreground border border-border">
                  <FileText size={14} />
                  <span className="max-w-24 truncate">{att.name}</span>
                </div>
              )}
              <button
                onClick={() => removeAttachment(i)}
                className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X size={10} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className={cn(
        "flex flex-col gap-0 bg-card rounded-2xl border border-border transition-all",
        "focus-within:border-primary/40 focus-within:shadow-[0_0_0_3px_hsl(var(--primary)/0.08)]"
      )}>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder ?? "Ask Promptly anything..."}
          rows={1}
          disabled={disabled}
          data-testid="input-message"
          className={cn(
            "w-full resize-none bg-transparent px-4 pt-4 pb-2 text-sm outline-none",
            "placeholder:text-muted-foreground/60 disabled:opacity-50",
            "min-h-[52px] max-h-[200px]"
          )}
        />
        <div className="flex items-center justify-between px-3 pb-3 pt-1">
          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="h-8 w-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                  data-testid="btn-attachment-menu"
                >
                  <Plus size={16} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuItem onClick={() => handleFileUpload("image/*")} data-testid="menu-upload-image">
                  <ImageIcon size={14} className="mr-2" />
                  Upload image
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleFileUpload(".pdf,.txt,.md,.csv,.json,.doc,.docx")} data-testid="menu-upload-file">
                  <FileText size={14} className="mr-2" />
                  Upload file
                </DropdownMenuItem>
                <DropdownMenuItem onClick={openCamera} data-testid="menu-camera">
                  <Camera size={14} className="mr-2" />
                  Camera
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={toggleVoice}
              className={cn(
                "h-8 w-8 rounded-xl flex items-center justify-center transition-colors",
                isRecording
                  ? "text-destructive bg-destructive/10 animate-pulse"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
              title={isRecording ? "Stop recording" : "Voice input"}
              data-testid="btn-voice"
            >
              {isRecording ? <MicOff size={15} /> : <Mic size={15} />}
            </button>
            <button
              onClick={handleSend}
              disabled={!canSend}
              className={cn(
                "h-8 w-8 rounded-xl flex items-center justify-center transition-all",
                canSend
                  ? "bg-primary text-primary-foreground hover:opacity-90"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
              data-testid="btn-send"
            >
              <ArrowUp size={15} />
            </button>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground/60 mt-2.5" data-testid="disclaimer">
        Promptly is an AI and can make mistakes. Check its responses.
      </p>

      <Dialog open={cameraOpen} onOpenChange={(open) => { if (!open) closeCamera(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Camera</DialogTitle>
          </DialogHeader>
          <div className="rounded-xl overflow-hidden bg-black aspect-video">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          </div>
          <div className="flex gap-3 justify-center">
            <button
              onClick={capturePhoto}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
              data-testid="btn-capture-photo"
            >
              Capture
            </button>
            <button
              onClick={closeCamera}
              className="px-6 py-2 bg-muted text-foreground rounded-xl text-sm hover:bg-accent transition-colors"
            >
              Cancel
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
