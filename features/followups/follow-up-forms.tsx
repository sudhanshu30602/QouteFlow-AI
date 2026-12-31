"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { useAction } from "@/features/rfqs/use-action";
import type { FollowUp, FollowUpInput, NoteKind } from "@/lib/api/types";
import { addFollowUp, addNote, cancelFollowUp, changeFollowUp, completeFollowUp } from "./actions";
import type { Person } from "./people";

function FollowUpFields({ value, onChange, people, disabled, autoFocus }: {
  value: FollowUpInput;
  onChange: (value: FollowUpInput) => void;
  people: Person[];
  disabled: boolean;
  autoFocus?: boolean;
}) {
  const id = useId();
  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <Field label="What has to be done" htmlFor={`${id}-title`}>
        <Input
          id={`${id}-title`}
          name="title"
          required
          maxLength={300}
          autoFocus={autoFocus}
          disabled={disabled}
          value={value.title}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
        />
      </Field>
      <Field label="Due" htmlFor={`${id}-due`}>
        <Input
          id={`${id}-due`}
          name="dueDate"
          type="date"
          required
          disabled={disabled}
          value={value.dueDate}
          onChange={(e) => onChange({ ...value, dueDate: e.target.value })}
        />
      </Field>
      <Field label="Who" htmlFor={`${id}-who`}>
        <Select
          id={`${id}-who`}
          name="assigneeId"
          disabled={disabled || people.length < 2}
          value={value.assigneeId}
          onChange={(e) => onChange({ ...value, assigneeId: e.target.value })}
        >
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

const blank = (people: Person[]): FollowUpInput => ({ title: "", dueDate: "", assigneeId: people[0].id });
const incomplete = (f: FollowUpInput) => !f.title.trim() || !f.dueDate;

export function AddFollowUp({ rfqId, people }: { rfqId: string; people: Person[] }) {
  const { pending, error, run } = useAction();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState(blank(people));
  if (!open) {
    return (
      <div>
        <Button variant="outline" onClick={() => setOpen(true)}>
          Add follow-up
        </Button>
      </div>
    );
  }
  return (
    <form
      aria-label="Add follow-up"
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => addFollowUp(rfqId, input),
          () => {
            setInput(blank(people));
            setOpen(false);
          },
        );
      }}
    >
      <FollowUpFields value={input} onChange={setInput} people={people} disabled={pending} autoFocus />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || incomplete(input)}>
          {pending ? "Saving…" : "Save follow-up"}
        </Button>
        <Button variant="ghost" disabled={pending} onClick={() => setOpen(false)}>
          Close
        </Button>
      </div>
    </form>
  );
}

/** Complete, change or cancel one open follow-up. */
export function FollowUpControls({ followUp, people }: { followUp: FollowUp; people: Person[] }) {
  const [mode, setMode] = useState<"complete" | "change" | "cancel">();
  const close = () => setMode(undefined);
  if (mode === "complete") return <CompleteForm id={followUp.id} people={people} onClose={close} />;
  if (mode === "change") return <ChangeForm followUp={followUp} people={people} onClose={close} />;
  if (mode === "cancel") return <CancelConfirm id={followUp.id} onClose={close} />;
  return (
    <div role="group" aria-label={followUp.title} className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => setMode("complete")}>
        Complete
      </Button>
      <Button variant="ghost" onClick={() => setMode("change")}>
        Change
      </Button>
      <Button variant="ghost" onClick={() => setMode("cancel")}>
        Cancel follow-up
      </Button>
    </div>
  );
}

function CompleteForm({ id, people, onClose }: { id: string; people: Person[]; onClose: () => void }) {
  const { pending, error, run } = useAction();
  const [result, setResult] = useState("");
  const [next, setNext] = useState<FollowUpInput>();
  const field = useId();
  return (
    <form
      aria-label="Complete follow-up"
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => completeFollowUp(id, result, next), onClose);
      }}
    >
      <Field label="What came out of it? (optional)" htmlFor={field}>
        <Textarea id={field} name="result" rows={2} maxLength={5000} autoFocus disabled={pending} value={result} onChange={(e) => setResult(e.target.value)} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="next" disabled={pending} checked={!!next} onChange={(e) => setNext(e.target.checked ? blank(people) : undefined)} />
        Plan the next follow-up
      </label>
      {next && <FollowUpFields value={next} onChange={setNext} people={people} disabled={pending} />}
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || (!!next && incomplete(next))}>
          {pending ? "Saving…" : "Mark as done"}
        </Button>
        <Button variant="ghost" disabled={pending} onClick={onClose}>
          Back
        </Button>
      </div>
    </form>
  );
}

function ChangeForm({ followUp, people, onClose }: { followUp: FollowUp; people: Person[]; onClose: () => void }) {
  const { pending, error, run } = useAction();
  const { assignee } = followUp;
  const [input, setInput] = useState<FollowUpInput>({ title: followUp.title, dueDate: followUp.dueDate, assigneeId: assignee.id });
  // Whoever has it now stays a choice, even if you couldn't pick them yourself.
  const options = people.some((p) => p.id === assignee.id) ? people : [{ id: assignee.id, label: assignee.email ?? "Unknown email" }, ...people];
  // Only what changed is sent, so a teammate's change to another field isn't undone.
  const changes: Partial<FollowUpInput> = {
    ...(input.title.trim() !== followUp.title && { title: input.title }),
    ...(input.dueDate !== followUp.dueDate && { dueDate: input.dueDate }),
    ...(input.assigneeId !== assignee.id && { assigneeId: input.assigneeId }),
  };
  return (
    <form
      aria-label="Change follow-up"
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => changeFollowUp(followUp.id, changes), onClose);
      }}
    >
      <FollowUpFields value={input} onChange={setInput} people={options} disabled={pending} autoFocus />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || incomplete(input) || !Object.keys(changes).length}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
        <Button variant="ghost" disabled={pending} onClick={onClose}>
          Back
        </Button>
      </div>
    </form>
  );
}

function CancelConfirm({ id, onClose }: { id: string; onClose: () => void }) {
  const { pending, error, run } = useAction();
  return (
    <div role="group" aria-label="Cancel follow-up" className="grid gap-2">
      <p className="text-sm">Cancel this follow-up? You can&apos;t undo this.</p>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button variant="outline" disabled={pending} onClick={() => run(() => cancelFollowUp(id), onClose)}>
          {pending ? "Cancelling…" : "Yes, cancel it"}
        </Button>
        <Button variant="ghost" autoFocus disabled={pending} onClick={onClose}>
          Keep it
        </Button>
      </div>
    </div>
  );
}

const KINDS: Record<NoteKind, string> = { note: "Note", call: "Call", meeting: "Meeting", message: "Customer message" };

export function NoteForm({ rfqId }: { rfqId: string }) {
  const { pending, error, run } = useAction();
  const [kind, setKind] = useState<NoteKind>("note");
  const [body, setBody] = useState("");
  return (
    <form
      aria-label="Add to timeline"
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addNote(rfqId, kind, body), () => setBody(""));
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
        <Field label="Type" htmlFor="note-kind">
          <Select id="note-kind" disabled={pending} value={kind} onChange={(e) => setKind(e.target.value as NoteKind)}>
            {Object.entries(KINDS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="What happened?" htmlFor="note-body" hint="Your team can see this. It can't be changed later.">
          <Textarea
            id="note-body"
            rows={2}
            maxLength={10_000}
            required
            disabled={pending}
            value={body}
            aria-describedby="note-body-hint"
            onChange={(e) => setBody(e.target.value)}
          />
        </Field>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <div>
        <Button type="submit" variant="outline" disabled={pending || !body.trim()}>
          {pending ? "Saving…" : "Add to timeline"}
        </Button>
      </div>
    </form>
  );
}
