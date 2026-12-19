import { translatePlan, initializePlan, revisePlan, insertPrerequisite, resumePreviousConcept,
  scheduleReview, selectNextConcept, skipMasteredConcept } from "./roadmap.mjs";
import mastery from "../desktop/mastery.cjs";
import { questionForConcept, requestQuestion, QuestionUnavailable, firstCheckKind } from "./roadmap-questions.mjs";
import { translateGraph } from "./document-language.mjs";
import { archive } from "./flow.mjs";

const blank = () => ({status:"untested", attempts:[], reviewAt:null});
const assessable = ["application","transfer","review"];
const colors = {untested:"gray",review:"yellow",misconception:"yellow",assisted:"blue",mastered:"green"};
const nodeFor=(d,id)=>d.graph.nodes.find(n=>n.id===id);

const applicable=q=>q.taskType==="application" || q.taskType==="situation";

// A visit to another concept or day must not clear an unfinished question's help.
function remember(session) {
  const d=session.document;
  const {question:q,activeId:id,hints}=d;
  if(!q || (!hints.length && !session.draft)) return d;
  const item=d.learner[id];
  const pending={...item.pending,[q.id]:{hints,draft:session.draft}};
  return {...d,learner:{...d.learner,[id]:{...item,pending}}};
}

function exhausted(d,id) {
  return {...d,activeId:id,question:null,hints:[],draft:undefined,exhausted:true,
    result:d.run,run:null};
}

// A translated question is still the same assessment, even if the original
// version was answered or exposed in a different session.
function sameTask(a,q) {
  return a.questionId===q.id || a.id===q.id || a.prompt===q.prompt ||
    (!!q.scenario && a.scenario===q.scenario) || (!!q.taskId && a.taskId===q.taskId);
}

function present(d,id,kind,teach=false) {
  if(!id) return {...d,activeId:null,question:null,hints:[],draft:undefined,exhausted:false};
  const {attempts,pending}=d.learner[id];
  const variant=attempts.filter(a=>a.kind===kind).length;
  let next;
  try {
    next=requestQuestion(d,id,kind,variant);
    if(!teach && !d.run && assessable.includes(kind) && attempts.some(a=>sameTask(a,next.question))) {
      next=requestQuestion(d,id,"review",attempts.filter(a=>a.kind==="review").length);
      if(attempts.some(a=>sameTask(a,next.question)))return exhausted(d,id);
    }
  } catch(error) {
    if(error instanceof QuestionUnavailable) return exhausted(d,id);
    throw error;
  }
  const prior=pending?.[next.question.id];
  const hints=new Set(prior?.hints);
  if(teach)hints.add("lesson");
  // The lesson and the hint both display the example verbatim. This also
  // covers jumping via the atlas before ever answering the teaching item.
  const showedExample=a=>a.hints?.some(h=>h==="lesson" || h==="hint");
  if(next.question.kind==="application" && next.question.scenario &&
     (attempts.some(showedExample) || Object.values(pending??{}).some(showedExample)))
    hints.add("example");
  return {...next,exhausted:false,draft:prior?.draft,hints:[...hints]};
}

function check(d,id) {
  const seen=d.learner[id].attempts;
  const first=firstCheckKind(nodeFor(d,id));
  const order=first==="transfer"?["transfer","application","review"]:assessable;
  const kind=order.find(k=>!seen.some(a=>a.kind===k)) ?? "review";
  return present(d,id,kind);
}

// A recall-only success completes this pass but leaves the topic due for review.
function proceed(d) {
  const path=d.roadmap.path.filter(id=>!d.deferred?.includes(id));
  const id=selectNextConcept({...d.roadmap,path},d.learner);
  if(!id && d.roadmap.path.length)return exhausted(d,d.activeId);
  return present(d,id,d.learner[id]?.attempts.length?"review":"diagnostic");
}

// Projection for the existing sidebar, search, history, drafts and file store.
// The full source graph and evidence stay separate from the classic flow.
function project(session,d,attempt=undefined) {
  const nodes=session.nodes.map(n=>({...n,status:colors[d.learner[n.id].status]}));
  const index=Math.max(0,nodes.findIndex(n=>n.id===d.activeId));
  const {draft,...document}=d;
  return {...session,document,nodes,index,draft,help:!!d.hints.length,
    attempts:attempt?[...session.attempts,attempt]:session.attempts,
    phase:d.question?"document":"done"};
}

function projectedNode(n) {
  return {id:n.id,title:n.title,...(n.sourceTitle?{sourceTitle:n.sourceTitle}:{}),
    quote:n.sourceQuote,requires:n.requires,explanation:n.description,example:n.application??"",alternatives:[]};
}

// A draft and its choices belong together. Only re-render a blank item
// when the same assessment and answer position can be preserved.
function localizedItem(document,draft,previousGraph) {
  const {question:q,graph,cache}=document;
  if(!q?.conceptId || !q.kind || q.language===graph.language || draft?.answer || draft?.reason)return document;
  const variant=Number(q.id.split(":").at(-1));
  if(!Number.isSafeInteger(variant) || variant<0)return document;
  try {
    const next=questionForConcept(graph,q.conceptId,q.kind,variant);
    // Older diagnostics predate task metadata and used a different shuffle.
    // Translate each choice by node identity, retaining its position and key.
    if(q.kind==="diagnostic" && !q.taskType && next.id===q.id && next.sourceQuote===q.sourceQuote){
      const options=q.options.map(option=>{
        const matches=previousGraph.nodes.filter(n=>n.title===option);
        if(matches.length===1)return graph.nodes.find(n=>n.id===matches[0].id)?.title;
      });
      if(options.every(Boolean) && new Set(options).size===options.length &&
          options[q.options.indexOf(q.key)]===next.key){
        const item={...next,options};
        return {...document,question:item,cache:{...cache,[q.id]:item}};
      }
      return document;
    }
    if(next.id!==q.id || next.taskType!==q.taskType || next.scenario!==q.scenario ||
      next.options.length!==q.options.length || next.options.indexOf(next.key)!==q.options.indexOf(q.key) ||
      (q.taskId && q.taskId!==next.taskId))return document;
    return {...document,question:next,cache:{...cache,[q.id]:next}};
  } catch(error) {
    if(error instanceof QuestionUnavailable)return document;
    throw error;
  }
}

export function setDocumentLanguage(session,language,copy={}) {
  const d=session.document;
  if(!d || !["en","tr","az"].includes(language))return session;
  if(d.graph.language===language && session.sessionLearningLanguage===language)return session;
  const nodesWithCopy=d.graph.nodes.map(n=>copy[n.id]?
    {...n,translations:{...n.translations,[language]:copy[n.id]}}:n);
  const graph=translateGraph({...d.graph,nodes:nodesWithCopy},language);
  const roadmap=translatePlan(graph,d.roadmap);
  const byId=new Map(graph.nodes.map(n=>[n.id,n]));
  const nodes=session.nodes.map(n=>({...n,...projectedNode(byId.get(n.id))}));
  const document=localizedItem({...d,graph,roadmap},session.draft,d.graph);
  return {...session,sessionLearningLanguage:language,nodes,document};
}

export function beginDocument(graph,goal,model,old=null,now=Date.now(),languages={}) {
  graph=translateGraph(graph,languages.sessionLearningLanguage);
  const history=old?archive(old):[];
  const documents=history.toReversed().filter(h=>h.document).map(remember);
  const learner={}, cache={};
  for(const node of graph.nodes) {
    const prior=documents.filter(d=>
      nodeFor(d,node.id)?.sourceQuote===node.sourceQuote)
      .sort((a,b)=>(b.learner[node.id].attempts.at(-1)?.time??0)-(a.learner[node.id].attempts.at(-1)?.time??0))[0];
    const previous=prior?.learner[node.id]??blank();
    // A reimport may start in another language. Keep any selected answer
    // paired with its original options when the same document is reopened.
    if(prior?.graph.source===graph.source) {
      for(const [key,{draft}] of Object.entries(previous.pending??{})) {
        const question=prior.cache[key];
        if(question && (draft?.answer || draft?.reason))cache[key]=question;
      }
    }
    // Old versions certified definition matching. Only import explicit,
    // supported evidence that has not been contradicted by a later answer.
    const proof=previous.attempts.findLast(a=>!a.correct || applicable(a));
    learner[node.id]=previous.status==="mastered" && !(proof && applicable(proof) && mastery.hasMastery(proof))
      ? {...previous,status:"review",reviewAt:null} : previous;
  }
  const roadmap=initializePlan(graph,goal,learner,now);
  const d={graph,roadmap,learner,cache,hints:[],feedback:null,returnPoint:null,run:null,result:null};
  const nodes=graph.nodes.map(projectedNode);
  return project({...languages,goal,source:graph.source,model,history,ordinal:history.length,nodes,attempts:[]},proceed(d));
}

export function openDocumentConcept(session,id,action) {
  session=setDocumentLanguage(session,session.sessionLearningLanguage);
  const d={...remember(session),returnPoint:null,run:null,result:null,feedback:null};
  if(!nodeFor(d,id)) return session;
  const next=action==="learn"?present(d,id,"comprehension",true):
    action==="review"?present(d,id,"review"):check(d,id);
  return project(session,next);
}

export function documentHelp(session,hint) {
  session=setDocumentLanguage(session,session.sessionLearningLanguage);
  const d=session.document;
  if(!d.question || d.run?.day===6 || d.hints.includes(hint)) return session;
  const document=remember({...session,document:{...d,hints:[...d.hints,hint]}});
  return {...session,help:true,document};
}

function runQuestion(d) {
  const {day,ids,index}=d.run;
  const id=ids[index];
  if(!id) return {...d,run:null,result:d.run,activeId:null,hints:[],question:null,draft:undefined};
  if(day===0) return present(d,id,"diagnostic");
  if(day===4) return present(d,id,"review");
  if(day===5 || day===6) {
    const tried=d.learner[id].attempts;
    const order=day===6?["transfer","application"]:["application","transfer"];
    return present(d,id,order.find(k=>!tried.some(a=>a.kind===k)) ?? "review");
  }
  return present(d,id,"comprehension",true);
}
export function startDay(session,day) {
  session=setDocumentLanguage(session,session.sessionLearningLanguage);
  const d=remember(session);
  const ids=d.roadmap.days[day]?.ids;
  if(!ids?.length) return session;
  return project(session,runQuestion({...d,deferred:[],returnPoint:null,feedback:null,result:null,run:{day,ids,index:0,answers:[]}}));
}
export function continueDocument(session) {
  session=setDocumentLanguage(session,session.sessionLearningLanguage);
  return project(session,proceed({...remember(session),result:null,run:null,feedback:null}));
}

function diagnosis(d,n,draft,correct) {
  if(correct) return null;
  const known=n.requires.map(id=>nodeFor(d,id));
  const lower=text=>text.toLocaleLowerCase(d.graph.language??"az");
  const mentioned=known.find(x=>[draft.answer,draft.reason??""].some(text=>
    [x.title,x.sourceTitle].some(title=>title && lower(text).includes(lower(title)))));
  const gap=mentioned??known.find(x=>!skipMasteredConcept(d.learner,x.id));
  const edge=d.graph.edges.find(e=>e.from===gap?.id && e.to===n.id && e.type==="requires");
  const confusion=n.misconceptions.find(m=>lower(m).includes(lower(draft.answer)));
  const reasons={
    en:["Check the defining feature again.","You were confident in that answer. Compare it with the explanation in the source."],
    tr:["Ayırt edici özelliği tekrar kontrol et.","Bu yanıttan emindin. Seçimini kaynaktaki açıklamayla karşılaştır."],
    az:["Əsas xüsusiyyəti yenidən yoxla.","Bu cavaba əmin idin. Seçimini mənbədəki izahla müqayisə et."]
  };
  return {prerequisite:gap?.id,reason:confusion||edge?.reason||
    reasons[d.graph.language??"az"][Number(draft.confidence>=75)]};
}

function nextStep(d,attempt,draft) {
  const {id,kind,correct,mastered,diagnosis}=attempt;
  if(attempt.needsMaterial && kind==="application" && !d.run) {
    const review=present(d,id,"review");
    if(review.question && applicable(review.question))return review;
  }
  if(attempt.needsMaterial && !d.run)d={...d,deferred:[...new Set([...(d.deferred??[]),id])]};
  const complete=mastered || attempt.needsMaterial;
  if(complete && d.returnPoint) return resumePreviousConcept(d);
  if(d.run && !d.returnPoint && (d.run.day===0 || d.run.day>=5 || complete || attempt.repeated && correct && !attempt.help)) {
    const run={...d.run,index:d.run.index+1,answers:[...d.run.answers,attempt]};
    return runQuestion({...d,run,feedback:run.day===6?null:d.feedback});
  }
  if(complete) return proceed(d);
  if(!correct && diagnosis.prerequisite && !d.returnPoint && !d.hints.includes("foundation")) {
    const sub=insertPrerequisite(d,diagnosis.prerequisite,draft);
    return present(sub,sub.activeId,"comprehension",true);
  }
  if(!correct) {
    if(kind==="diagnostic") return present(d,id,"predict");
    if(kind==="comprehension") return present(d,id,"application",true);
    return present(d,id,"comprehension",true);
  }
  if(kind==="predict") return present(d,id,"comprehension",true);
  if(kind==="comprehension" && attempt.help) {
    // Teaching includes node.application verbatim. Use the other authored
    // situation if available, otherwise use a fresh calculation or recall.
    if(nodeFor(d,id).application) return present(d,id,"transfer");
    const review=present(d,id,"review");
    if(review.question && applicable(review.question))return review;
  }
  return check(d,id);
}

export function submitDocument(session,questionId,draft,now=Date.now()) {
  session=setDocumentLanguage(session,session.sessionLearningLanguage);
  const d=session.document;
  const q=d.question;
  if(!q || q.id!==questionId || !q.options.includes(draft.answer) ||
    !Number.isFinite(draft.confidence) || draft.confidence<0 || draft.confidence>100) return session;
  const id=d.activeId;
  const old=d.learner[id];
  const correct=draft.answer===q.key;
  // A paused session predates any answers or hints in later imports. Check
  // the matching source at submission too, without overwriting its draft.
  let repeated=old.attempts.some(a=>sameTask(a,q));
  const hints=new Set(d.hints);
  for(const {document:other} of session.history) {
    const item=other?.learner[id];
    if(!item || nodeFor(other,id)?.sourceQuote!==q.sourceQuote)continue;
    repeated ||= item.attempts.some(a=>sameTask(a,q));
    for(const [key,pending] of Object.entries(item.pending??{})) {
      const task=other.cache[key];
      if(task && sameTask(task,q))for(const hint of pending.hints)hints.add(hint);
    }
  }
  const help=hints.size>0;
  const eligible=assessable.includes(q.kind) && applicable(q);
  const {uncertain,independent,mastered}=mastery.awardFor({correct,help,confidence:draft.confidence,
    reason:draft.reason,repeated,eligible,taskType:q.taskType});
  const needsMaterial=correct && !help && !uncertain && !eligible && assessable.includes(q.kind);
  const attempt={...draft,id,questionId,kind:q.kind,taskType:q.taskType??"recognition",
    taskId:q.taskId,language:q.language,scenario:q.scenario,prompt:q.prompt,correct,time:now,help,hints:[...hints],
    independent,mastered,repeated,uncertain,needsMaterial,phase:assessable.includes(q.kind)?"practice":"measure",
    diagnosis:diagnosis(d,nodeFor(d,id),draft,correct)};
  const retain=correct && !eligible && !uncertain && skipMasteredConcept(d.learner,id,now);
  const status=mastered || retain?"mastered":!correct && draft.confidence>=75?"misconception":correct && help?"assisted":"review";
  const pending={...old.pending};
  delete pending[questionId];
  const updated={status,pending,attempts:[...old.attempts,attempt]};
  const learner={...d.learner,[id]:{...updated,reviewAt:retain?old.reviewAt:scheduleReview(updated,now)}};
  const roadmap=revisePlan(d.graph,d.roadmap,learner,now);
  const next=nextStep({...d,learner,roadmap,feedback:attempt},attempt,draft);
  return project(session,next,attempt);
}
