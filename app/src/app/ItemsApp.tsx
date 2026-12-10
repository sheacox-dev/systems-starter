"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import type { Item, ItemType } from "@/lib/item";
import { addItem, ensureAreas, loadItems, setDone, type AreaIds } from "@/lib/items-db";
import { supabase } from "@/lib/supabase";

const TYPE_LABEL: Record<ItemType, string> = {
  assignment: "Assignment",
  shift: "Work shift",
  internship: "Internship",
};

export default function ItemsApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Picks up the session saved in the browser, or the one in a magic link.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  if (checking) return <p className="mt-4 text-gray-500">Loading…</p>;
  if (!session) return <SignIn />;
  return <SignedIn session={session} />;
}

function SignIn() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function send(e: FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setState(error ? "error" : "sent");
  }

  if (state === "sent") {
    return <p className="mt-4">Check your email for a sign-in link, then open it in this browser.</p>;
  }

  return (
    <form onSubmit={send} className="mt-4 flex max-w-sm flex-col gap-2">
      <label htmlFor="email" className="font-medium">
        Sign in with your email
      </label>
      <input
        id="email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="rounded border px-2 py-1"
      />
      <button
        type="submit"
        disabled={state === "sending"}
        className="rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-50"
      >
        {state === "sending" ? "Sending…" : "Email me a sign-in link"}
      </button>
      {state === "error" && <p className="text-red-700">Couldn&apos;t send the link. Try again.</p>}
    </form>
  );
}

function SignedIn({ session }: { session: Session }) {
  const userId = session.user.id;
  const [areaIds, setAreaIds] = useState<AreaIds | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (ids: AreaIds) => {
    setItems(await loadItems(ids));
  }, []);

  useEffect(() => {
    ensureAreas(userId)
      .then(async (ids) => {
        setAreaIds(ids);
        await refresh(ids);
      })
      .catch(() => setError("Couldn't load your items. Reload to try again."));
  }, [userId, refresh]);

  async function toggle(item: Item) {
    const done = !item.done;
    setItems((all) => all.map((i) => (i.id === item.id ? { ...i, done } : i)));
    try {
      await setDone(item.id, done);
      setError(null);
    } catch {
      // Undo the check so the screen never shows an unsaved change (S1-AC16).
      setItems((all) => all.map((i) => (i.id === item.id ? { ...i, done: item.done } : i)));
      setError("Couldn't save. Try again.");
    }
  }

  return (
    <div className="mt-4">
      <p className="text-sm text-gray-600">
        Signed in as {session.user.email}.{" "}
        <button onClick={() => supabase.auth.signOut()} className="underline">
          Sign out
        </button>
      </p>

      {error && <p className="mt-2 text-red-700">{error}</p>}

      {areaIds && (
        <AddForm
          onAdd={async (item) => {
            await addItem(item, userId, areaIds);
            await refresh(areaIds);
          }}
        />
      )}

      {areaIds && items.length === 0 && (
        <p className="mt-4">Nothing here yet. Add your first assignment or shift.</p>
      )}

      <ul className="mt-4 flex flex-col gap-1">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={item.done}
              onChange={() => toggle(item)}
              aria-label={`Done: ${item.name}`}
            />
            <span className={item.done ? "line-through text-gray-500" : ""}>{item.name}</span>
            <span className="text-sm text-gray-500">
              {TYPE_LABEL[item.type]} · {item.dueDate || "no date"}
              {item.dueTime ? ` ${item.dueTime}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AddForm({
  onAdd,
}: {
  onAdd: (item: { name: string; type: ItemType; dueDate: string; dueTime: string | null }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<ItemType>("assignment");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pasted, setPasted] = useState("");
  const [filling, setFilling] = useState(false);
  const [fillMessage, setFillMessage] = useState<string | null>(null);

  // Smart quick-add: asks the server to read the pasted text, then fills in the form.
  // It never saves; the student checks the fields and clicks Add (specs/ai-feature.md).
  async function fillFromText() {
    setFilling(true);
    setFillMessage(null);
    try {
      const res = await fetch("/api/quick-add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: pasted, today: localToday() }),
      });
      const result = await res.json();
      if (result.ok) {
        setName(result.item.name);
        setType(result.item.type);
        setDueDate(result.item.dueDate);
        setDueTime(result.item.dueTime ?? "");
        setError(null);
        setFillMessage("Filled in. Check the fields, then click Add.");
      } else {
        setFillMessage(result.message ?? "Something went wrong. Add the item by hand.");
      }
    } catch {
      setFillMessage("Couldn't reach the server. Add the item by hand.");
    } finally {
      setFilling(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Give it a name, like 'Econ problem set'");
    setSaving(true);
    try {
      await onAdd({ name, type, dueDate, dueTime: dueTime || null });
      setName("");
      setDueTime("");
      setError(null);
    } catch {
      setError("Couldn't save. Try again."); // form stays filled in (S1-AC12)
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
    <div className="mt-4 flex max-w-xl flex-col gap-2">
      <label htmlFor="quick-add-text" className="font-medium">
        Paste text
      </label>
      <textarea
        id="quick-add-text"
        rows={3}
        maxLength={MAX_PASTE_CHARS}
        placeholder="Paste a Canvas announcement, an email or a message from your manager"
        value={pasted}
        onChange={(e) => setPasted(e.target.value)}
        className="rounded border px-2 py-1"
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={fillFromText}
          disabled={filling || !pasted.trim()}
          className="rounded bg-gray-700 px-3 py-1 text-white disabled:opacity-50"
        >
          {filling ? "Filling in…" : "Fill in form"}
        </button>
        <span className="text-sm text-gray-500">
          {pasted.length}/{MAX_PASTE_CHARS}
        </span>
      </div>
      {fillMessage && (
        <p role="status" className="text-sm">
          {fillMessage}
        </p>
      )}
    </div>
    <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-2">
      <input
        aria-label="Name"
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="rounded border px-2 py-1"
      />
      <select
        aria-label="Type"
        value={type}
        onChange={(e) => setType(e.target.value as ItemType)}
        className="rounded border px-2 py-1"
      >
        {Object.entries(TYPE_LABEL).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <input
        aria-label="Due date"
        type="date"
        required
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        className="rounded border px-2 py-1"
      />
      <input
        aria-label="Time (optional)"
        type="time"
        value={dueTime}
        onChange={(e) => setDueTime(e.target.value)}
        className="rounded border px-2 py-1"
      />
      <button
        type="submit"
        disabled={saving}
        className="rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-50"
      >
        {saving ? "Saving…" : "Add"}
      </button>
      {error && <p className="w-full text-red-700">{error}</p>}
    </form>
    </>
  );
}

// Matches MAX_INPUT_CHARS in lib/quick-add.ts (which the server checks). Not imported from
// there because that file reads the API key and must stay out of browser code.
const MAX_PASTE_CHARS = 2000;

/** Today in the student's own time zone, as YYYY-MM-DD. (toISOString would give UTC.) */
function localToday(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${mm}-${dd}`;
}
