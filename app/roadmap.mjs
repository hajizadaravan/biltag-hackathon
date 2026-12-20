// A plan is a projection of a stable source graph and the learner's evidence.
// Replanning must never change the graph or erase an attempt.
import { validateGraph } from "./session-map.mjs";

const DAY = 86_400_000;
const lower = (s) => s.normalize("NFC").toLowerCase().replaceAll("i\u0307","i").replaceAll("ı","i");
const words = (s) => lower(s).match(/[\p{L}\p{N}]+/gu) ?? [];
const unique = (items) => [...new Set(items)];
const examGoal = (s) => /imtahan|sinaq|sinav|\bexams?\b|bütün|hamisi|7 gün|yeddi gün|yedi gün|(?:7|seven)[ -]days?/.test(lower(s));

export function scheduleReview(evidence, now = Date.now()) {
  const last = evidence.attempts.at(-1);
  if (!last) return null;
  if (evidence.status !== "mastered") return now + DAY;
  const streak = evidence.attempts.filter((x) => x.mastered).length;
  return now + [1, 3, 7, 14][Math.min(3, Math.max(0, streak - 1))] * DAY;
}

export function skipMasteredConcept(learner, id, now = Date.now()) {
  const item = learner[id];
  return item?.status === "mastered" && (item.reviewAt == null || item.reviewAt > now);
}

function targets(graph, goal) {
  // A narrow goal names the skill(s) to reach. A course-wide goal includes
  // every lecture. Never add relatedTo or applies edges as prerequisites.
  if (!examGoal(goal)) {
    const query = words(goal);
    const score = (title) => {
      const terms = words(title).filter((w) => w.length > 1);
      if (!terms.length) return 0;
      const hits = terms.filter((t) => query.some((q) =>
        q === t || (Math.min(t.length,q.length) >= 4 && (q.startsWith(t) || t.startsWith(q)))
      ));
      return hits.length === terms.length ? 2 : hits.length / terms.length;
    };
    const best = (items) => {
      const scored = items.map((item) => ({item, score:Math.max(score(item.title),score(item.sourceTitle??item.title),...(item.titleAliases??[]).map(score))}));
      const top = Math.max(0,...scored.map((s) => s.score));
      return scored.filter((s) => top && s.score === top).map((s) => s.item.id);
    };
    const nodes = best(graph.nodes);
    if (nodes.length) return nodes;
    const groups = new Set(best(graph.groups));
    for(const g of graph.groups) if(groups.has(g.parentId)) groups.add(g.id);
    const groupNodes = graph.nodes.filter((n) => groups.has(n.parentId));
    if(groupNodes.length) return groupNodes.map((n) => n.id);
  }
  return graph.nodes.map((n) => n.id);
}

function spread(items, limit) {
  if(items.length<=limit) return items;
  return Array.from({length:limit},(_,i)=>items[Math.round(i*(items.length-1)/(limit-1))]);
}

// Keep day boundaries anchored to the full scope, so completing one day
// never silently moves tomorrow’s material into a day the learner just left.
function daysFor(path, weak, scope, nodes, groups, language) {
  const text=(en,az,tr)=>language==="en"?en:language==="tr"?tr:az;
  const parent=new Map(groups.map(g=>[g.id,g.parentId]));
  const lectures=groups.filter(g=>!g.parentId);
  const lectureOf=(id)=>{
    let group=nodes.get(id).parentId;
    while(parent.get(group))group=parent.get(group);
    return lectures.findIndex(g=>g.id===group)+1;
  };
  const remaining=new Set(path);
  const chunks=[];
  let start=0;
  for(let day=0;day<5;day++){
    const target=Math.ceil((day+1)*scope.length/5);
    let end=target;
    // Prefer a lecture boundary if it is close to the ideal workload.
    const radius=Math.floor(scope.length/20);
    if(day<4)for(let distance=0;distance<=radius;distance++){
      const boundary=[target-distance,target+distance].find(i=>i>start && i<scope.length && lectureOf(scope[i-1])!==lectureOf(scope[i]));
      if(boundary){end=boundary;break;}
    }
    chunks.push(scope.slice(start,end).filter(id=>remaining.has(id)));
    start=end;
  }
  const details=(ids)=>{
    const lectures=unique(ids.map(lectureOf)).sort((a,b)=>a-b);
    const names=new Set(ids.map(id=>nodes.get(id).sourceTitle??nodes.get(id).title));
    const covers=(title)=>names.has(title);
    const objectives=[];
    if(covers("Multimediya"))objectives.push(text("Distinguish media types, hardware and software.","Media növlərini, avadanlığı və proqramları fərqləndir.","Medya türlerini, donanımı ve yazılımı ayırt et."));
    if(covers("Skaner"))objectives.push(text("Choose the right device to capture an image.","Təsvirin alınması üçün uyğun qurğunu seç.","Görüntüyü almak için uygun aygıtı seç."));
    if(covers("Səs kartı"))objectives.push(text("Distinguish recording from playback.","Yazı və səsləndirmə mərhələlərini ayır.","Kayıt ve oynatma aşamalarını ayırt et."));
    if(covers("Rastr qrafikası"))objectives.push(text("Choose a graphics technique for a photo and one for a logo.","Foto və loqo üçün qrafika üsulu seç.","Fotoğraf ve logo için uygun grafik yöntemlerini seç."));
    if(covers("Seçmə tezliyi"))objectives.push(text("Explain what hertz and bits measure.","Hers və bitin nəyi ölçdüyünü izah et.","Hertz ve bitin neyi ölçtüğünü açıkla."));
    if(covers("Animasiya"))objectives.push(text("Compare the ways frames are created.","Kadrların necə yarandığını müqayisə et.","Karelerin nasıl oluşturulduğunu karşılaştır."));
    if(covers("Hipermətn"))objectives.push(text("Show how readers use links to choose a path.","Oxucunun keçidlərlə necə yol seçdiyini göstər.","Okurun bağlantılarla nasıl yol seçtiğini göster."));
    if(covers("Slayd təqdimatı"))objectives.push(text("Choose tools for photos, presentations and diagrams.","Foto, təqdimat və sxem üçün alət seç.","Fotoğraf, sunum ve şema için araç seç."));
    if(!ids.length)return text("You have completed this section.","Bu hissədə açıq mövzu qalmayıb.","Bu bölümde çalışılacak konu kalmadı.");
    const title=nodes.get(ids[0]).title;
    return (lectures.length ? text("Sections · ","Bölmələr · ","Bölümler · ")+lectures.join(", ")+". " : "")+
      (objectives.join(" ") || text("Start with “"+title+"”. Test each concept with an example.","«"+title+"» mövzusundan başla. Hər anlayışı bir nümunədə yoxla.","“"+title+"” konusuyla başla. Her kavramı bir örnekle sınayarak ilerle."));
  };
  const study=[text("Initial assessment and foundations","İlkin yoxlama və təməl","İlk değerlendirme ve temel konular"),text("Distinguish key concepts","Anlayışları fərqləndir","Kavramları ayırt et"),text("Connect the concepts","Əlaqələri qur","Bağlantıları kur"),text("Apply what you know","Bilikləri tətbiq et","Öğrendiklerini uygula"),text("Finish the course and revisit weak areas","Son mövzular və zəif tərəflər","Son konular ve eksiklerin tekrarı")].map((title,i)=>{
    const ids=i===4 ? unique([...weak,...chunks[i]]) : chunks[i];
    return {title,ids,description:(i===4 && weak.length ? text("Review "+weak.length+(weak.length===1?" topic.":" topics."),weak.length+" mövzunu təkrarla.",weak.length+" konuyu tekrarla.")+" " : "")+details(chunks[i])};
  });
  return [
    ...study,
    { title:text("Mixed practice","Qarışıq məşq","Karma alıştırmalar"), ids:unique([...weak.slice(0,4),...spread(scope,10)]).slice(0,12),description:text("Alternate between problems from different sections.","Müxtəlif bölmələrdən tətbiq suallarını növbə ilə həll et.","Farklı bölümlerden uygulama sorularını sırayla çöz.") },
    { title:text("Practice exam","Sınaq imtahanı","Deneme sınavı"), ids:spread(scope,15),description:text("Answer without hints. You’ll see your results and the correct answers at the end.","İpucusuz həll et. Nəticə və düzgün cavablar sonda görünəcək.","İpucu kullanmadan çöz. Sonucunu ve doğru yanıtları sınavın sonunda göreceksin.") }
  ];
}

export function initializePlan(graph, goal, learner = {}, now = Date.now()) {
  if(!graph.nodes.length || validateGraph(graph.nodes).length)
    throw Error(graph.language==="en"?"Could not verify the concept prerequisites.":
      graph.language==="tr"?"Kavramların ön koşulları doğrulanamadı.":
      "Anlayışların ilkin şərtlərini yoxlamaq mümkün olmadı.");
  return revisePlan(graph, {goal, targets:targets(graph,goal)}, learner, now);
}

export function revisePlan(graph, plan, learner, now = Date.now()) {
  const nodes=new Map(graph.nodes.map((n)=>[n.id,n]));
  const closure = (remaining) => {
    const seen=new Set(), path=[];
    function visit(id) {
      if(seen.has(id) || (remaining && skipMasteredConcept(learner,id,now))) return;
      seen.add(id);
      for(const dep of nodes.get(id).requires) visit(dep);
      path.push(id);
    }
    for(const id of plan.targets) visit(id);
    return path;
  };
  const scope=closure(false);
  const weak=scope.filter((id)=>learner[id]?.attempts.length && !skipMasteredConcept(learner,id,now))
    .sort((a,b)=>Number(learner[b].status==="misconception")-Number(learner[a].status==="misconception"));
  const path=closure(true);
  // A later mistake on a foundation reopens it even if its child was mastered.
  for (const id of weak.toReversed()) if(!path.includes(id)) path.unshift(id);
  return {...plan,scope,path,weak,days:daysFor(path,weak,scope,nodes,graph.groups,graph.language)};
}

// A language preference is not a study event. Keep the same path, scope,
// due dates and day assignments until evidence changes.
export function translatePlan(graph,plan) {
  const nodes=new Map(graph.nodes.map(n=>[n.id,n]));
  const days=daysFor(plan.path,plan.weak,plan.scope,nodes,graph.groups,graph.language);
  return {...plan,days:plan.days.map((day,i)=>({...day,title:days[i].title,description:days[i].description}))};
}

export function selectNextConcept(plan, learner, now = Date.now()) {
  return plan.path.find((id)=>!skipMasteredConcept(learner,id,now)) ?? null;
}

// Keep the exact task and its draft while teaching the missed foundation.
export function insertPrerequisite(state, id, draft) {
  const current = state.graph.nodes.find((n)=>n.id===state.activeId);
  if(state.returnPoint || !current?.requires.includes(id)) return state;
  const {activeId,question,hints}=state;
  return {...state,activeId:id,returnPoint:{activeId,question,draft,hints},question:null,hints:[]};
}

export function resumePreviousConcept(state) {
  if(!state.returnPoint) return state;
  const {activeId,question,draft,hints}=state.returnPoint;
  return {...state,activeId,question,draft,hints:[...hints,"foundation"],returnPoint:null};
}
