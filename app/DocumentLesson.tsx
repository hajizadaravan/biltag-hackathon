import { displayGoal, counted, courseTitle, getUILanguage, pageReference, percent, t, tIn } from "./ui-i18n";
import {useEffect,useRef} from "react";
import {Atlas, type AtlasView} from "./Atlas";
import {continueDocument,documentHelp,openDocumentConcept,startDay,submitDocument} from "./document-learning.mjs";
import type { Session } from "./model";
import { Icon } from "./workspace";
import { Confidence } from "./Confidence";
import { mastery, result as outcome } from "./mastery";
import "./document.css";

const labels: Record<string, string> = {
  diagnostic: "Ön değerlendirme", predict: "Tahmin", comprehension: "Kavrama",
  application: "Uygulama", transfer: "Yeni durum", review: "Tekrar",
};
const taskLabels: Record<string, string> = {
  recognition: "Kavramı tanı", cloze: "Boşluğu doldur", prerequisite: "Ön koşulu seç",
};
const links:[AtlasView,string,string][]=[["map","Bilgi haritası","waypoints"],["roadmap","Yol haritası","network"],["tree","Konu ağacı","list-tree"],["days","7 günlük plan","calendar-days"]];
type Draft=NonNullable<Session["draft"]>;
export function DocumentLesson({session,lead,busy,change,save,atlas,openAtlas,closeAtlas}:{
  session:Session;lead:React.ReactNode;busy:boolean;change:(draft:Partial<Draft>)=>void;
  save:(transform:()=>Session)=>Promise<void>;
  atlas:{view:AtlasView;id?:string}|null;
  openAtlas:(view:AtlasView)=>void;
  closeAtlas:()=>void;
}) {
  const d=session.document!;
  const lessonLanguage=session.sessionLearningLanguage ?? getUILanguage();
  const {question:q,run,result,graph,learner,roadmap,feedback}=d;
  const node=graph.nodes.find(n=>n.id===d.activeId);
  const draft=session.draft!;
  const scroll=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(scroll.current)scroll.current.scrollTop=0},[q?.id]);
  // 1 to 4 or A to D picks an option, unless the learner is typing somewhere.
  const options=q?.options;
  const latest=useRef(change);
  latest.current=change;
  useEffect(()=>{
    if(!options?.length||busy||atlas)return;
    const pick=(e:KeyboardEvent)=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented||e.isComposing)return;
      const el=e.target as HTMLElement|null;
      if(el?.closest("textarea, select, [contenteditable=\"true\"], dialog[open]")||(el instanceof HTMLInputElement&&!["radio","checkbox","range"].includes(el.type)))return;
      if(document.querySelector("dialog[open]"))return;
      const key=e.key.toLowerCase();
      const i="1234".includes(key)&&key.length===1?+key-1:"abcd".includes(key)&&key.length===1?key.charCodeAt(0)-97:-1;
      if(i<0||i>=options.length)return;
      e.preventDefault();
      latest.current({answer:options[i]});
    };
    window.addEventListener("keydown",pick);
    return ()=>window.removeEventListener("keydown",pick);
  },[options,busy,atlas]);
  const exam=run?.day===6;
  const teaching=!exam && (d.hints.includes("lesson")||d.hints.includes("hint"));
  const mastered=roadmap.scope.filter(id=>learner[id].status==="mastered").length;
  const previous=feedback && d.cache[feedback.questionId];
  const uncovered=graph.coverage?.uncoveredPages?.filter(page=>!graph.coverage?.frontMatterPages?.includes(page))??[];
  const rootCount=graph.groups.filter(g=>!g.parentId).length;
  const title=graph.title===session.goal ? displayGoal(session,lessonLanguage) : courseTitle(graph.title,lessonLanguage);
  const heading=q && node
    ? tIn(lessonLanguage,taskLabels[q.taskType??""] ?? labels[q.kind] ?? "Ders")
    : result ? roadmap.days[result.day].title : tIn(lessonLanguage,"Ders sonucu");
  const stem=q?q.prompt.indexOf("\n"):-1;
  const verdict=feedback?.correct?feedback.mastered?[mastery.independent.tone,mastery.independent.icon]:[mastery.assisted.tone,mastery.assisted.icon]:[mastery.review.tone,mastery.review.icon];
  return <main className="view document-lesson">
    <header className="view-bar">
      {lead}
      <div className="view-title">
        <span className="crumb" title={graph.sourceTitle ?? graph.title} lang={lessonLanguage}>{title}</span>
        <p lang={lessonLanguage}>{heading}</p>
      </div>
      <nav className="bar-actions" aria-label={t("Öğrenme planı")}>
        {links.map(([key,label,icon])=><button key={key} className="bar-action" disabled={busy||exam} data-atlas={key} aria-label={t(label)} title={t(label)} onClick={()=>openAtlas(key)}><Icon name={icon}/><span>{t(label)}</span></button>)}
      </nav>
    </header>
    <div className="document-scroll" ref={scroll}>
      <article className="page">
        <header className="page-head">
        <h1 className="page-title" title={graph.sourceTitle ?? graph.title} lang={lessonLanguage}>{title}</h1>
        <dl className="props document-props">
          <div className="prop"><dt><Icon name="target"/>{t("Hedef")}</dt><dd>{displayGoal(session)}</dd></div>
          <div className="prop"><dt><Icon name="book-open"/>{t("Kaynak")}</dt><dd>{counted(rootCount, "bölüm")} · {counted(graph.nodes.length, "kavram")}</dd></div>
          {!exam && <div className="prop"><dt><Icon name="chart-no-axes-column"/>{t("İlerleme")}</dt><dd>
            <span className="pill" data-tone={mastered?mastery.independent.tone:mastery.untested.tone}><Icon name={mastered?mastery.independent.icon:mastery.untested.icon}/>{mastered}/{roadmap.scope.length} {t("bağımsız")}</span>
          </dd></div>}
          {run && q && node && <div className="prop"><dt><Icon name="calendar-days"/>{t("Gün")}</dt><dd className="document-day">{tIn(lessonLanguage, "{0}. gün", run.day+1)} · {roadmap.days[run.day].title} · {run.index+1}/{run.ids.length}</dd></div>}
        </dl>
        </header>
        {uncovered.length>0 &&
          <details className="toggle document-warning"><summary><Icon name="chevron-right"/>{counted(uncovered.length, "sayfadan ayrı bir kavram çıkarılmadı")}</summary><div className="toggle-body">{t("Sayfalar ·")} {uncovered.join(", ")}{t(". Kapak ve içindekiler hariç.")}</div></details>}
        {feedback && previous && !exam && <div lang={lessonLanguage} className="document-feedback callout" role="status" data-correct={feedback.correct} data-tone={verdict[0]}>
          <Icon name={verdict[1]}/>
          <div>
            <strong className="callout-title">{feedback.correct?feedback.mastered?tIn(lessonLanguage, "Doğru. Bağımsız çözdün."):feedback.help?tIn(lessonLanguage, "Yardımla doğru yanıt verdin."):feedback.uncertain?tIn(lessonLanguage, "Doğru. Eminliğini yeni bir soruyla kontrol edelim."):feedback.repeated?tIn(lessonLanguage, "Doğru. Bu soruyu daha önce gördün."):tIn(lessonLanguage, "Doğru."):tIn(lessonLanguage, "Yanıtını gözden geçir.")}</strong>
            {feedback.needsMaterial && <p>{tIn(lessonLanguage, "Bu soru hatırlamayı ölçüyor. Bağımsız çözüm için yeni bir uygulama sorusu gerekiyor.")}</p>}
            {feedback.diagnosis?.reason && <p>{feedback.diagnosis.reason}</p>}
            {!feedback.correct && !d.returnPoint && <p>{tIn(lessonLanguage, "Doğru seçenek —")} {previous.key}</p>}
          </div>
        </div>}
        {q && node ? <>
          {d.returnPoint && <p className="document-day callout" data-tone="blue"><Icon name="corner-up-left"/><span>{tIn(lessonLanguage, "Önce “{0}” konusunu kontrol edelim. Sonra önceki soruya döneceksin.", node.title)}</span></p>}
          {d.hints.includes("foundation") && <p className="document-day guide"><Icon name="corner-down-right"/>{tIn(lessonLanguage, "Ön koşulu kontrol ettin. Artık önceki yanıtını değiştirebilirsin.")}</p>}
          <h2 className="phase-heading" lang={lessonLanguage}>{heading}</h2>
          {teaching && <section lang={lessonLanguage} className="document-teach callout">
            <Icon name="book-open"/>
            <div>
              <h3 className="callout-title" title={node.sourceTitle}>{node.title} · {pageReference(q.sourcePages,lessonLanguage)}</h3>
              <blockquote lang={session.detectedSourceLanguage ?? undefined}>{q.sourceQuote}</blockquote>
              {node.description.trim()!==q.sourceQuote.trim() && <p>{node.description}</p>}
              {"application" in node && !!node.application && <p>{tIn(lessonLanguage, "Örnek —")} {String(node.application)}</p>}
            </div>
          </section>}
          <form className="document-question" key={q.id} onSubmit={e=>{e.preventDefault();void save(()=>submitDocument(session,q.id,draft))}}>
            <fieldset lang={"language" in q && typeof q.language==="string" ? q.language : lessonLanguage} disabled={busy}>
              <legend>{stem<0?q.prompt:<>{q.prompt.slice(0,stem)}{"\n"}<span className="stem-detail">{q.prompt.slice(stem+1)}</span></>}</legend>
              <div className="document-options">
                {q.options.map((option,i)=><label key={option} className="document-option">
                  <input type="radio" name="document-answer" value={option} checked={draft.answer===option} onChange={()=>change({answer:option})}/>
                  <span className="option-key" aria-hidden="true">{String.fromCharCode(65+i)}</span>
                  <span className="option-text">{option}</span>
                </label>)}
              </div>
            </fieldset>
            <label className="field-title" htmlFor="document-reason">{t("Nasıl düşündün?")}</label>
            <textarea id="document-reason" placeholder={t("Neden böyle düşünüyorsun? (isteğe bağlı)")} disabled={busy} value={draft.reason} onChange={e=>change({reason:e.target.value})}/>
            <Confidence className="document-confidence" id="document-confidence" step={5} disabled={busy} value={draft.confidence} onChange={v=>change({confidence:v})}/>
            <div className="document-controls">
              <button className="primary" data-document-submit disabled={busy || !q.options.includes(draft.answer)}>{exam?t("Yanıtı kaydet"):t("Kontrol et")}</button>
              {!exam && !teaching && <button data-document-hint type="button" className="quiet" disabled={busy} onClick={()=>void save(()=>documentHelp(session,"hint"))}><Icon name="lightbulb"/>{t("İpucu")}</button>}
            </div>
            <small className="document-note"><Icon name="info"/>{exam?(d.hints.length?t("Önceki yardım kaydedildi. Sonuçlar en sonda gösterilecek."):t("Sonuçlar en sonda gösterilecek.")):d.hints.length?t("Bu deneme yardımlı kaydedilecek."):t("İpucunu veya haritayı açarsan bu deneme yardımlı kaydedilecek.")}</small>
          </form>
        </> : <>
          <h2 className="phase-heading" lang={lessonLanguage}>{heading}</h2>
          {result && <section lang={lessonLanguage} className="document-result">
            <h3>{result.answers.filter(a=>a.correct).length}/{result.answers.length} {tIn(lessonLanguage,"doğru yanıt")}</h3>
            {result.answers.map(a=><details key={a.questionId} className="toggle">
              <summary><Icon name="chevron-right"/><span className="result-mark" data-tone={outcome(a.correct).tone}><Icon name={outcome(a.correct).icon}/></span>{graph.nodes.find(n=>n.id===a.id)?.title}</summary>
              <div className="toggle-body">
                <p>{tIn(lessonLanguage,"Seçimin —")} {a.answer}</p>
                <p>{tIn(lessonLanguage,"Doğru yanıt —")} {d.cache[a.questionId].key}</p>
                <blockquote className="callout"><Icon name="quote"/><span>{d.cache[a.questionId].sourceQuote} · {pageReference(d.cache[a.questionId].sourcePages,lessonLanguage)}</span></blockquote>
              </div>
            </details>)}
          </section>}
          <p lang={lessonLanguage}>{counted(roadmap.weak.length, "konuda tekrar gerekiyor.", lessonLanguage)}</p>
          {d.exhausted && <p className="callout" data-tone="yellow"><Icon name="circle-alert"/><span>{tIn(lessonLanguage, "Bu konuda yeni kontrol sorusu kalmadı. Daha kapsamlı bir kaynak ekle veya haritadan başka bir konu seç.")}</span></p>}
          <div className="document-controls">
            {!d.exhausted && roadmap.path.length>0 && <button disabled={busy} className="primary" onClick={()=>void save(()=>continueDocument(session))}>{t("Derse devam et")}</button>}
            <button disabled={busy} onClick={()=>openAtlas("days")}><Icon name="calendar-days"/>{t("Gün seç")}</button>
          </div>
        </>}
      </article>
    </div>
    {atlas && !exam && (!q || d.hints.includes("map")) && <Atlas lessonLanguage={lessonLanguage} graph={graph} learner={learner} roadmap={roadmap} activeId={d.activeId} initialView={atlas.view} initialId={atlas.id} onClose={closeAtlas}
      onAction={(id,action)=>{closeAtlas();void save(()=>openDocumentConcept(session,id,action))}}
      onDay={day=>{closeAtlas();void save(()=>startDay(session,day))}}/>}
  </main>
}
