import {SessionChoice, label, useLanguages} from "./Languages";
import {errorText} from "./workspace";
import { t } from "./ui-i18n";
import {useState} from "react";
import {Icon} from "./workspace";
import "./document.css";

export type Analyze = (goal:string,text:string,provider?:string,preset?:boolean)=>void;
export function DocumentStart({busy,progress,analyze,close,initialSource,initialGoal,ready}:{
  busy:boolean;progress:string;analyze:Analyze;close:()=>void;initialSource:string;initialGoal:string;ready:Record<string,boolean>|null;
}) {
  const {prefs}=useLanguages();
  const [editedGoal,setGoal]=useState(initialGoal||undefined);
  const goal=editedGoal??t("7 günde sınava hazırlanmak");
  const [pdf,setPDF]=useState<Awaited<ReturnType<typeof window.learning.pickPDF>>>(null);
  const [reading,setReading]=useState(false);
  const [error,setError]=useState("");
  async function pick(){
    setReading(true);
    setError("");
    try{
      const result=await window.learning.pickPDF();
      if(result){setPDF(result);setConsent(false)}
    }catch(e){setError(errorText(e))}
    finally{setReading(false)}
  }
  busy=busy||reading;
  const [source,setSource]=useState(initialSource);
  const [provider,setProvider]=useState("");
  const [consent,setConsent]=useState(false);
  const remote=provider && provider!=="Ollama";
  const disabled=busy || !goal.trim() || !!(remote && !consent);
  return <section className="composer-card document-start" aria-label={t("Belgeden öğren")}>
    <div className="card-head">
      <Icon name="file-up" size={20}/>
      <strong>{t("Belgeden öğren")}</strong>
      <button className="icon-button small" disabled={busy} aria-label={t("Kapat")} onClick={close}><Icon name="close" /></button>
    </div>
    <p role="status" className="start-note">{busy?progress||t("Belge hazırlanıyor…"): t("Tüm belge için bir harita oluşturulur. Ders planı hedefine ve yanıtlarına göre güncellenir.")}</p>
    <div className="card-fields">
      <label className="goal-field"><span className="field-label">{t("Hedef")}</span>
        <input autoFocus id="document-goal" disabled={busy} value={goal} onChange={e=>setGoal(e.target.value)} placeholder={t("Ne öğrenmek istiyorsun?")}/>
      </label>
      {pdf?<div className="pdf-review">
        <Icon name="file"/><strong>{pdf.name}</strong>
        <button disabled={busy} onClick={()=>{setPDF(null);setConsent(false)}}>{label(prefs.interfaceLanguage,"remove")}</button>
      </div>:<label className="source-field"><span className="field-label">{t("Kaynak")}</span>
        <textarea id="document-text" disabled={busy} rows={4} value={source} placeholder={t("Metni buraya yapıştır veya aşağıdan PDF seç.")} onChange={e=>{setSource(e.target.value);setConsent(false)}}/>
      </label>}
      <SessionChoice material={pdf?"":source} goal={goal} busy={busy} detection={pdf?.detection}/>
      {error&&<p role="alert">{error}</p>}
      <label className="document-provider prop"><span className="prop-label"><Icon name={provider&&provider!=="Ollama"?"cloud":"device"}/>{t("Analiz")}</span>
        <span className="prop-value">
          <select className="quiet" disabled={busy} value={provider} onChange={e=>{setProvider(e.target.value);setConsent(false)}}>
            <option value="">{t("Bu Mac’te · çevrimdışı")}</option>
            {["Ollama","Codex","Claude","OpenAI","OpenRouter"].map(p=><option key={p} value={p} disabled={!ready?.[p]}>{p}{!ready?.[p]?t(" · bağlı değil"):""}</option>)}
          </select>
        </span>
      </label>
      {remote && <label className="document-consent"><input disabled={busy} type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} />{t("Hedefim ve belgemin {0} hizmetine gönderilmesini kabul ediyorum. Kullanım ücretli olabilir.", provider)}</label>}
    </div>
    <div className="card-foot">
      <button data-document-pdf disabled={busy} className={pdf||source.trim()?"":"primary"} onClick={pick}><Icon name="file"/>{t("PDF seç")}</button>
      {pdf?<button className="primary" data-start-pdf disabled={disabled} onClick={()=>analyze(goal.trim(),pdf.raw,provider||undefined,editedGoal===undefined)}>{label(prefs.interfaceLanguage,"pdf")}</button>:<button data-document-text disabled={disabled || !source.trim()} className={source.trim()?"primary":""} onClick={()=>analyze(goal.trim(),source,provider||undefined,editedGoal===undefined)}>{t("Metni analiz et")}</button>}
    </div>
  </section>
}
