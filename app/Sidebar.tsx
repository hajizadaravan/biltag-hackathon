import { useState } from "react";
import { labels, type Course, type Session, type Topic } from "./model";
import { Icon } from "./workspace";

type Group = "Devam eden" | "Tamamlanan" | "Eski kayıtlar";
const order: Group[] = ["Devam eden", "Tamamlanan", "Eski kayıtlar"];
const resumable = (h: Course) =>
  !!h.phase && h.index !== undefined && !!h.nodes[h.index];
const groupOf = (h: Course): Group =>
  !resumable(h)
    ? "Eski kayıtlar"
    : h.phase === "done"
      ? "Tamamlanan"
      : "Devam eden";

export function Sidebar({
  s,
  view,
  busy,
  independent,
  home,
  newLesson,
  newPractice,
  openSession,
  resume,
  openTopic,
  settings,
  close,
}: {
  s: Session | null;
  view: string;
  busy: boolean;
  independent: boolean;
  home: () => void;
  newLesson: () => void;
  newPractice: () => void;
  openSession: () => void;
  resume: (i: number) => void;
  openTopic: (t: Topic) => void;
  settings: () => void;
  close: () => void;
}) {
  const [query, search] = useState("");
  const q = query.trim().toLocaleLowerCase("tr");
  const hit = (c: Course) =>
    !q ||
    [c.goal, ...(independent ? [] : c.nodes.map((n) => n.title))].some((v) =>
      v.toLocaleLowerCase("tr").includes(q),
    );
  const history = (s?.history ?? [])
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => hit(h))
    .reverse();
  const open = s && hit(s);
  const empty = !open && !history.length;
  return (
    <aside className="sidebar" aria-label="Oturumlar">
      <div className="sidebar-top">
        <button
          className="icon-button"
          onClick={close}
          aria-label="Kenar çubuğunu gizle"
          aria-expanded="true"
          title="Kenar çubuğunu gizle (⌘B)"
        >
          <Icon name="sidebar" />
        </button>
      </div>
      <div className="sidebar-actions">
        <button
          className="side-link"
          aria-current={view === "start" ? "page" : undefined}
          disabled={busy}
          onClick={home}
        >
          <Icon name="home" />
          Ana ekran
        </button>
        <button className="side-link" disabled={busy} onClick={newLesson}>
          <span className="glyph">+</span> Yeni hedef
        </button>
        <button className="side-link" disabled={busy} onClick={newPractice}>
          <span className="glyph">+</span> Yeni alıştırma
        </button>
      </div>
      <label className="field-search sidebar-search">
        <Icon name="search" size={14} />
        <input
          type="text"
          aria-label="Oturum ara"
          placeholder="Oturum ara"
          spellCheck={false}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="sidebar-scroll">
        {open && (
          <div className="side-group">
            <small>Açık</small>
            <button
              className="session-open"
              aria-current={view === "lesson" ? "page" : undefined}
              disabled={busy}
              onClick={openSession}
            >
              <span className="session-name">{s.goal}</span>
              <em>
                {independent
                  ? labels.practice
                  : (labels[s.phase] ?? "") +
                    (s.phase !== "done" && s.phase !== "ready"
                      ? " · " + (s.index + 1) + "/" + s.nodes.length
                      : "")}
              </em>
            </button>
          </div>
        )}
        {order.map((group) => {
          const items = history.filter(({ h }) => groupOf(h) === group);
          if (!items.length) return null;
          return (
            <div className="side-group" key={group}>
              <small>{group}</small>
              {items.map(({ h, i }) => (
                <details key={h.ordinal ?? i} className="previous">
                  <summary>
                    <Icon name="chevron" size={12} />
                    <span className="session-name">
                      {(h.ordinal ?? i) + 1} · {h.goal}
                    </span>
                  </summary>
                  <div className="previous-body">
                    {resumable(h) ? (
                      <>
                        <p>
                          {labels[h.phase!]}
                          {!independent &&
                            h.phase !== "practice" &&
                            " · " + h.nodes[h.index!].title}
                        </p>
                        <button
                          className="resume"
                          disabled={busy}
                          onClick={() => resume(i)}
                        >
                          {h.phase === "done"
                            ? "Özeti aç"
                            : "Kaldığım yerden devam et"}
                        </button>
                      </>
                    ) : (
                      <p>Eski kayıt · Yalnızca geçmiş</p>
                    )}
                    {!independent &&
                      h.nodes.map((x) => (
                        <button
                          className="previous-topic"
                          key={x.id}
                          onClick={() => openTopic(x)}
                        >
                          <b className={x.status} />
                          {x.title}
                        </button>
                      ))}
                  </div>
                </details>
              ))}
            </div>
          );
        })}
        {empty && (
          <p className="empty-note">
            {q
              ? "Bu aramayla eşleşen oturum yok."
              : "Henüz ders yok. Başladığın dersler burada görünür."}
          </p>
        )}
      </div>
      <div className="sidebar-bottom">
        <button className="side-link" disabled={busy} onClick={settings}>
          <Icon name="gear" />
          Ayarlar
          <kbd>⌘,</kbd>
        </button>
      </div>
    </aside>
  );
}
