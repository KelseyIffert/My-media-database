"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CATEGORIES, FRANCHISE_SLUG } from "@/lib/categories";
import { Icon } from "./Icons";

interface NavCounts {
  [slug: string]: number;
}

interface CollectionLink {
  id: string;
  name: string;
  color: string;
}

const COLOR_HEX: Record<string, string> = {
  purple: "#8b5cf6",
  blue: "#3b82f6",
  teal: "#14b8a6",
  seafoam: "#5eead4",
  red: "#c53b3b",
};

function NavLink({
  href,
  label,
  active,
  count,
  accent,
  monogram,
  icon,
  onNavigate,
}: {
  href: string;
  label: string;
  active: boolean;
  count?: number;
  accent?: string;
  monogram?: string;
  icon?: "grid" | "chart" | "calendar" | "layers" | "play" | "heart" | "check" | "sparkles" | "sliders";
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      className={`nav-link${active ? " active" : ""}`}
      onClick={onNavigate}
      style={accent ? ({ "--accent": accent } as React.CSSProperties) : undefined}
    >
      {monogram ? (
        <span className="mono">{monogram}</span>
      ) : (
        <span className="nav-icon">{icon ? <Icon name={icon} size={16} /> : null}</span>
      )}
      <span>{label}</span>
      {typeof count === "number" && count > 0 ? <span className="nav-count">{count}</span> : null}
    </Link>
  );
}

export function Shell({
  user,
  counts,
  collections,
  children,
}: {
  user: { name: string; email: string };
  counts: NavCounts;
  collections: CollectionLink[];
  children: ReactNode;
}) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const close = () => setOpen(false);

  return (
    <div className="app-shell">
      {open ? <div className="sidebar-overlay" onClick={close} aria-hidden="true" /> : null}
      <aside className={`sidebar${open ? " open" : ""}`} aria-label="Main navigation">
        <button type="button" className="sidebar-close" onClick={close} aria-label="Close navigation">
          <Icon name="close" size={16} />
        </button>
        <Link href="/" className="brand" onClick={close}>
          <span className="brand-mark">M</span>
          <span className="brand-text">
            <span className="brand-title">My Media Universe</span>
            <span className="brand-sub">Personal archive</span>
          </span>
        </Link>

        <nav className="nav">
          <div className="nav-group">
            <div className="nav-label">Overview</div>
            <NavLink href="/" label="Dashboard" icon="grid" active={isActive("/")} onNavigate={close} />
            <NavLink href="/statistics" label="Statistics" icon="chart" active={isActive("/statistics")} onNavigate={close} />
            <NavLink href="/release-calendar" label="Release Calendar" icon="calendar" active={isActive("/release-calendar")} onNavigate={close} />
          </div>

          <div className="nav-group">
            <div className="nav-label">Library</div>
            {CATEGORIES.map((cat) => (
              <NavLink
                key={cat.slug}
                href={`/library/${cat.slug}`}
                label={cat.name}
                monogram={cat.monogram}
                accent={cat.accent}
                count={counts[cat.slug]}
                active={isActive(`/library/${cat.slug}`)}
                onNavigate={close}
              />
            ))}
            <NavLink href="/collections" label="My Collections" icon="layers" active={isActive("/collections")} onNavigate={close} />
            {collections.slice(0, 4).map((collection) => (
              <Link
                key={collection.id}
                href={`/collections/${collection.id}`}
                className={`nav-link${isActive(`/collections/${collection.id}`) ? " active" : ""}`}
                onClick={close}
                style={{ paddingLeft: 18, fontSize: 12.5 }}
              >
                <span
                  className="collection-dot"
                  style={{ background: COLOR_HEX[collection.color] ?? "#8b5cf6" }}
                />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {collection.name}
                </span>
              </Link>
            ))}
          </div>

          <div className="nav-group">
            <div className="nav-label">Shelves</div>
            <NavLink href="/current" label="Currently Enjoying" icon="play" active={isActive("/current")} onNavigate={close} />
            <NavLink href="/wishlist" label="Wishlist" icon="heart" active={isActive("/wishlist")} onNavigate={close} />
            <NavLink href="/completed" label="Completed" icon="check" active={isActive("/completed")} onNavigate={close} />
            <NavLink href="/recommendations" label="Recommendations" icon="sparkles" active={isActive("/recommendations")} onNavigate={close} />
          </div>

          <div className="nav-group">
            <div className="nav-label">Personal</div>
            <NavLink href="/taste" label="My Taste Profile" icon="sparkles" active={isActive("/taste")} onNavigate={close} />
            <NavLink href="/settings" label="Settings" icon="sliders" active={isActive("/settings")} onNavigate={close} />
          </div>
        </nav>

        <div className="sidebar-foot">
          <div className="user-card">
            <span className="avatar">{initials || "U"}</span>
            <span className="user-meta">
              <span className="user-name">{user.name}</span>
              <span className="user-mail">{user.email}</span>
            </span>
            <form action="/api/auth/logout" method="post" style={{ marginLeft: "auto" }}>
              <button className="icon-btn" type="submit" title="Sign out" aria-label="Sign out">
                <Icon name="logout" size={15} />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="menu-btn"
            onClick={() => setOpen((v) => !v)}
            aria-label="Open navigation"
            aria-expanded={open}
          >
            <Icon name={open ? "close" : "menu"} size={18} />
          </button>
          <form className="search-form" action="/search" method="get" role="search">
            <span className="search-icon">
              <Icon name="search" size={15} />
            </span>
            <input
              className="search-input"
              type="search"
              name="q"
              placeholder="Search your universe…"
              aria-label="Search your universe"
              autoComplete="off"
            />
          </form>
          <div className="topbar-actions">
            <Link href="/items/new" className="btn btn-primary btn-sm" aria-label="Add entry" title="Add entry">
              <Icon name="plus" size={15} />
              <span>Add entry</span>
            </Link>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
