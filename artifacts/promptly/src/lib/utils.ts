import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return "Last week";
  if (days < 30) return "Last month";
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function groupConversationsByDate<T extends { updatedAt: string; pinned?: boolean }>(
  conversations: T[]
): Array<{ label: string; items: T[] }> {
  const pinned = conversations.filter((c) => c.pinned);
  const unpinned = conversations.filter((c) => !c.pinned);
  const groups: Record<string, T[]> = {};
  for (const conv of unpinned) {
    const label = formatDate(conv.updatedAt);
    if (!groups[label]) groups[label] = [];
    groups[label].push(conv);
  }
  const result: Array<{ label: string; items: T[] }> = [];
  if (pinned.length > 0) result.push({ label: "Pinned", items: pinned });
  const order = ["Today", "Yesterday", "Last week", "Last month"];
  for (const label of order) {
    if (groups[label]) result.push({ label, items: groups[label] });
    delete groups[label];
  }
  for (const [label, items] of Object.entries(groups)) {
    result.push({ label, items });
  }
  return result;
}

export function generateTitle(text: string): string {
  const stopWords = new Set(["a","an","the","and","or","but","in","on","at","to","for","of","with","by","is","it","this","that","was","are","be","have","do","will","would","could","should","can","may","might","i","me","my","we","you","your"]);
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));
  const titleWords = words.slice(0, 3);
  if (titleWords.length === 0) return text.slice(0, 30) || "New Chat";
  return titleWords.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}
