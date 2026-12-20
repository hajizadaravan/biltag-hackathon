import { displayGoal, t, searchKey } from "./ui-i18n";
import { useState } from "react";
import { labels, type Course, type Session, type Topic } from "./model";
import { Icon } from "./workspace";
import { ZMark } from "./Wordmark";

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
const pageIcon = (c: Course) => (c.document ? "book-open" : "file-text");

function RowState({ done, open }: { done: boolean; open: boolean }) {
  if (done)
    return (
      <span className="row-state" data-tone="green">
        <Icon name="circle-check" />
      </span>
    );
  if (open)
    return (
      <span className="row-state">
        <Icon name="circle-dashed" />
      </span>
    );
  return null;
}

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
  const q = searchKey(query);
  const hit = (c: Course) =>
    !q ||
    [displayGoal(c), ...(independent ? [] : c.nodes.map((n) => n.title))].some((v) =>
      searchKey(v).includes(q),
    );
  const history = (s?.history ?? [])
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => hit(h))
    .reverse();
  const open = s && hit(s);
  const empty = !open && !history.length;
  return (
    <aside className="sidebar" aria-label={t("Oturumlar")}>
      <div className="sidebar-top" />
      <div className="sidebar-head">
        <span className="workspace">
          <span className="workspace-mark">
            <ZMark />
          </span>
          Zehin
        </span>
        <button
          className="icon-button sidebar-collapse"
          onClick={close}
          aria-label={t("Kenar çubuğunu gizle")}
          aria-expanded="true"
          title={t("Kenar çubuğunu gizle (⌘B)")}
        >
          <Icon name="chevrons-left" />
        </button>
      </div>
      <label className="field-search sidebar-search">
        <Icon name="search" />
        <input
          type="text"
          aria-label={t("Oturum ara")}
          placeholder={t("Oturum ara")}
          spellCheck={false}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="sidebar-actions">
        <button
          className="side-link"
          data-nav="home"
          aria-current={view === "start" ? "page" : undefined}
          disabled={busy}
          onClick={home}
        >
          <Icon name="home" />
          {t("Ana ekran")}
        </button>
        <button className="side-link" disabled={busy} onClick={newLesson}>
          <Icon name="plus" />
          {t("Yeni hedef")}
        </button>
        <button className="side-link" disabled={busy} onClick={newPractice}>
          <Icon name="pencil" />
          {t("Yeni alıştırma")}
        </button>
      </div>
      <div className="sidebar-scroll">
        {open && (
          <div className="side-group">
            <small>{t("Açık")}</small>
            <button
              className="session-open"
              aria-current={view === "lesson" ? "page" : undefined}
              disabled={busy}
              onClick={openSession}
            >
              <Icon name={pageIcon(s)} />
              <span className="row-text">
                <span className="session-name">{displayGoal(s)}</span>
                <em>
                  {independent
                    ? labels.practice
                    : (labels[s.phase] ?? "") +
                      (s.phase !== "done" && s.phase !== "ready"
                        ? " · " + (s.index + 1) + "/" + s.nodes.length
                        : "")}
                </em>
              </span>
              <RowState done={s.phase === "done"} open />
            </button>
          </div>
        )}
        {order.map((group) => {
          const items = history.filter(({ h }) => groupOf(h) === group);
          if (!items.length) return null;
          return (
            <div className="side-group" key={group}>
              <small>{t(group)}</small>
              {items.map(({ h, i }) => (
                <details key={h.ordinal ?? i} className="previous">
                  <summary>
                    <span className="row-icon" aria-hidden="true">
                      <Icon name={pageIcon(h)} className="row-page" />
                      <Icon name="chevron" className="row-toggle" />
                    </span>
                    <span className="session-name">
                      {(h.ordinal ?? i) + 1} · {displayGoal(h)}
                    </span>
                    <RowState
                      done={group === "Tamamlanan"}
                      open={group === "Devam eden"}
                    />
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
                            ? t("Özeti aç")
                            : t("Kaldığım yerden devam et")}
                        </button>
                      </>
                    ) : (
                      <p>{t("Eski kayıt · Yalnızca geçmiş")}</p>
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
              ? t("Bu aramayla eşleşen oturum yok.")
              : t("Henüz ders yok. Başladığın dersler burada görünür.")}
          </p>
        )}
      </div>
      <div className="sidebar-bottom">
        <button className="side-link" disabled={busy} onClick={settings}>
          <Icon name="gear" />
          {t("Ayarlar")}
          <kbd>⌘,</kbd>
        </button>
      </div>
    </aside>
  );
}
