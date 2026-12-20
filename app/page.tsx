"use client";
import { LanguageContext, LanguageConfirmation, label, type Choice, type Lang, type Preferences as LanguagePrefs } from "./Languages";
import teaching from "../desktop/teaching.cjs";
import languages from "../desktop/language.cjs";
import { setDocumentLanguage } from "./document-learning.mjs";
import { displayGoal, t, getUILanguage, setUILanguage } from "./ui-i18n";
import { Commands, type Command } from "./Commands";
import { DocumentLesson } from "./DocumentLesson";
import type { AtlasView } from "./Atlas";
import { beginDocument, documentHelp } from "./document-learning.mjs";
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
  type Course,
  type Session,
  type Topic,
} from "./model";

const examples = [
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
const sidebarWidth = 240;

// The same rule applies to the open course and to a paused one in history.
function protectedQuestion(course: Course & { help?: boolean }) {
  const doc = course.document;
  if (doc)
    return doc.run?.day === 6 || (!!doc.question && (!course.help || !doc.hints.length));
  if (course.help) return false;
  return course.adaptive
    ? !!course.adaptive.question
    : course.phase === "measure" || course.phase === "practice";
}

export default function Home() {
  const [s, set] = useState<Session | null>(null),
    [model, M] = useState("Yerel"),
    [demo, D] = useState(0),
    [customFormulaGoal, FG] = useState<string>(),
    [customFormula, FT] = useState<string>(),
    [settings, showSettings] = useState<Section | null>(null),
    [progress, setProgress] = useState<string[] | null>(null),
    [documentProgress, setDocumentProgress] = useState(""),
    [customGoal, G] = useState<string>(),
    [customSource, S] = useState<string>(),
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
  const [prefs,setPreferences]=useState<LanguagePrefs>({interfaceLanguage:"en",defaultLearningLanguage:"auto"});
  const [override,choose]=useState<Choice>();
  const [confirmation,setConfirmation]=useState<{initial:Lang;finish:(result?:Lang)=>void}>();
  const choice=override??prefs.defaultLearningLanguage;
  const preset=choice==="auto"?prefs.interfaceLanguage:choice;
  const demos=useMemo(()=>examples.map(d=>{
    const nodes=teaching.topics(d.nodes,preset,true) as Topic[];
    return {name:teaching.text(d.name,preset),nodes,text:nodes.map(n=>n.quote).join("\n")};
  }),[preset]);
  const goal=customGoal??demos[2].name;
  const sourceDraft=customSource??demos[2].text;
  const formulaGoal=customFormulaGoal??teaching.text("Satıştan kâr hesaplamak",preset);
  const formulaDraft=customFormula??{
    en:"Revenue = price × quantity\nProfit = Revenue - cost",
    az:"Gəlir = qiymət × say\nMənfəət = Gəlir - xərc",
    tr:"Gelir = fiyat × adet\nKâr = Gelir - gider"
  }[preset];
  function applyLanguages(next:LanguagePrefs) {
    setUILanguage(next.interfaceLanguage);
    document.documentElement.lang=next.interfaceLanguage;
    setPreferences(next);
  }
  async function updateLanguages(patch:Partial<LanguagePrefs>){
    try{
      const next=await window.learning.saveLanguages({...prefs,...patch});
      if(patch.defaultLearningLanguage)choose(undefined);
      applyLanguages(next);
    }catch(e){E(errorText(e))}
  }
  async function resolve(text:string,goal:string){
    const resolved=languages.resolveLanguage(choice,text,goal,prefs.interfaceLanguage);
    const initial=resolved.sessionLearningLanguage as Lang;
    const lang=resolved.needsConfirmation?await new Promise<Lang|undefined>(done=>{
      setConfirmation({initial,finish:value=>{setConfirmation(undefined);done(value)}});
    }):initial;
    if(!lang)return;
    return {sessionLearningLanguage:lang,detectedSourceLanguage:resolved.detectedSourceLanguage as Lang|null};
  }
  function changeLanguage(lang:Lang){
    if(!current||lang===current.sessionLearningLanguage)return;
    void act(async()=>{
      let next;
      if(current.document){
        const provider=current.analysisModel;
        if(provider && provider!=="Ollama" &&
           !window.confirm(label(prefs.interfaceLanguage,"translate").replace("{0}",provider)))return;
        const copy=provider ? await window.learning.translateDocument(lang) : {};
        next=setDocumentLanguage(current,lang,copy);
      }
      else if(current.builtin)next=teaching.switchBuiltin(current,lang);
      else{
        const provider=current.generationModel??current.model;
        if(!["Apple","Formula"].includes(provider)&&["OpenAI","OpenRouter","Claude","Codex"].includes(current.model)
          && !window.confirm(label(prefs.interfaceLanguage,"translate").replace("{0}",current.model)))return;
        next=teaching.switchGenerated(current,lang,await window.learning.translateLesson(lang));
      }
      await transition(next as Session);
      if(focus&&current.nodes.includes(focus))F(next.nodes[current.nodes.indexOf(focus)]);
    });
  }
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
  const [atlas, setAtlas] = useState<{ view: AtlasView; id?: string } | null>(null);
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
    let active=true;
    const unsubscribe=window.learning.onSettings(()=>{if(!locked.current&&!document.querySelector("dialog[open]"))showSettings("appearance")});
    window.learning.languages()
      .catch(()=>({interfaceLanguage:languages.systemLanguage(navigator.language) as Lang,defaultLearningLanguage:"auto" as const}))
      .then(async prefs=>{
        if(!active)return null;
        applyLanguages(prefs);
        return window.learning.load();
      })
      .then((stored) => {
        if(!active)return;
        const x=teaching.withLanguages(stored) as Session|null;
        latest.current = x;
        set(x);
        restoreDraft(x);
        M(x?.model || "Yerel");
      })
      .catch((e) => E(errorText(e)))
      .finally(() => {
        if(!active)return;
        B(false);
        setLoaded(true);
      });
    return ()=>{active=false;unsubscribe()};
  }, []);
  useEffect(() => {
    setAppearanceState(loadAppearance());
    setLayoutState(loadLayout());
    setPrefsLoaded(true);
  }, []);
  // The theme script already painted the saved theme; apply only once loaded.
  useEffect(() => {
    if (prefsLoaded) applyAppearance(appearance, dark);
  }, [appearance, dark, prefsLoaded]);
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
  async function createLesson(goal: string, source: string,language:Lang) {
    if (model !== "Ollama")
      return window.learning.generate(model, goal, source, language);
    setProgress([]);
    const unsubscribe = window.learning.onLessonProgress(setProgress);
    try {
      return await window.learning.generate(model, goal, source, language);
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
      const next = teaching.withLanguages(resume(current, i)) as Session;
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
  function openDocumentAtlas(view: AtlasView, id?: string) {
    if (!current?.document || current.document.run?.day === 6) return;
    void act(async () => {
      const next = documentHelp(current, "map");
      if (next !== current) await transition(next);
      U(false);
      F(null);
      setAtlas({ view, id });
    });
  }
  function openTopic(t: Topic) {
    if (!s || protectedQuestion(s)) return;
    if (s.document && s.nodes.includes(t)) return openDocumentAtlas("map", t.id);
    const archived = s.history.findIndex((h) => protectedQuestion(h) && h.nodes.includes(t));
    if (archived !== -1) return void resumeCourse(archived);
    U(false);
    F(t);
  }
  function openSessionMap(id?: string) {
    if (!s || s.document || s.adaptive?.pending) return;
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
  const independent = !!s && protectedQuestion(s);
  // Returning home must not prefill the composer with a protected source.
  // Keep the actual draft intact so it can be restored after the question.
  const protectedCourses = useMemo(
    () => s ? [s, ...s.history].filter(protectedQuestion) : [],
    [s],
  );
  function revealsSource(text: string) {
    return protectedCourses.some((course) => {
      return course.source === text || teaching.containsQuotation(text,course.nodes[course.index ?? 0]);
    });
  }
  const source = revealsSource(sourceDraft) ? "" : sourceDraft;
  const formulaText = revealsSource(formulaDraft) ? "" : formulaDraft;
  const reference =
    !local && !formula && !source.trim() && !protectedCourses.length
      ? demos.find(
          (d) =>
            d.name.toLocaleLowerCase(preset) ===
            goal.trim().toLocaleLowerCase(preset),
        )?.text
      : undefined;
  const question = s?.adaptive
    ? s.adaptive.question?.prompt
    : n && questionFor(n, phase);
  // Home, search and the global map share the same filtered courses.
  const mapSession = useMemo(() => {
    if (!s || independent) return null;
    return { ...s, history: s.history.filter((h) => !protectedQuestion(h)) };
  }, [s, independent]);
  const courses = useMemo(() => mapSession ? sortedCourses(mapSession) : [], [mapSession]);
  const sessionMap = useMemo(() => {
    if (!s || s.document) return { map: null, error: "" };
    try {
      return { map: buildSessionMap(s) as SessionMapData, error: "" };
    } catch (e) {
      return { map: null, error: errorText(e) };
    }
  }, [s, getUILanguage()]);
  // Save assistance before revealing explanations, including diagnostics.
  const guarded = independent && !s?.document;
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
        group: t("Dersler"),
        name: t("Derse dön"),
        detail: displayGoal(s),
        icon: "lesson",
        run: openSession,
      });
    if (!independent && !s.document)
      commands.push({
        group: t("Dersler"),
        name: t("Bilgi haritam"),
        detail: t("Kavram ağı"),
        icon: "graph",
        run: () => {
          U(false);
          F(focus ?? n);
        },
      });
    if (!independent && !s.document && view === "lesson")
      commands.push({
        group: t("Dersler"),
        name: t("Oturum haritası"),
        detail: t("Bu dersin ön koşulları"),
        icon: "graph",
        run: () => openSessionMap(),
      });
  }
  if (view !== "start")
    commands.push({
      group: t("Dersler"),
      name: t("Ana ekran"),
      detail: t("Bilgi grafiği ve yeni ders"),
      icon: "home",
      run: goHome,
    });
  commands.push(
    {
      group: t("Dersler"),
      name: t("Yeni hedef"),
      detail: t("Yeni ders başlat"),
      icon: "plus",
      run: newLesson,
    },
    {
      group: t("Dersler"),
      name: t("Yeni alıştırma"),
      detail: t("Formül atölyesi"),
      icon: "pencil",
      run: newPractice,
    },
  );
  if (s) {
    s.history.forEach((h, i) => {
      if (!h.phase || h.index === undefined || !h.nodes[h.index]) return;
      commands.push({
        group: t("Önceki dersler"),
        name: displayGoal(h),
        detail: h.phase === "done" ? t("Özeti aç") : t("Kaldığım yerden devam et"),
        icon: "lesson",
        run: () => void resumeCourse(i),
      });
    });
    if (!independent)
      concepts.forEach((c) =>
        commands.push({
          group: t("Kavramlar"),
          name: c.topic.title,
          detail: states[c.topic.status],
          icon: "graph",
          run: () => openTopic(c.topic),
        }),
      );
  }
  commands.push({
    group: t("Model"),
    name: t("Model ayarları"),
    icon: "sliders",
    run: () => showSettings("models"),
  });
  for (const p of providers)
    commands.push({
      group: t("Model"),
      name: p.label,
      detail: p.id === model ? t("Seçili") : t(p.mode),
      icon: p.mode === "Bu Mac" ? "device" : "cloud",
      run: () => void act(() => chooseModel(p.id)),
    });
  commands.push(
    {
      group: t("Görünüm"),
      name: t("Ayarlar"),
      detail: t("Tema ve okuma"),
      icon: "gear",
      keys: "⌘,",
      run: () => showSettings("appearance"),
    },
    {
      group: t("Görünüm"),
      name: sidebarOpen ? t("Kenar çubuğunu gizle") : t("Kenar çubuğunu göster"),
      icon: "sidebar",
      keys: "⌘B",
      run: toggleSidebar,
    },
  );
  if (view === "lesson")
    commands.push({
      group: t("Görünüm"),
      name: panelOpen ? t("Yan paneli kapat") : t("Yan paneli aç"),
      icon: "panel",
      keys: "⌘J",
      run: togglePanel,
    });
  commands.push(
    {
      group: t("Tema"),
      name: t("macOS’u izle"),
      detail: appearance.theme === "system" ? t("Seçili") : undefined,
      icon: "eye",
      run: () =>
        setAppearance({ ...appearance, theme: "system", overrides: {} }),
    },
    ...presets.map((p) => ({
      group: t("Tema"),
      name: p.name,
      detail:
        appearance.theme === p.id
          ? t("Seçili")
          : (p.kind === "dark" ? t("Koyu") : t("Açık tema")) === p.name
            ? undefined
            : p.kind === "dark"
              ? t("Koyu")
              : t("Açık tema"),
      icon: "eye",
      run: () => setAppearance({ ...appearance, theme: p.id, overrides: {} }),
    })),
  );

  const lead = !sidebarPinned && (
    <div className="bar-lead">
      <button
        className="icon-button"
        onClick={toggleSidebar}
        aria-label={t("Kenar çubuğunu göster")}
        aria-expanded={false}
        title={t("Kenar çubuğunu göster (⌘B)")}
      >
        <Icon name="sidebar" />
      </button>
      {s && view !== "start" && (
        <button
          className="bar-new icon-button"
          disabled={busy}
          onClick={newLesson}
          aria-label={t("Yeni hedef")}
          title={t("Yeni hedef")}
        >
          <Icon name="plus" />
        </button>
      )}
    </div>
  );

  function importFile(file: File) {
    void act(async () => {
      if (!/[.](txt|md)$/i.test(file.name))
        throw Error(t("TXT veya Markdown dosyası seç."));
      const text = await file.text();
      if (!text.trim() || text.includes("\0"))
        throw Error(t("Okunabilir bir metin seç."));
      if (formula) FT(text);
      else S(text);
    });
  }
  function analyze(goal:string,text:string,provider?:string,preset=false) {
    void act(async()=>{
      const policy=await resolve(text,goal);
      if(!policy)return;
      const unsubscribe=window.learning.onDocumentProgress(setDocumentProgress);
      try {
        const graph=await window.learning.analyzeDocument(goal,text,provider,policy.sessionLearningLanguage);
        if(!graph) return;
        await transition(beginDocument(graph,goal,model,current,Date.now(),{...policy,analysisModel:provider,...(preset && {goalPreset:"exam-week"})}) as Session);
        choose(undefined);
        U(false);
        F(null);
      } finally {
        unsubscribe();
        setDocumentProgress("");
      }
    });
  }
  function begin() {
    void act(async () => {
      const g=local?demos[demo].name:formula?formulaGoal:goal;
      const text=local?demos[demo].text:formula?formulaText:reference??source;
      const policy=await resolve(text,g);
      if(!policy)return;
      const generated=local?demos[demo].nodes:await createLesson(g,text,policy.sessionLearningLanguage);
      const nodes=Array.isArray(generated)?generated:generated.nodes;
      const evidence=Array.isArray(generated)?text:generated.source;
      await transition(start(g,evidence,nodes,model,current,{
        ...policy,builtin:local,adaptive:local&&demo===0,generatedSource:!Array.isArray(generated)
      }) as Session);
      choose(undefined);
      U(false);
      F(null);
    });
  }

  return (
    <LanguageContext.Provider value={{prefs,choice,choose,update:updateLanguages,busy,current:s?.sessionLearningLanguage,change:changeLanguage}}>
    {confirmation&&<LanguageConfirmation {...confirmation}/>}
    <div
      className="app"
      data-sidebar={sidebarOpen ? (narrow ? "overlay" : "open") : "closed"}
      data-view={view}
    >
      {loaded && sidebarOpen && (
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
            aria-label={t("Uyarıyı kapat")}
          >
            <Icon name="close" />
          </button>
        </div>
      )}
      {view === "loading" ? (
        <main className="view loading-view" aria-busy="true">
          <header className="view-bar">{lead}</header>
          <p className="loading-note" role="status">
            {t("Dersler yükleniyor…")}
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
          hidePreview={revealsSource(demos[demo].text)}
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
          analyze={analyze}
          documentProgress={documentProgress}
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
        (focus && mapSession ? (
          <KnowledgeMap
            session={mapSession}
            focus={focus}
            select={(topic) => topic ? openTopic(topic) : F(null)}
            lead={lead}
            view={layout.mapView}
            setView={(v) => setLayout({ mapView: v })}
            wide={mainWidth >= 900}
          />
        ) : s.document ? (
          <DocumentLesson
            session={current!}
            lead={lead}
            busy={busy}
            change={draft}
            save={(fn) => act(() => transition(fn()))}
            atlas={atlas}
            openAtlas={openDocumentAtlas}
            closeAtlas={() => setAtlas(null)}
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
                let next=submit(s,answer,confidence,reason);
                if (next.attempts.at(-1)?.correct===false && !s.builtin &&
                    s.generationModel!=="Formula" && s.model===s.generationModel &&
                    ["Ollama","OpenAI","OpenRouter","Claude","Codex"].includes(s.model)){
                  const matches=await window.learning.evaluateAnswer(answer).catch(()=>false);
                  if(matches)next=submit(s,answer,confidence,reason,true);
                }
                await transition(next);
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
                  language:s.sessionLearningLanguage??"tr",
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
            showExample={!!s.builtin}
            exampleId={s.builtin&&s.nodes.some(x=>x.id==="sales.difference")&&n.id==="py.lookup"?"sales.lookup":n.id}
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
      {mapAt !== null && view === "lesson" && s && !s.document && (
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
    </LanguageContext.Provider>
  );
}
