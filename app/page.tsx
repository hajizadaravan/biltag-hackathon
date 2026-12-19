"use client";
import { Commands, type Command } from "./Commands";
import { HomeView } from "./HomeView";
import { KnowledgeMap } from "./KnowledgeMap";
import { Preferences, providers, type Section } from "./Preferences";
import { RightPanel, type Message } from "./RightPanel";
import { SessionMap, type SessionMapData } from "./SessionMap";
import { SessionView } from "./SessionView";
import { Sidebar } from "./Sidebar";
import {
  applyAppearance,
  defaults,
  loadAppearance,
  presets,
  saveAppearance,
  type Appearance,
} from "./theme";
import {
  Icon,
  errorText,
  layoutDefaults,
  loadLayout,
  saveLayout,
  useDark,
  useWidth,
  type Layout,
} from "./workspace";
import { graph } from "./graph.mjs";
import { buildSessionMap } from "./session-map.mjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  lesson,
  material,
  start,
  submit,
  recordAnswer,
  resolveAnswer,
  resume,
  requestHelp,
  openEvidence,
  reviewPrerequisite,
  canReviewPrerequisite,
  leaveReview,
  canRetry,
  retry,
} from "./flow.mjs";
import { analysisLesson, analysisMaterial } from "./analysis.mjs";
import {
  questionFor,
  sortedCourses,
  states,
  type Concept,
  type Session,
  type Topic,
} from "./model";

const demos = [
  {
    name: "Python listelerini okumak · Uyarlanabilir",
    text: material,
    nodes: lesson as Topic[],
  },
  {
    name: "Satış verilerini okumak",
    text: analysisMaterial,
    nodes: analysisLesson as Topic[],
  },
  {
    name: "Python listelerini okumak",
    text: material,
    nodes: lesson as Topic[],
  },
];
const sidebarWidth = 288;

export default function Home() {
  const [s, set] = useState<Session | null>(null),
    [model, M] = useState("Yerel"),
    [demo, D] = useState(0),
    [formulaGoal, FG] = useState("Satıştan kâr hesaplamak"),
    [formulaText, FT] = useState("Gelir = fiyat × adet\nKâr = Gelir - gider"),
    [settings, showSettings] = useState<Section | null>(null),
    [progress, setProgress] = useState<string[] | null>(null),
    [goal, G] = useState("Python listelerini okumak"),
    [source, S] = useState(material),
    [ready, setReady] = useState<Record<string, boolean> | null>(null),
    [setup, U] = useState(false),
    [busy, B] = useState(true),
    [loaded, setLoaded] = useState(false),
    [palette, setPalette] = useState(false),
    [error, E] = useState(""),
    [focus, F] = useState<Topic | null>(null),
    [answer, A] = useState(""),
    [reason, R] = useState(""),
    [confidence, C] = useState(50);
  const [appearance, setAppearanceState] = useState<Appearance>(defaults);
  const [layout, setLayoutState] = useState<Layout>(layoutDefaults);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [panelOpen, setPanelOpen] = useState(true);
  const [chats, setChats] = useState<Record<number, Message[]>>({});
  const [passage, setPassage] = useState("");
  const [focusKey, setFocusKey] = useState(0);
  // Selected topic while the session map is open; null when it is closed.
  const [mapAt, setMapAt] = useState<string | null>(null);
  const width = useWidth();
  const dark = useDark();

  const latest = useRef<Session | null>(null);
  const locked = useRef(false);
  function restoreDraft(x: Session | null) {
    A(x?.draft?.answer ?? "");
    R(x?.draft?.reason ?? "");
    C(x?.draft?.confidence ?? 50);
  }
  const current = s ? { ...s, draft: { answer, reason, confidence } } : null;
  async function refresh() {
    setReady(null);
    try {
      setReady(await window.learning.readiness());
    } catch {
      setReady({});
    }
  }
  useEffect(() => {
    void refresh();
    window.learning
      .load()
      .then((x) => {
        latest.current = x;
        set(x);
        restoreDraft(x);
        M(x?.model || "Yerel");
      })
      .catch((e) => E(errorText(e)))
      .finally(() => {
        B(false);
        setLoaded(true);
      });
  }, []);
  useEffect(() => {
    setAppearanceState(loadAppearance());
    setLayoutState(loadLayout());
    setPrefsLoaded(true);
  }, []);
  useEffect(() => {
    applyAppearance(appearance, dark);
  }, [appearance, dark]);
  function setAppearance(a: Appearance) {
    setAppearanceState(a);
    saveAppearance(a);
  }
  const setLayout = useCallback((patch: Partial<Layout>) => {
    setLayoutState((l) => {
      const next = { ...l, ...patch };
      saveLayout(next);
      return next;
    });
  }, []);

  async function save(x: Session) {
    await window.learning.save(x);
    latest.current = x;
    set(x);
  }
  async function chooseModel(id: string) {
    if (current && id !== model) await save({ ...current, model: id });
    M(id);
    if (id !== "Formula") setLayout({ lessonModel: id });
  }
  async function createLesson(goal: string, source: string) {
    if (model !== "Ollama")
      return window.learning.generate(model, goal, source);
    setProgress([]);
    const unsubscribe = window.learning.onLessonProgress(setProgress);
    try {
      return await window.learning.generate(model, goal, source);
    } finally {
      unsubscribe();
      setProgress(null);
    }
  }
  async function transition(next: Session) {
    await save(next);
    restoreDraft(next);
  }
  async function act(f: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    B(true);
    E("");
    try {
      await f();
    } catch (e) {
      E(errorText(e));
    } finally {
      locked.current = false;
      B(false);
    }
  }
  async function finishAnswer(id: string, analyze: boolean) {
    const pending = latest.current;
    if (pending?.adaptive?.pending !== id) return;
    const suggestion = analyze
      ? await window.learning.suggest(pending.model, id)
      : undefined;
    const active = latest.current;
    if (active?.adaptive?.pending !== id) return;
    const next = resolveAnswer(active, id, suggestion);
    if (next !== active) await transition(next);
  }
  function draft(next: {
    answer?: string;
    reason?: string;
    confidence?: number;
  }) {
    const d = { answer, reason, confidence, ...next };
    if (next.answer !== undefined) A(next.answer);
    if (next.reason !== undefined) R(next.reason);
    if (next.confidence !== undefined) C(next.confidence);
    window.learning.draft(d);
  }
  function resumeCourse(i: number) {
    return act(async () => {
      const next = resume(current, i) as Session;
      await save(next);
      restoreDraft(next);
      F(null);
      U(false);
    });
  }
  function goHome() {
    U(true);
    F(null);
    E("");
  }
  function newLesson() {
    if (model === "Formula")
      void act(() =>
        chooseModel(
          layout.lessonModel !== "Formula" ? layout.lessonModel : "Yerel",
        ),
      );
    goHome();
  }
  function newPractice() {
    if (model !== "Formula") void act(() => chooseModel("Formula"));
    goHome();
  }
  function openSession() {
    U(false);
    F(null);
    E("");
  }
  function openTopic(t: Topic) {
    if (!s) return;
    U(false);
    F(t);
  }
  function openSessionMap(id?: string) {
    if (!s) return;
    const at = id ?? sessionMap.map?.activeId ?? sessionMap.map?.targetId ?? "";
    if (!guarded) return setMapAt(at);
    void act(async () => {
      await save(openEvidence(current) as Session);
      setMapAt(at);
    });
  }
  function openStage(name: string) {
    const el = document.querySelector<HTMLElement>(
      `.flow .stage[aria-label="${name}"]`,
    );
    if (!el) return false;
    el.scrollIntoView({ block: "start" });
    el.dataset.flash = "true";
    setTimeout(() => delete el.dataset.flash, 1400);
    if (!pinned) setPanelOpen(false);
    return true;
  }

  const n = s?.nodes[s.index],
    phase = s?.phase || "",
    editing = setup || !s,
    local = model === "Yerel",
    formula = model === "Formula";
  const independent = s?.adaptive
    ? !!s.adaptive.question && !s.help
    : phase === "practice" && !s?.help;
  const reference =
    !local && !formula && !source.trim()
      ? demos.find(
          (d) =>
            d.name.toLocaleLowerCase("tr") ===
            goal.trim().toLocaleLowerCase("tr"),
        )?.text
      : undefined;
  const question = s?.adaptive
    ? s.adaptive.question?.prompt
    : n && questionFor(n, phase);
  const courses = useMemo(() => (s ? sortedCourses(s) : []), [s]);
  const sessionMap = useMemo(() => {
    if (!s) return { map: null, error: "" };
    try {
      return { map: buildSessionMap(s) as SessionMapData, error: "" };
    } catch (e) {
      return { map: null, error: errorText(e) };
    }
  }, [s]);
  // Opening the map in independent practice reveals explanations, so it is
  // recorded as help, the same as opening the source.
  const guarded = !!s && independent && phase === "practice";
  const concepts: Concept[] = useMemo(() => graph(courses), [courses]);
  const view = !loaded
    ? "loading"
    : editing
      ? "start"
      : focus
        ? "map"
        : "lesson";

  // Narrow windows give the whole width to the lesson: the sidebar slides
  // over the page and the side panel floats instead of taking a column.
  const narrow = width < 1000;
  const sidebarPinned = sidebarOpen && !narrow;
  const mainWidth = width - (sidebarPinned ? sidebarWidth : 0);
  const canPin = mainWidth >= 880;
  const pinned = layout.panelMode === "pinned" && canPin;
  useEffect(() => {
    if (prefsLoaded) setSidebarOpen(narrow ? false : layout.sidebar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow, prefsLoaded]);
  useEffect(() => {
    if (prefsLoaded)
      setPanelOpen(
        canPin && layout.panelMode === "pinned" ? layout.panelOpen : false,
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canPin, prefsLoaded]);
  useEffect(() => {
    if (view !== "lesson") setMapAt(null);
    if (narrow) setSidebarOpen(false);
    if (!pinned) setPanelOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);
  function toggleSidebar() {
    const next = !sidebarOpen;
    setSidebarOpen(next);
    if (!narrow) setLayout({ sidebar: next });
  }
  function togglePanel() {
    const next = !panelOpen;
    setPanelOpen(next);
    if (pinned) setLayout({ panelOpen: next });
  }
  function ask(text: string) {
    setPassage(text);
    setLayout({ panelTab: "side" });
    if (!panelOpen) {
      setPanelOpen(true);
      if (pinned) setLayout({ panelOpen: true });
    }
    setFocusKey((k) => k + 1);
  }
  const chatKey = s?.ordinal ?? 0;
  const pushMessage = useCallback(
    (m: Message) =>
      setChats((c) => ({ ...c, [chatKey]: [...(c[chatKey] ?? []), m] })),
    [chatKey],
  );
  useEffect(() => setPassage(""), [chatKey]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const modal = document.querySelector("dialog[open]");
      if (e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) {
        const key = e.key.toLowerCase();
        if (key === "k") {
          e.preventDefault();
          if (palette) setPalette(false);
          else if (!modal && !busy) setPalette(true);
        } else if (key === "b" && !modal) {
          e.preventDefault();
          toggleSidebar();
        } else if (key === "j" && !modal && view === "lesson") {
          e.preventDefault();
          togglePanel();
        } else if (key === "," && !modal && !busy) {
          e.preventDefault();
          showSettings("appearance");
        }
      } else if (e.key === "Escape" && !modal) {
        if (view === "lesson" && panelOpen && !pinned) {
          setPanelOpen(false);
          return;
        }
        if (narrow && sidebarOpen) {
          setSidebarOpen(false);
          return;
        }
        if (!focus || setup) return;
        const target = e.target as HTMLInputElement;
        if (["INPUT", "TEXTAREA"].includes(target.tagName) && target.value)
          return;
        F(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const commands: Command[] = [];
  if (s && n) {
    if (view !== "lesson")
      commands.push({
        group: "Dersler",
        name: "Derse dön",
        detail: s.goal,
        icon: "lesson",
        run: openSession,
      });
    if (!independent)
      commands.push({
        group: "Dersler",
        name: "Bilgi haritam",
        detail: "Kavram ağı",
        icon: "graph",
        run: () => {
          U(false);
          F(focus ?? n);
        },
      });
    if (!independent && view === "lesson")
      commands.push({
        group: "Dersler",
        name: "Oturum haritası",
        detail: "Bu dersin ön koşulları",
        icon: "graph",
        run: () => openSessionMap(),
      });
  }
  if (view !== "start")
    commands.push({
      group: "Dersler",
      name: "Ana ekran",
      detail: "Bilgi grafiği ve yeni ders",
      icon: "home",
      run: goHome,
    });
  commands.push(
    {
      group: "Dersler",
      name: "Yeni hedef",
      detail: "Yeni ders başlat",
      icon: "plus",
      run: newLesson,
    },
    {
      group: "Dersler",
      name: "Yeni alıştırma",
      detail: "Formül atölyesi",
      icon: "pencil",
      run: newPractice,
    },
  );
  if (s) {
    s.history.forEach((h, i) => {
      if (!h.phase || h.index === undefined || !h.nodes[h.index]) return;
      commands.push({
        group: "Önceki dersler",
        name: h.goal,
        detail: h.phase === "done" ? "Özeti aç" : "Kaldığım yerden devam et",
        icon: "lesson",
        run: () => void resumeCourse(i),
      });
    });
    if (!independent)
      concepts.forEach((c) =>
        commands.push({
          group: "Kavramlar",
          name: c.topic.title,
          detail: states[c.topic.status],
          icon: "graph",
          run: () => {
            U(false);
            F(c.topic);
          },
        }),
      );
  }
  commands.push({
    group: "Model",
    name: "Model ayarları",
    icon: "sliders",
    run: () => showSettings("models"),
  });
  for (const p of providers)
    commands.push({
      group: "Model",
      name: p.label,
      detail: p.id === model ? "Seçili" : p.mode,
      icon: p.mode === "Bu Mac" ? "device" : "cloud",
      run: () => void act(() => chooseModel(p.id)),
    });
  commands.push(
    {
      group: "Görünüm",
      name: "Ayarlar",
      detail: "Tema ve okuma",
      icon: "gear",
      keys: "⌘,",
      run: () => showSettings("appearance"),
    },
    {
      group: "Görünüm",
      name: sidebarOpen ? "Kenar çubuğunu gizle" : "Kenar çubuğunu göster",
      icon: "sidebar",
      keys: "⌘B",
      run: toggleSidebar,
    },
  );
  if (view === "lesson")
    commands.push({
      group: "Görünüm",
      name: panelOpen ? "Yan paneli kapat" : "Yan paneli aç",
      icon: "panel",
      keys: "⌘J",
      run: togglePanel,
    });
  commands.push(
    {
      group: "Tema",
      name: "macOS’u izle",
      detail: appearance.theme === "system" ? "Seçili" : undefined,
      icon: "eye",
      run: () =>
        setAppearance({ ...appearance, theme: "system", overrides: {} }),
    },
    ...presets.map((p) => ({
      group: "Tema",
      name: p.name,
      detail:
        appearance.theme === p.id
          ? "Seçili"
          : p.kind === "dark"
            ? "Koyu"
            : "Açık",
      icon: "eye",
      run: () => setAppearance({ ...appearance, theme: p.id, overrides: {} }),
    })),
  );

  const lead = !sidebarPinned && (
    <div className="bar-lead">
      <button
        className="icon-button"
        onClick={toggleSidebar}
        aria-label="Kenar çubuğunu göster"
        aria-expanded={false}
        title="Kenar çubuğunu göster (⌘B)"
      >
        <Icon name="sidebar" />
      </button>
      {s && view !== "start" && (
        <button className="bar-new" disabled={busy} onClick={newLesson}>
          + Yeni hedef
        </button>
      )}
    </div>
  );

  function importFile(file: File) {
    void act(async () => {
      if (file.size > 96000 || !/[.](txt|md)$/i.test(file.name))
        throw Error("En çok 96 KB boyutunda TXT veya Markdown dosyası seç.");
      const text = await file.text();
      if (!text.trim() || text.includes("\0"))
        throw Error("Okunabilir bir metin seç.");
      if (formula) FT(text);
      else S(text);
    });
  }
  function begin() {
    void act(async () => {
      const g = local ? demos[demo].name : formula ? formulaGoal : goal,
        t = local
          ? demos[demo].text
          : formula
            ? formulaText
            : (reference ?? source);
      const nodes = local ? demos[demo].nodes : await createLesson(g, t);
      await save(
        start(g, t, nodes, model, current, {
          adaptive: local && demo === 0,
        }) as Session,
      );
      U(false);
      F(null);
      A("");
      R("");
      C(50);
    });
  }

  return (
    <div
      className="app"
      data-sidebar={sidebarOpen ? (narrow ? "overlay" : "open") : "closed"}
      data-view={view}
    >
      {sidebarOpen && (
        <>
          {narrow && (
            <div
              className="scrim"
              aria-hidden="true"
              onClick={() => setSidebarOpen(false)}
            />
          )}
          <Sidebar
            s={view === "loading" ? null : s}
            view={view}
            busy={busy}
            independent={independent}
            home={goHome}
            newLesson={newLesson}
            newPractice={newPractice}
            openSession={openSession}
            resume={(i) => void resumeCourse(i)}
            openTopic={openTopic}
            settings={() => showSettings("appearance")}
            close={toggleSidebar}
          />
        </>
      )}
      {settings && (
        <Preferences
          model={model}
          ready={ready}
          refresh={refresh}
          choose={chooseModel}
          close={() => showSettings(null)}
          section={settings}
          appearance={appearance}
          setAppearance={setAppearance}
          dark={dark}
        />
      )}
      {palette && <Commands items={commands} close={() => setPalette(false)} />}
      {error && (
        <div className="toast">
          <Icon name="alert" />
          <p role="alert">{error}</p>
          <button
            className="icon-button small"
            onClick={() => E("")}
            aria-label="Uyarıyı kapat"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
      {view === "loading" ? (
        <main className="view loading-view" aria-busy="true">
          <header className="view-bar">{lead}</header>
          <p className="loading-note" role="status">
            Dersler yükleniyor…
          </p>
        </main>
      ) : view === "start" ? (
        <HomeView
          hasSession={!!s}
          concepts={concepts}
          courses={courses}
          model={model}
          busy={busy}
          demo={demo}
          setDemo={D}
          demos={demos}
          goal={goal}
          setGoal={G}
          source={source}
          setSource={S}
          formulaGoal={formulaGoal}
          setFormulaGoal={FG}
          formulaText={formulaText}
          setFormulaText={FT}
          reference={reference}
          ready={ready}
          refresh={() => void refresh()}
          progress={progress}
          start={begin}
          choose={(id) => void act(() => chooseModel(id))}
          setMode={(practice) =>
            void act(() =>
              chooseModel(
                practice
                  ? "Formula"
                  : layout.lessonModel !== "Formula"
                    ? layout.lessonModel
                    : "Yerel",
              ),
            )
          }
          settings={() => showSettings("models")}
          openTopic={openTopic}
          importFile={importFile}
          graphOn={layout.graph}
          setGraphOn={(v) => setLayout({ graph: v })}
          view={layout.homeView}
          setView={(v) => setLayout({ homeView: v })}
          lead={lead}
        />
      ) : (
        s &&
        n &&
        (focus ? (
          <KnowledgeMap
            session={s}
            focus={focus}
            select={F}
            lead={lead}
            view={layout.mapView}
            setView={(v) => setLayout({ mapView: v })}
            wide={mainWidth >= 900}
          />
        ) : (
          <SessionView
            s={s}
            n={n}
            question={question}
            independent={independent}
            busy={busy}
            model={model}
            ready={ready}
            answer={answer}
            reason={reason}
            confidence={confidence}
            setAnswer={(v) => draft({ answer: v })}
            setReason={(v) => draft({ reason: v })}
            setConfidence={(v) => draft({ confidence: v })}
            resolvePending={(id, analyze) =>
              act(() => finishAnswer(id, analyze))
            }
            submitAnswer={(analyze) =>
              act(async () => {
                const id = s.adaptive?.question?.id;
                if (id) {
                  if (latest.current !== s) return;
                  const pending = recordAnswer(
                    s,
                    id,
                    answer,
                    confidence,
                    reason,
                  );
                  if (pending === s) return;
                  await transition(pending);
                  await finishAnswer(id, analyze && !!reason.trim());
                  return;
                }
                await transition(submit(s, answer, confidence, reason));
              })
            }
            returnToQuestion={() => act(() => transition(leaveReview(s)))}
            reviewPrerequisite={(id) =>
              act(() => transition(reviewPrerequisite(current, id)))
            }
            requestHelp={() => act(() => save(requestHelp(current)))}
            openEvidence={() => act(() => save(openEvidence(current)))}
            askFeedback={(last) =>
              act(async () => {
                const feedback = await window.learning.feedback(model, {
                  quote: n.quote,
                  question: question!,
                  answer: last.answer,
                  reason: last.reason,
                });
                await save({
                  ...current!,
                  attempts: [...s.attempts.slice(0, -1), { ...last, feedback }],
                });
              })
            }
            canRetry={(i) => canRetry(s, i)}
            retry={(i) =>
              act(async () => {
                await save(retry(s, i));
                restoreDraft(null);
              })
            }
            next={() => act(() => save(submit(s, "", 0, "")))}
            newGoal={() => U(true)}
            openTopic={openTopic}
            showExample={demos.some(
              (d) =>
                d.text === s.source &&
                d.nodes.some((x) => x.id === n.id && x.quote === n.quote),
            )}
            exampleId={
              s.source === analysisMaterial && n.id === "py.lookup"
                ? "sales.lookup"
                : n.id
            }
            choose={(id) => void act(() => chooseModel(id))}
            settings={() => showSettings("models")}
            ask={ask}
            lead={lead}
            palette={() => setPalette(true)}
            panelOpen={panelOpen}
            togglePanel={togglePanel}
            pinned={pinned}
            panel={
              panelOpen && (
                <RightPanel
                  s={s}
                  n={n}
                  independent={independent}
                  model={model}
                  ready={ready}
                  tab={layout.panelTab}
                  setTab={(t) => setLayout({ panelTab: t })}
                  width={layout.panelWidth}
                  setWidth={(w) =>
                    setLayout({
                      panelWidth: Math.round(Math.min(560, Math.max(280, w))),
                    })
                  }
                  pinned={pinned}
                  canPin={canPin}
                  toggleMode={() =>
                    setLayout({
                      panelMode: pinned ? "floating" : "pinned",
                    })
                  }
                  close={togglePanel}
                  map={sessionMap.map}
                  mapError={sessionMap.error}
                  guarded={guarded}
                  openMap={openSessionMap}
                  openStage={openStage}
                  passage={passage}
                  setPassage={setPassage}
                  fallback={question ?? n.explanation}
                  messages={chats[chatKey] ?? []}
                  push={pushMessage}
                  focusKey={focusKey}
                />
              )
            }
          />
        ))
      )}
      {mapAt !== null && view === "lesson" && s && (
        <SessionMap
          key={s.ordinal ?? 0}
          map={sessionMap.map}
          error={sessionMap.error}
          initial={mapAt}
          restricted={independent}
          busy={busy}
          view={layout.mapView}
          setView={(v) => setLayout({ mapView: v })}
          canReview={(id) => canReviewPrerequisite(current, id)}
          review={(id) =>
            void act(async () => {
              await transition(reviewPrerequisite(current, id) as Session);
              setMapAt(null);
            })
          }
          back={() =>
            void act(async () => {
              await transition(leaveReview(s) as Session);
              setMapAt(null);
            })
          }
          close={() => setMapAt(null)}
          openGlobal={
            independent
              ? null
              : (id) => {
                  setMapAt(null);
                  U(false);
                  F(s.nodes.find((x) => x.id === id) ?? n ?? null);
                }
          }
        />
      )}
    </div>
  );
}
