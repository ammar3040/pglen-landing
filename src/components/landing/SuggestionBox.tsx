"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, CheckCircle2, MessageSquarePlus, Send, Sparkles } from "lucide-react";

import { Brace } from "@/components/landing/Brand";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { ReleasePlatform } from "@/lib/releases";
import { SITE_CONFIG } from "@/lib/site";

type SuggestionCategory = "improvement" | "customization" | "feature" | "bug";

const CATEGORIES: ReadonlyArray<{ id: SuggestionCategory; label: string }> = [
  { id: "improvement", label: "Improvement" },
  { id: "customization", label: "Customization" },
  { id: "feature", label: "Feature request" },
  { id: "bug", label: "Bug report" },
];

export function SuggestionBox({
  detectedPlatform,
  latestVersion,
}: {
  detectedPlatform: ReleasePlatform | null;
  latestVersion: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<SuggestionCategory>("improvement");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus(null);
    const trimmed = message.trim();
    if (trimmed.length < 10) {
      setStatus({ kind: "error", text: "Please share at least 10 characters so we understand your idea." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          message: trimmed,
          name: name.trim() || undefined,
          email: email.trim() || undefined,
          platform: detectedPlatform ?? undefined,
          appVersion: latestVersion ?? undefined,
          website,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setStatus({
          kind: "error",
          text: data.error || "Could not send your suggestion right now.",
        });
        return;
      }
      setStatus({
        kind: "ok",
        text: "Thanks! Your suggestion was saved securely and will be reviewed soon.",
      });
      setMessage("");
      setName("");
      setEmail("");
      setWebsite("");
    } catch {
      setStatus({
        kind: "error",
        text: "Network error while sending your suggestion. You can also share it on GitHub Issues.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section container" id="suggestions" aria-labelledby="suggestions-title">
      <div className="split-heading reveal">
        <Brace>Suggestions &amp; customization</Brace>
        <h2 id="suggestions-title">Shape what PgLens builds next.</h2>
        <p>
          No login needed. Share an improvement, custom workflow idea, theme tweak, or bug report
          — saved privately to our Supabase feedback inbox.
        </p>
      </div>

      <div className="cells reveal">
        <div className="cell">
          <div className="cell-top">
            <span>01</span>
            <Sparkles size={38} />
          </div>
          <h3>Request improvements</h3>
          <p>
            Tell us what would make PgLens faster, clearer, or easier to use in your daily
            PostgreSQL workflow.
          </p>
        </div>
        <div className="cell">
          <div className="cell-top">
            <span>02</span>
            <MessageSquarePlus size={38} />
          </div>
          <h3>Ask for customization</h3>
          <p>
            Need a custom diff rule, theme accent, export format, or shortcut? Drop your idea in
            seconds — no account required.
          </p>
        </div>
        <div className="cell" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "1rem" }}>
          <div>
            <div className="cell-top">
              <span>03</span>
              <Send size={36} />
            </div>
            <h3>Send feedback privately</h3>
            <p>
              Submissions are write-only and hidden from the public. Optionally include your email
              if you want a reply.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
            <button
              type="button"
              className="btn-light btn-small"
              onClick={() => {
                setStatus(null);
                setOpen(true);
              }}
            >
              <MessageSquarePlus size={16} />
              Open suggestion box
            </button>
            <a
              className="btn-ghost"
              style={{ padding: "0.55rem 0.9rem", fontSize: "0.9rem" }}
              href={`${SITE_CONFIG.githubUrl}/issues/new`}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub Issues <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="download-dialog">
          <div className="dialog-icon">
            <MessageSquarePlus size={24} />
          </div>
          <DialogTitle>Suggest an improvement</DialogTitle>
          <DialogDescription>
            No login required. Ideas are stored privately in Supabase (write-only — other visitors
            cannot see your message or email).
          </DialogDescription>

          <form onSubmit={handleSubmit} className="mt-4 grid gap-3 text-left">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Suggestion category">
              {CATEGORIES.map((item) => {
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(item.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
              <span>Your suggestion or customization idea *</span>
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what you'd like improved, added, or customized..."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                <span>Name (optional)</span>
                <input
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                <span>Email for reply (optional)</span>
                <input
                  type="email"
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
            </div>

            {/* Honeypot field — hidden from humans */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="hidden"
            />

            {status ? (
              <div
                role={status.kind === "ok" ? "status" : "alert"}
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                  status.kind === "ok"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-red-500/40 bg-red-500/10 text-red-300"
                }`}
              >
                {status.kind === "ok" ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> : null}
                <span>{status.text}</span>
              </div>
            ) : null}

            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <a
                href={`${SITE_CONFIG.githubUrl}/issues/new`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Prefer GitHub Issues?
              </a>
              <button type="submit" className="btn-light btn-small" disabled={submitting}>
                <Send size={15} />
                {submitting ? "Sending..." : "Send suggestion"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
