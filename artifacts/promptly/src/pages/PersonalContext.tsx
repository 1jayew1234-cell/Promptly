import { useState } from "react";
import { ArrowLeft, Plus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface PersonalContextProps {
  open: boolean;
  onClose: () => void;
}

interface Instruction {
  id: string;
  text: string;
}

export function PersonalContext({ open, onClose }: PersonalContextProps) {
  const [memoryEnabled, setMemoryEnabled] = useState(false);
  const [instructionsEnabled, setInstructionsEnabled] = useState(true);
  const [instructions, setInstructions] = useState<Instruction[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [newInstruction, setNewInstruction] = useState("");

  const handleAddInstruction = () => {
    if (!newInstruction.trim()) return;
    setInstructions((prev) => [
      ...prev,
      { id: Date.now().toString(), text: newInstruction.trim() },
    ]);
    setNewInstruction("");
    setAddOpen(false);
  };

  const removeInstruction = (id: string) => {
    setInstructions((prev) => prev.filter((i) => i.id !== id));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto p-0">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-sidebar-border sticky top-0 bg-card z-10 flex-row items-center gap-3 space-y-0">
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground flex-shrink-0">
            <ArrowLeft size={18} />
          </button>
          <DialogTitle className="text-lg font-semibold">Personal context</DialogTitle>
        </DialogHeader>

        <div className="px-6 py-4">
          <p className="text-sm text-muted-foreground mb-6">
            Get a personalised experience with memory of your past chats. Also, customise Promptly's responses by giving it instructions.{" "}
            <button className="text-primary hover:underline text-sm">Learn more</button>
          </p>

          <div className="flex items-start justify-between py-4 border-b border-border">
            <div className="flex-1 pr-8">
              <h3 className="font-semibold text-base mb-1">Memory</h3>
              <p className="text-sm text-muted-foreground">
                Promptly learns from your past chats to understand more about you.{" "}
                <em className="text-muted-foreground/70">Coming soon.</em>
              </p>
              <button className="text-primary text-sm hover:underline mt-1">Manage and delete</button>{" "}
              <span className="text-sm text-muted-foreground">your past chats at any time.</span>
            </div>
            <button
              onClick={() => setMemoryEnabled((v) => !v)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition-colors duration-200 focus:outline-none ${
                memoryEnabled ? "bg-primary" : "bg-muted"
              }`}
              data-testid="toggle-memory"
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 mt-0.5 ${
                  memoryEnabled ? "translate-x-5 ml-0.5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          <div className="py-4 border-b border-border">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1 pr-8">
                <h3 className="font-semibold text-base mb-1">Your instructions for Promptly</h3>
                <p className="text-sm text-muted-foreground">
                  Customise how Promptly responds to you by giving it instructions.{" "}
                  <button className="text-primary hover:underline">Learn more</button>
                </p>
                <p className="text-sm text-muted-foreground mt-1">Examples:</p>
                <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-0.5">
                  <li>Start responses with a TL;DR summary</li>
                  <li>Use bullet points for long paragraphs</li>
                </ul>
              </div>
              <button
                onClick={() => setInstructionsEnabled((v) => !v)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition-colors duration-200 focus:outline-none ${
                  instructionsEnabled ? "bg-primary" : "bg-muted"
                }`}
                data-testid="toggle-instructions"
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 mt-0.5 ${
                    instructionsEnabled ? "translate-x-5 ml-0.5" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            <button
              onClick={() => setAddOpen(true)}
              className="flex items-center gap-2 px-5 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity mt-4"
              data-testid="btn-add-instruction"
            >
              <Plus size={16} />
              Add
            </button>

            {instructions.length === 0 && (
              <p className="text-center text-sm text-muted-foreground mt-6 py-4">
                You haven't asked Promptly to save anything about you yet
              </p>
            )}

            {instructions.length > 0 && (
              <div className="mt-4 space-y-2">
                {instructions.map((inst) => (
                  <div
                    key={inst.id}
                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/40 border border-border"
                  >
                    <p className="flex-1 text-sm">{inst.text}</p>
                    <button
                      onClick={() => removeInstruction(inst.id)}
                      className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>

      <Dialog open={addOpen} onOpenChange={(o) => { if (!o) setAddOpen(false); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add instruction</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground -mt-2">
            Tell Promptly how to respond, what to focus on, or how to format its answers.
          </p>
          <Textarea
            value={newInstruction}
            onChange={(e) => setNewInstruction(e.target.value)}
            placeholder="e.g. Always use bullet points for lists..."
            className="min-h-[120px] resize-none"
            autoFocus
            data-testid="input-new-instruction"
          />
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAddInstruction} disabled={!newInstruction.trim()} data-testid="btn-save-instruction">
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
