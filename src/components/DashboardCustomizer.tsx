"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { WIDGETS, type WidgetPref } from "@/lib/widgets";
import { Icon } from "./Icons";

export function DashboardCustomizer({ initial }: { initial: WidgetPref[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [widgets, setWidgets] = useState<WidgetPref[]>(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [, startTransition] = useTransition();

  async function persist(next: WidgetPref[]) {
    setWidgets(next);
    setState("saving");
    try {
      const response = await fetch("/api/prefs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ widgets: next }),
      });
      if (!response.ok) throw new Error("failed");
      setState("saved");
      startTransition(() => router.refresh());
    } catch {
      setState("error");
    }
  }

  function toggle(id: string) {
    persist(widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)));
  }

  function move(id: string, direction: -1 | 1) {
    const index = widgets.findIndex((w) => w.id === id);
    const next = [...widgets];
    const target = index + direction;
    if (index < 0 || target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    persist(next);
  }

  function reset() {
    persist(WIDGETS.map((w) => ({ id: w.id, visible: true })));
  }

  return (
    <div style={{ position: "relative" }}>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen((v) => !v)}>
        <Icon name="sliders" size={14} />
        Customize
      </button>
      {open ? (
        <div
          className="panel"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 8px)",
            width: 330,
            zIndex: 70,
            padding: 16,
            boxShadow: "var(--shadow)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
            <div className="panel-title" style={{ fontSize: 13.5 }}>
              Dashboard widgets
            </div>
            <button
              type="button"
              className="icon-btn"
              style={{ marginLeft: "auto", width: 26, height: 26 }}
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              <Icon name="close" size={14} />
            </button>
          </div>
          <p style={{ fontSize: 11.5, color: "var(--dim)", marginBottom: 10 }}>
            Toggle sections, reorder them, changes save automatically.
          </p>
          <div style={{ maxHeight: 320, overflowY: "auto" }}>
            {widgets.map((widget, index) => {
              const definition = WIDGETS.find((w) => w.id === widget.id);
              if (!definition) return null;
              return (
                <div
                  key={widget.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "8px 0",
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 500 }}>{definition.title}</div>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 24, height: 24 }}
                    onClick={() => move(widget.id, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${definition.title} up`}
                  >
                    <Icon name="arrowUp" size={12} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 24, height: 24 }}
                    onClick={() => move(widget.id, 1)}
                    disabled={index === widgets.length - 1}
                    aria-label={`Move ${definition.title} down`}
                  >
                    <Icon name="arrowDown" size={12} />
                  </button>
                  <label className="switch" aria-label={`Show ${definition.title}`}>
                    <input type="checkbox" checked={widget.visible} onChange={() => toggle(widget.id)} />
                    <span />
                  </label>
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
              Reset
            </button>
            <span className="saving" style={{ marginLeft: "auto" }}>
              {state === "saving" ? "Saving…" : state === "error" ? "Could not save" : "Changes saved automatically"}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
