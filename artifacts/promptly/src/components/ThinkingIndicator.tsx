import { PromptlyLogo } from "./PromptlyLogo";

export function ThinkingIndicator() {
  return (
    <div className="flex gap-3 px-4 py-3 max-w-3xl mx-auto w-full">
      <div className="flex-shrink-0 mt-0.5">
        <PromptlyLogo size={20} />
      </div>
      <div className="flex items-center gap-1 h-6">
        <span className="text-sm text-muted-foreground mr-1">Analysing</span>
        <span className="thinking-dot w-1.5 h-1.5 rounded-full bg-primary block" />
        <span className="thinking-dot w-1.5 h-1.5 rounded-full bg-primary block" />
        <span className="thinking-dot w-1.5 h-1.5 rounded-full bg-primary block" />
      </div>
    </div>
  );
}
