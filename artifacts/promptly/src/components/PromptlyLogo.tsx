import { cn } from "@/lib/utils";

interface PromptlyLogoProps {
  className?: string;
  size?: number;
}

export function PromptlyLogo({ className, size = 28 }: PromptlyLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="logo-grad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="hsl(262 83% 70%)" />
          <stop offset="100%" stopColor="hsl(220 83% 65%)" />
        </linearGradient>
      </defs>
      <path
        d="M14 2C7.373 2 2 7.373 2 14s5.373 12 12 12 12-5.373 12-12S20.627 2 14 2z"
        fill="url(#logo-grad)"
        opacity="0.15"
      />
      <path
        d="M14 6l2.8 5.6H20l-4 3.2 1.6 5.2L14 17l-3.6 3 1.6-5.2-4-3.2h3.2L14 6z"
        fill="url(#logo-grad)"
      />
    </svg>
  );
}

export function PromptlyWordmark({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <PromptlyLogo size={24} />
      <span className="font-semibold text-base tracking-tight">Promptly</span>
    </div>
  );
}
