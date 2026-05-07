import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import {
  PanelLeftClose,
  PanelLeft,
  SquarePen,
  Search,
  Pin,
  Pencil,
  Trash2,
  MoreHorizontal,
  Settings,
  Activity,
  Flag,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListGeminiConversations,
  useCreateGeminiConversation,
  useUpdateGeminiConversation,
  useDeleteGeminiConversation,
  getListGeminiConversationsQueryKey,
} from "@workspace/api-client-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { groupConversationsByDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { PromptlyWordmark, PromptlyLogo } from "./PromptlyLogo";
import { toast } from "sonner";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  currentConvId?: number;
  onNewChat: () => void;
}

export function Sidebar({ collapsed, onToggle, currentConvId, onNewChat }: SidebarProps) {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [renameId, setRenameId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const renameInputRef = useRef<HTMLInputElement>(null);

  const { data: conversations = [] } = useListGeminiConversations();
  const createMutation = useCreateGeminiConversation();
  const updateMutation = useUpdateGeminiConversation();
  const deleteMutation = useDeleteGeminiConversation();

  const filtered = search.trim()
    ? conversations.filter((c) =>
        c.title.toLowerCase().includes(search.toLowerCase())
      )
    : conversations;

  const groups = groupConversationsByDate(filtered);

  const handleNewChat = () => {
    onNewChat();
    setLocation("/");
  };

  const startRename = (id: number, title: string) => {
    setRenameId(id);
    setRenameValue(title);
    setTimeout(() => renameInputRef.current?.select(), 50);
  };

  const confirmRename = () => {
    if (!renameId || !renameValue.trim()) return;
    updateMutation.mutate(
      { id: renameId, data: { title: renameValue.trim() } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
          setRenameId(null);
        },
        onError: () => toast.error("Failed to rename"),
      }
    );
  };

  const handlePin = (id: number, pinned: boolean) => {
    updateMutation.mutate(
      { id, data: { pinned: !pinned } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
          toast.success(pinned ? "Unpinned" : "Pinned");
        },
      }
    );
  };

  const handleDelete = (id: number) => {
    setDeleteId(id);
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    const wasActive = currentConvId === deleteId;
    deleteMutation.mutate(
      { id: deleteId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
          setDeleteId(null);
          if (wasActive) setLocation("/");
          toast.success("Chat deleted");
        },
        onError: () => toast.error("Failed to delete"),
      }
    );
  };

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-2 w-14 h-screen bg-sidebar border-r border-sidebar-border pt-4 flex-shrink-0" data-testid="sidebar-collapsed">
        <button onClick={onToggle} className="p-2 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors" data-testid="btn-expand-sidebar">
          <PanelLeft size={18} />
        </button>
        <button onClick={handleNewChat} className="p-2 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors" data-testid="btn-new-chat-collapsed">
          <SquarePen size={18} />
        </button>
        <div className="flex-1" />
        <button onClick={() => setSettingsOpen(true)} className="p-2 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors mb-4" data-testid="btn-settings-collapsed">
          <Settings size={18} />
        </button>
        <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      </div>
    );
  }

  return (
    <div
      className="flex flex-col w-64 h-screen bg-sidebar border-r border-sidebar-border flex-shrink-0"
      data-testid="sidebar"
    >
      <div className="flex items-center justify-between px-3 pt-4 pb-2">
        <button onClick={onToggle} className="p-1.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors" data-testid="btn-collapse-sidebar">
          <PanelLeftClose size={18} />
        </button>
        <button
          onClick={handleNewChat}
          className="p-1.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors"
          data-testid="btn-new-chat"
        >
          <SquarePen size={18} />
        </button>
      </div>

      <div className="px-3 mb-2">
        <div className="flex items-center gap-2 bg-sidebar-accent rounded-lg px-3 py-1.5">
          <Search size={14} className="text-muted-foreground flex-shrink-0" />
          <input
            type="search"
            placeholder="Search chats..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60 text-sidebar-foreground"
            data-testid="input-search"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-4 pb-2">
        {groups.length === 0 && (
          <div className="px-3 py-8 text-center text-xs text-muted-foreground">
            {search ? "No chats found" : "No conversations yet"}
          </div>
        )}

        {groups.map(({ label, items }) => (
          <div key={label}>
            <div className="px-3 py-1 text-xs font-medium text-muted-foreground/70 uppercase tracking-wider">
              {label}
            </div>
            {items.map((conv) => (
              <div
                key={conv.id}
                className={cn(
                  "sidebar-chat-item group",
                  currentConvId === conv.id && "active"
                )}
                onClick={() => setLocation(`/chat/${conv.id}`)}
                data-testid={`chat-item-${conv.id}`}
              >
                {conv.pinned && (
                  <Pin size={10} className="flex-shrink-0 text-primary mt-0.5" />
                )}
                {renameId === conv.id ? (
                  <input
                    ref={renameInputRef}
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={confirmRename}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") confirmRename();
                      if (e.key === "Escape") setRenameId(null);
                      e.stopPropagation();
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 bg-transparent outline-none text-sm border-b border-primary"
                    data-testid={`input-rename-${conv.id}`}
                  />
                ) : (
                  <span className="flex-1 truncate text-sm">{conv.title}</span>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-sidebar-accent transition-all flex-shrink-0"
                      onClick={(e) => e.stopPropagation()}
                      data-testid={`btn-chat-menu-${conv.id}`}
                    >
                      <MoreHorizontal size={14} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem
                      onClick={(e) => { e.stopPropagation(); handlePin(conv.id, conv.pinned); }}
                      data-testid={`menu-pin-${conv.id}`}
                    >
                      <Pin size={13} className="mr-2" />
                      {conv.pinned ? "Unpin" : "Pin"}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={(e) => { e.stopPropagation(); startRename(conv.id, conv.title); }}
                      data-testid={`menu-rename-${conv.id}`}
                    >
                      <Pencil size={13} className="mr-2" />
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={(e) => { e.stopPropagation(); handleDelete(conv.id); }}
                      data-testid={`menu-delete-${conv.id}`}
                    >
                      <Trash2 size={13} className="mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="border-t border-sidebar-border p-2 space-y-1">
        <button
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
          data-testid="btn-activity"
        >
          <Activity size={16} />
          Activity
        </button>
        <button
          onClick={() => setSettingsOpen(true)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
          data-testid="btn-settings"
        >
          <Settings size={16} />
          Settings and help
        </button>
      </div>

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <Dialog open={deleteId !== null} onOpenChange={(open) => { if (!open) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete conversation?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This will permanently delete this conversation and all its messages.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} data-testid="btn-confirm-delete">Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center gap-2">
              <PromptlyLogo size={20} />
              Settings & Help
            </div>
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-1 py-2">
          {[
            { label: "Keyboard shortcuts", icon: "⌨️" },
            { label: "Help & FAQ", icon: "?" },
            { label: "Privacy policy", icon: "🔒" },
            { label: "Terms of service", icon: "📋" },
          ].map((item) => (
            <button
              key={item.label}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm hover:bg-accent transition-colors text-left"
            >
              <span className="text-muted-foreground text-xs">{item.icon}</span>
              {item.label}
            </button>
          ))}
          <button
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm hover:bg-accent transition-colors text-left text-destructive"
            data-testid="btn-report-legal"
          >
            <Flag size={14} className="flex-shrink-0" />
            Report legal issue
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
