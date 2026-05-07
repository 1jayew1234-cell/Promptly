import { useUser } from "@clerk/react";

const suggestions = [
  { label: "Help me write", icon: "✏️" },
  { label: "Explain a concept", icon: "💡" },
  { label: "Debug my code", icon: "🐛" },
  { label: "Summarise text", icon: "📄" },
  { label: "Brainstorm ideas", icon: "🧠" },
  { label: "Plan my project", icon: "📋" },
];

interface HomeEmptyProps {
  onSuggestion?: (text: string) => void;
}

export function HomeEmpty({ onSuggestion }: HomeEmptyProps) {
  const { user, isLoaded } = useUser();
  const firstName = user?.firstName ?? user?.username ?? null;

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 pb-4 select-none">
      <div className="mb-6 text-center">
        <h1 className="text-4xl font-normal text-foreground/90 mb-2 tracking-tight">
          Hi{firstName ? (
            <> <span className="font-medium">{firstName}</span></>
          ) : (
            <> <span className="font-medium">there</span></>
          )}
        </h1>
        <p className="text-2xl font-light text-muted-foreground tracking-tight">
          Where should we start?
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2 max-w-xl mt-4">
        {suggestions.map((s) => (
          <button
            key={s.label}
            onClick={() => onSuggestion?.(s.label)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-border bg-card/50 hover:bg-card hover:border-primary/30 transition-all text-sm text-foreground/80 hover:text-foreground"
            data-testid={`suggestion-${s.label.toLowerCase().replace(/\s/g, "-")}`}
          >
            <span className="text-base leading-none">{s.icon}</span>
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
