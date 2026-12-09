import { useState } from "react";
import { AICard, UserBubble } from "@/app/app-sections/ChatContentSection";
import type { Message } from "@/app/app-sections/appSectionShared";
import { useToolsConcept, type ConceptRun } from "../conceptStore";
import { SaveOutputDialog } from "./SaveOutputDialog";
import { ToolRunCard } from "./ToolRunCard";

function toTime(at: number): string {
  return new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/**
 * Concept turns of a Chat (Tools Concept Demo only), drawn with the real chat bubbles (UserBubble,
 * AICard). The Tool run card sits under the assistant answer. Kept in concept state; the Chat's real
 * messages are never written.
 */
export function ConceptThread({
  chatKey,
  userId,
  dashboardProjects,
}: {
  chatKey: string;
  userId: string;
  dashboardProjects: ReadonlyArray<{ id: string; name: string }>;
}) {
  const state = useToolsConcept();
  const [saving, setSaving] = useState<ConceptRun | null>(null);
  const conversation = state?.conversations[chatKey];
  if (!state || !conversation || conversation.messages.length === 0) return null;

  return (
    <div className="flex min-w-0 flex-col" data-concept-thread={chatKey}>
      {conversation.messages.map((entry) => {
        const message: Message = { id: entry.id, role: entry.role === "user" ? "user" : "ai", content: entry.text, timestamp: toTime(entry.at) };
        const run = entry.runId ? state.runs[entry.runId] : undefined;
        if (entry.role === "user") return <UserBubble key={entry.id} message={message} />;
        return (
          <div key={entry.id} className="min-w-0" data-concept-message="assistant">
            <AICard message={message} />
            {run ? <div className="-mt-4 mb-7 max-w-[720px]"><ToolRunCard run={run} onSaveOutput={setSaving} /></div> : null}
          </div>
        );
      })}
      <SaveOutputDialog run={saving} projects={dashboardProjects} userId={userId} onClose={() => setSaving(null)} />
    </div>
  );
}
