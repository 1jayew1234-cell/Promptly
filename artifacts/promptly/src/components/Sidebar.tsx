import { useState, useRef } from "react";
import { useLocation } from "wouter";
import {
  Menu,
  SquarePen,
  Search,
  Pin,
  Pencil,
  Trash2,
  MoreHorizontal,
  HelpCircle,
  Flag,
  MessageSquareHeart,
  Brain,
  ChevronRight,
  LogOut,
  UserCircle,
  Moon,
  Sun,
  Activity,
  Settings,
  Shield,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useUser, useClerk } from "@clerk/react";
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
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { groupConversationsByDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useTheme } from "@/context/ThemeContext";
import { SendFeedbackDialog } from "./SendFeedbackDialog";
import { PersonalContext } from "@/pages/PersonalContext";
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
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [personalContextOpen, setPersonalContextOpen] = useState(false);
  const queryClient = useQueryClient();
  const renameInputRef = useRef<HTMLInputElement>(null);
  const { theme, toggleTheme } = useTheme();
  const { user } = useUser();
  const { signOut } = useClerk();

  const { data: conversations = [] } = useListGeminiConversations();
  const updateMutation = useUpdateGeminiConversation();
  const deleteMutation = useDeleteGeminiConversation();

  const filtered = search.trim()
    ? conversations.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))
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

  const handleSignOut = async () => {
    await signOut();
    setLocation("/");
  };

  const userInitials = user
    ? (user.firstName?.[0] ?? "") + (user.lastName?.[0] ?? user.firstName?.[1] ?? "")
    : "?";
  const userDisplayName = user?.fullName ?? user?.username ?? user?.primaryEmailAddress?.emailAddress ?? "User";

  const CollapsedView = (
    <div className="flex flex-col items-center gap-1 w-14 h-screen bg-sidebar border-r border-sidebar-border pt-3 flex-shrink-0" data-testid="sidebar-collapsed">
      <button onClick={onToggle} className="p-2.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors" title="Expand sidebar">
        <Menu size={18} />
      </button>
      <button onClick={handleNewChat} className="p-2.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors" title="New chat">
        <SquarePen size={18} />
      </button>
      <div className="flex-1" />
      <button onClick={toggleTheme} className="p-2.5 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors mb-1" title="Toggle theme">
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      {user?.hasImage ? (
        <img src={user.imageUrl} alt={userDisplayName} className="w-8 h-8 rounded-full object-cover border border-sidebar-border mb-4 cursor-pointer" title={userDisplayName} />
      ) : (
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary mb-4 cursor-pointer" title={userDisplayName}>
          {userInitials.toUpperCase() || "?"}
        </div>
      )}
      <SendFeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <PersonalContext open={personalContextOpen} onClose={() => setPersonalContextOpen(false)} />
    </div>
  );

  if (collapsed) return CollapsedView;

  return (
    <div className="flex flex-col w-64 h-screen bg-sidebar border-r border-sidebar-border flex-shrink-0" data-testid="sidebar">
      <div className="flex items-center justify-between px-3 pt-3 pb-1">
        <button onClick={onToggle} className="p-2 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors" data-testid="btn-collapse-sidebar">
          <Menu size={18} />
        </button>
        <button onClick={handleNewChat} className="p-2 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors" data-testid="btn-new-chat" title="New chat">
          <SquarePen size={18} />
        </button>
      </div>

      <div className="px-3 mb-2">
        <div className="flex items-center gap-2 bg-sidebar-accent rounded-xl px-3 py-1.5">
          <Search size={13} className="text-muted-foreground flex-shrink-0" />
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

      <div className="flex-1 overflow-y-auto px-2 space-y-3 pb-2">
        {groups.length === 0 && (
          <div className="px-3 py-8 text-center text-xs text-muted-foreground">
            {search ? "No chats found" : "No conversations yet"}
          </div>
        )}

        {groups.map(({ label, items }) => (
          <div key={label}>
            <div className="px-3 py-1 text-xs font-medium text-muted-foreground/60 uppercase tracking-wider">
              {label === "Today" || label === "Yesterday" || label === "Last week" || label === "Last month" || label === "Pinned"
                ? label
                : "Chats"}
            </div>
            {items.map((conv) => (
              <div
                key={conv.id}
                className={cn("sidebar-chat-item group", currentConvId === conv.id && "active")}
                onClick={() => setLocation(`/chat/${conv.id}`)}
                data-testid={`chat-item-${conv.id}`}
              >
                {conv.pinned && <Pin size={10} className="flex-shrink-0 text-primary mt-0.5" />}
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
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handlePin(conv.id, conv.pinned); }}>
                      <Pin size={13} className="mr-2" />
                      {conv.pinned ? "Unpin" : "Pin"}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); startRename(conv.id, conv.title); }}>
                      <Pencil size={13} className="mr-2" />
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={(e) => { e.stopPropagation(); setDeleteId(conv.id); }}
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

      <div className="border-t border-sidebar-border p-2 space-y-0.5">
        <button
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
          onClick={() => toast.info("Activity log coming soon")}
          data-testid="btn-activity"
        >
          <Activity size={16} className="text-muted-foreground" />
          Activity
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
              data-testid="btn-settings-menu"
            >
              <Settings size={16} className="text-muted-foreground" />
              Settings and help
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56 mb-1">
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="gap-2">
                <HelpCircle size={14} />
                Help
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-44">
                <DropdownMenuItem onClick={() => toast.info("Help Centre coming soon")}>
                  <HelpCircle size={13} className="mr-2" />
                  Help Centre
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => toast.info("Privacy policy coming soon")}>
                  <Shield size={13} className="mr-2" />
                  Privacy
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem onClick={() => setFeedbackOpen(true)}>
              <MessageSquareHeart size={14} className="mr-2" />
              Send feedback
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setPersonalContextOpen(true)}>
              <Brain size={14} className="mr-2" />
              Personal context
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={toggleTheme}>
              {theme === "dark" ? <Sun size={14} className="mr-2" /> : <Moon size={14} className="mr-2" />}
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={handleSignOut}>
              <LogOut size={14} className="mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="border-t border-sidebar-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center gap-3 rounded-xl hover:bg-sidebar-accent px-2 py-2 transition-colors" data-testid="btn-profile">
              {user?.hasImage ? (
                <img src={user.imageUrl} alt={userDisplayName} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary flex-shrink-0">
                  {userInitials.toUpperCase() || "?"}
                </div>
              )}
              <div className="flex-1 text-left min-w-0">
                <p className="text-sm font-medium truncate text-sidebar-foreground">{userDisplayName}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.primaryEmailAddress?.emailAddress ?? ""}</p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-52 mb-1">
            <DropdownMenuItem onClick={() => toast.info("Profile settings coming soon")}>
              <UserCircle size={14} className="mr-2" />
              Edit profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setPersonalContextOpen(true)}>
              <Brain size={14} className="mr-2" />
              Personal context
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={handleSignOut}>
              <LogOut size={14} className="mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <SendFeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <PersonalContext open={personalContextOpen} onClose={() => setPersonalContextOpen(false)} />

      <Dialog open={deleteId !== null} onOpenChange={(open) => { if (!open) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete conversation?</DialogTitle></DialogHeader>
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
