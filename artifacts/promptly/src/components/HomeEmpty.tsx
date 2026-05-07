import { PromptlyLogo } from "./PromptlyLogo";

const suggestions = [
  { label: "Help me write", description: "Draft emails, essays, or creative content" },
  { label: "Explain this", description: "Break down complex topics simply" },
  { label: "Debug code", description: "Find and fix issues in your code" },
  { label: "Summarize", description: "Condense long text into key points" },
];

export function HomeEmpty() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 pb-4 select-none">
      <div className="mb-4">
        <PromptlyLogo size={52} />
      </div>
      <h1 className="text-4xl font-light text-foreground/80 mb-1 tracking-tight">
        Where should we start?
      </h1>
      <p className="text-muted-foreground text-sm mb-12">
        Ask anything — I'm ready to help.
      </p>

      <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
        {suggestions.map((s) => (
          <button
            key={s.label}
            className="px-4 py-2.5 rounded-full border border-border bg-card/50 hover:bg-card hover:border-primary/30 transition-all text-sm text-foreground/80 hover:text-foreground"
            data-testid={`suggestion-${s.label.toLowerCase().replace(/\s/g, "-")}`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
