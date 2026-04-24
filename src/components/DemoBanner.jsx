import { useEffect, useState } from "react";
import { AlertTriangle, X, ExternalLink } from "lucide-react";
import { api } from "@/lib/api";

/**
 * Shows a dismissible banner when the backend is running in DEMO MODE
 * (i.e. no GROQ_API_KEY is configured). Disappears in live mode.
 */
export default function DemoBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    api.get("/").then((r) => {
      if (r.data?.demo_mode) setShow(true);
    }).catch(() => {});
  }, []);

  if (!show) return null;

  return (
    <div className="w-full bg-[hsl(var(--gold-wash))] border-b border-[hsl(var(--gold)/0.4)] px-4 py-2.5">
      <div className="max-w-[1240px] mx-auto flex items-center gap-3 text-sm text-[hsl(var(--gold-deep))]">
        <AlertTriangle size={14} className="shrink-0" />
        <span className="flex-1">
          <strong>Demo mode</strong> — No API key configured. Showing mock data.{" "}
          <a
            href="https://console.groq.com"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 inline-flex items-center gap-1 hover:opacity-80"
          >
            Get a free Groq key <ExternalLink size={11} />
          </a>
          {" "}and add it to <code className="font-mono-ui text-xs bg-[hsl(var(--gold)/0.15)] px-1 rounded">backend/.env</code>
        </span>
        <button
          onClick={() => setShow(false)}
          className="shrink-0 text-[hsl(var(--gold-deep)/0.7)] hover:text-[hsl(var(--gold-deep))] transition"
          aria-label="Dismiss"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
