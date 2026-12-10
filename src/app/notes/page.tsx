"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Bold, Heading, List, ListChecks, Pin, PinOff, Plus, Search, Trash2 } from "lucide-react";
import { Hint, PageHead, Segmented } from "@/components/ui";
import { NoteText, stripFormatting } from "@/components/NoteText";
import { usePlanner } from "@/lib/store";
import { uid } from "@/lib/defaults";
import type { Note } from "@/lib/types";

export default function NotesPage() {
  return (
    <Suspense>
      <Notes />
    </Suspense>
  );
}

function useIsNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

function stamp(ts: number) {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString())
    return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

function Notes() {
  const { state, update, showToast } = usePlanner();
  const router = useRouter();
  const params = useSearchParams();
  const narrow = useIsNarrow();
  const [query, setQuery] = useState("");

  const sorted = [...state.notes].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt,
  );
  const q = query.trim().toLowerCase();
  const list = q
    ? sorted.filter((n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
    : sorted;

  const paramId = params.get("id");
  const selectedId = paramId ?? (narrow ? null : sorted[0]?.id ?? null);
  const selected = state.notes.find((n) => n.id === selectedId) ?? null;

  const select = (id: string | null) => router.replace(id ? `/notes?id=${id}` : "/notes", { scroll: false });

  const create = () => {
    const note: Note = { id: uid(), title: "", body: "", pinned: false, updatedAt: Date.now() };
    update((s) => ({ ...s, notes: [note, ...s.notes] }));
    select(note.id);
  };

  const patch = (id: string, p: Partial<Note>) =>
    update((s) => ({
      ...s,
      notes: s.notes.map((n) => (n.id === id ? { ...n, ...p, updatedAt: Date.now() } : n)),
    }));

  const remove = (n: Note) => {
    const before = state.notes;
    update((s) => ({ ...s, notes: s.notes.filter((x) => x.id !== n.id) }));
    select(null);
    showToast("Note deleted", () => update((s) => ({ ...s, notes: before })));
  };

  const showList = !narrow || !selected;
  const showEditor = !narrow || selected;

  return (
    <div className="column">
      {showList ? (
        <PageHead
          title="Notes"
          sub={`${state.notes.length} ${state.notes.length === 1 ? "note" : "notes"}`}
          actions={
            <button type="button" className="btn btn-primary" onClick={create}>
              <Plus size={18} /> New note
            </button>
          }
        />
      ) : null}

      <div className="notes-layout">
        {showList ? (
          <section className="panel rise rise-2" aria-label="All notes">
            <label className="sr-only" htmlFor="note-search">
              Search notes
            </label>
            <div style={{ position: "relative", marginBottom: 12 }}>
              <Search
                size={17}
                aria-hidden="true"
                style={{ position: "absolute", left: 14, top: 15, color: "var(--faint)" }}
              />
              <input
                id="note-search"
                className="input"
                type="search"
                placeholder="Search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{ paddingLeft: 40 }}
              />
            </div>
            <ul className="rows">
              {list.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className="note-card"
                    aria-current={n.id === selected?.id ? "true" : undefined}
                    onClick={() => select(n.id)}
                  >
                    <span className="note-card-title">
                      {n.pinned ? <Pin size={13} aria-label="Pinned" /> : null}
                      {n.title || "Untitled"}
                    </span>
                    <span className="note-card-body">{stripFormatting(n.body) || "Empty note"}</span>
                    <span className="note-card-date tnum">{stamp(n.updatedAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {list.length === 0 ? (
              <div className="empty">{q ? "No notes match your search." : "No notes yet. Start one with New note."}</div>
            ) : null}
          </section>
        ) : null}

        {showEditor ? (
          selected ? (
            <article className="editor rise rise-3" aria-label="Note editor">
              <div className="editor-bar">
                {narrow ? (
                  <button type="button" className="btn btn-quiet btn-sm" onClick={() => select(null)} style={{ paddingLeft: 4 }}>
                    <ArrowLeft size={17} /> All notes
                  </button>
                ) : (
                  <span className="tnum">Saved · {stamp(selected.updatedAt)}</span>
                )}
                <span style={{ display: "flex", gap: 4 }}>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-pressed={selected.pinned}
                    aria-label={selected.pinned ? "Unpin note" : "Pin note"}
                    title={selected.pinned ? "Unpin" : "Pin to Today"}
                    onClick={() => patch(selected.id, { pinned: !selected.pinned })}
                  >
                    {selected.pinned ? <PinOff size={18} /> : <Pin size={18} />}
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label="Delete note"
                    onClick={() => remove(selected)}
                  >
                    <Trash2 size={18} />
                  </button>
                </span>
              </div>
              <NoteEditor key={selected.id} note={selected} onPatch={(p) => patch(selected.id, p)} />
            </article>
          ) : (
            <div className="editor" style={{ alignItems: "center", justifyContent: "center", color: "var(--muted)" }}>
              <p>Pick a note, or start a new one.</p>
            </div>
          )
        ) : null}
      </div>
      <Hint>
        Notes save as you type. Use the buttons for a heading, bold, a list or a checklist, then switch to Read to tick
        checklist items. Pin a note to see it on Today.
      </Hint>
    </div>
  );
}

function NoteEditor({ note, onPatch }: { note: Note; onPatch: (p: Partial<Note>) => void }) {
  const [mode, setMode] = useState<"write" | "read">(note.body.trim() ? "read" : "write");
  const area = useRef<HTMLTextAreaElement>(null);

  const apply = (kind: "h" | "b" | "ul" | "check") => {
    const el = area.current;
    const body = note.body;
    const start = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? body.length;
    let next = body;
    let caret = end;
    if (kind === "b") {
      const sel = body.slice(start, end) || "bold text";
      next = body.slice(0, start) + `**${sel}**` + body.slice(end);
      caret = start + sel.length + 4;
    } else {
      const prefix = kind === "h" ? "# " : kind === "ul" ? "- " : "- [ ] ";
      const lineStart = body.lastIndexOf("\n", start - 1) + 1;
      const lineEndIdx = body.indexOf("\n", lineStart);
      const lineEnd = lineEndIdx === -1 ? body.length : lineEndIdx;
      const line = body.slice(lineStart, lineEnd);
      const cleaned = line.replace(/^(#{1,2} |- \[[ xX]\] |- )/, "");
      const had = line.length - cleaned.length;
      const already = line.startsWith(prefix);
      next = body.slice(0, lineStart) + (already ? "" : prefix) + cleaned + body.slice(lineEnd);
      caret = end - had + (already ? 0 : prefix.length);
    }
    onPatch({ body: next });
    requestAnimationFrame(() => {
      if (!area.current) return;
      area.current.focus();
      area.current.setSelectionRange(caret, caret);
    });
  };

  return (
    <>
      <label className="sr-only" htmlFor="note-title">
        Title
      </label>
      <input
        id="note-title"
        className="editor-title"
        value={note.title}
        placeholder="Title"
        onChange={(e) => onPatch({ title: e.target.value })}
        autoFocus={!note.title && !note.body}
      />
      <div className="fmt-bar" style={{ marginTop: 14 }}>
        {mode === "write" ? (
          <>
            <button type="button" className="icon-btn" aria-label="Heading" title="Heading" onClick={() => apply("h")}>
              <Heading size={18} />
            </button>
            <button type="button" className="icon-btn" aria-label="Bold" title="Bold" onClick={() => apply("b")}>
              <Bold size={18} />
            </button>
            <button type="button" className="icon-btn" aria-label="List" title="List" onClick={() => apply("ul")}>
              <List size={18} />
            </button>
            <button type="button" className="icon-btn" aria-label="Checklist" title="Checklist" onClick={() => apply("check")}>
              <ListChecks size={18} />
            </button>
          </>
        ) : null}
        <Segmented
          label="Mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: "write", label: "Write" },
            { value: "read", label: "Read" },
          ]}
        />
      </div>
      {mode === "write" ? (
        <>
          <label className="sr-only" htmlFor="note-body">
            Note
          </label>
          <textarea
            id="note-body"
            ref={area}
            className="editor-body"
            value={note.body}
            placeholder="Write anything: a thought, a plan, a list…"
            onChange={(e) => onPatch({ body: e.target.value })}
          />
        </>
      ) : (
        <div style={{ marginTop: 4 }}>
          <NoteText body={note.body} onChange={(body) => onPatch({ body })} />
        </div>
      )}
    </>
  );
}
