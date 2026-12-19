"use strict";

// Keep physical PDF page boundaries, including empty pages. Offsets always
// refer to the exact canonical text returned to the reader as graph.source.
const lecture = /^(?:m[üu]haz[iİ]rə|lecture|chapter|lesson|unit|ders|böl[üu]m|fəsil)\s*[№#:.-]?\s*(\d+|[IVXLCDM]+)(?![\p{L}\p{N}])[.\s:–—-]*(.*)$/iu;
const section = /^(\d+(?:\.\d+)+)\.?\s*([\p{Lu}\p{Lt}].*)$/u;
const contents = /^(?:mündəricat|içindekiler|(?:table of )?contents)$/iu;
const clean = s=>s.replace(/\s+/gu," ").trim();
const trimTitle=s=>clean(s).replace(/\.+\s*\d*$/u,"").trim();
const formula = /^[\p{L}][\p{L}\p{N}_./-]*(?: [\p{L}][\p{L}\p{N}_-]*){0,4}(?:\([\p{L}\p{N}_, ]+\))?\s*=\s*[^=]+$/u;
const definition = /^([\p{Lu}\p{N}][\p{L}\p{N}.'’_\-/]*(?: [\p{L}\p{N}][\p{L}\p{N}.'’_\-/]*){0,5}?)(?:\s+\([^)]{1,80}\))?\s*(?:[–—:]\s*|\s+-\s+|\s+(?:is|are|means|denotes|refers to|requires|depends on|uses)\s+)(?=\S)/u;

function outline(raw, goal) {
  const pages=raw.normalize("NFC").replace(/\r\n?/g,"\n").split("\f");
  if(!pages.at(-1).trim() && pages.length>1) pages.pop();
  const lines=[],pageStarts=[];
  let source="";
  pages.forEach((page,i)=>{
    if(i) source+="\f";
    pageStarts.push(source.length);
    let blank=true,first=true;
    for(const line of page.split("\n")){
      const text=clean(line);
      if(!text){blank=true;continue;}
      if(!first) source+=blank?"\n":" ";
      const start=source.length;
      source+=text;
      lines.push({page:i+1,text,blank,start,end:source.length});
      blank=false;first=false;
    }
  });
  if(!source.trim()) throw Error("Metin bulunamadı. Taranmış PDF için önce OCR ile metin çıkar.");
  const tocPages=new Set();
  for(const [i,page] of pages.entries()){
    if(page.split("\n").some(l=>contents.test(clean(l))) || (page.match(/\.{4,}/g)||[]).length>=3)
      tocPages.add(i+1);
  }
  const toc=[],roots=[],headings=[];
  let entry;
  for(const l of lines){
    if(!tocPages.has(l.page))continue;
    if(lecture.test(l.text)||section.test(l.text)){
      entry={title:trimTitle(l.text),page:l.page};
      toc.push(entry);
    } else if(entry && !contents.test(l.text))entry.title=trimTitle(entry.title+" "+l.text);
  }
  const body=lines.filter(l=>!tocPages.has(l.page));
  const explicit=body.some(l=>lecture.test(l.text));
  const markdown=body.some(l=>/^#\s/u.test(l.text));
  const numbered=!explicit && !markdown && body.some(l=>/^\d+\.\s+\p{Lu}/u.test(l.text));
  let root,child=0;
  function openGroup(line,title,parentId,number){
    const id=parentId?parentId+"-section-"+(++child):"lecture-"+(roots.length+1);
    const group={id,title:trimTitle(title)||title, ...(parentId?{parentId}:{}), start:line.start,body:line.end,number};
    if(!parentId){root=group;roots.push(root);child=0;}
    headings.push(group);
    return group;
  }
  for(let i=0;i<body.length;i++){
    const l=body[i], text=l.text;
    const marker=lecture.exec(text);
    const sub=section.exec(text);
    if(marker || (!explicit && (/^#\s/.test(text) || (numbered && /^\d+\.\s+\p{Lu}/u.test(text) && text.length<110)))){
      const group=openGroup(l,text.replace(/^#\s+/,""),null,Number(marker?.[1])||roots.length+1);
      if(marker && !marker[2]){
        const known=toc.find(x=>lecture.exec(x.title)?.[1]===marker[1]);
        const titleLines=[];
        while(body[i+1]?.page===l.page){
          const next=body[i+1];
          if(section.test(next.text)||lecture.test(next.text)||/^#/.test(next.text)||formula.test(next.text)||(!known && definition.test(next.text)))break;
          if(titleLines.length && next.blank)break;
          if(!known && (next.text.length>100 || /[.!?]$/.test(next.text)))break;
          if(known && titleLines.length && clean(titleLines.join(" ")).length >= lecture.exec(known.title)[2].length-2) break;
          titleLines.push(next.text);group.body=next.end;i++;
        }
        group.title=known?.title || trimTitle([text,...titleLines].join(" "));
      }
    }else{
      if(!root && !explicit && !markdown && !numbered){
        root=openGroup(l,goal,null,1);root.body=l.start;
      }
      if(root && ((sub && (!explicit || Number(sub[1].split(".")[0])===root.number)) || /^#{2,}\s+/.test(text))){
        const group=openGroup(l,text.replace(/^#+\s+/,""),root.id);
        while(body[i+1]?.page===l.page && /^[\p{Ll}]/u.test(body[i+1].text) && !body[i+1].blank && !/[.!?]$/.test(group.title) && body[i+1].text.length < 55){
          group.title=trimTitle(group.title+" "+body[++i].text);
          group.body=body[i].end;
        }
      }
    }
  }
  if(!roots.length) throw Error("Başlıkların altında okunabilir metin bulunamadı.");
  const intervals=pageStarts.map((start,i)=>({start,end:pageStarts[i+1]??source.length,page:i+1}));
  function pageRange(start,end){
    return intervals.filter(p=>p.start<end && p.end>start).map(p=>p.page);
  }
  const sections=[],definitions=[],formulas=[];
  let lineIndex=0;
  headings.forEach((group,i)=>{
    const end=headings[i+1]?.start??source.length;
    const lectureId=group.parentId||group.id;
    const groupEnd=group.parentId?end:roots[roots.indexOf(group)+1]?.start??source.length;
    group.sourcePages=pageRange(group.start,groupEnd);
    const sentences=[];
    const record=(start,end)=>{
      const raw=source.slice(start,end),quote=raw.trim();
      if(!quote)return;
      const offset=start+raw.indexOf(quote);
      const text=clean(quote);
      const sourcePages=pageRange(offset,offset+quote.length);
      const sentence={text,sourcePages,offset};
      sentences.push(sentence);
      if(formula.test(text)||/\d\s*=\s*\d/u.test(text)) formulas.push({text,sourcePages});
      const term=definition.exec(text)?.[1];
      if(term)definitions.push({term,text,sourcePages});
    };
    let begin=group.body;
    while(lineIndex<body.length && body[lineIndex].start<end){
      const l=body[lineIndex++];
      if(l.start<group.body) continue;
      const single=formula.test(l.text) || /^(?:şəkil|figure|şekil)\s*[\d.]+/iu.test(l.text);
      if(single || l.blank || /^[•♦▪]|^\d+[.)]\s*\p{Lu}/u.test(l.text) || (definition.test(l.text) && !/[-(]$/.test(source.slice(begin,l.start).trimEnd()))){
        flush(l.start);
        if(single){if(formula.test(l.text))record(l.start,l.end);begin=l.end;continue;}
      }
    }
    flush(end);
    function flush(to){
      const part=source.slice(begin,to);
      let last=begin;
      for(const match of part.matchAll(/[.!?;](?=\s+(?:[\p{Lu}“"«•♦▪]|\d+\s*[).]))/gu)){
        const stop=begin+match.index+1;
        if(/(?:şək|fig|\bvə s|\bv[əe] s|\be\.g|\bi\.e|\bDr)\.$/iu.test(source.slice(Math.max(last,stop-6),stop)))continue;
        record(last,stop);last=stop;
      }
      record(last,to);begin=to;
    }
    sections.push({id:group.id,lectureId,start:group.body,end,sentences});
  });
  const groups=headings.map(({id,title,parentId,sourcePages})=>({id,title,...(parentId?{parentId}:{}),sourcePages}));
  const cover=lines.filter(l=>l.start<roots[0].start && !tocPages.has(l.page));
  const label=cover.find((l,i)=>/^fənn[iİ]ndən$/iu.test(cover[i+1]?.text));
  const title=label?.text || (markdown?roots[0].title:goal);
  return {title,source,groups,sections,pageStarts,toc,definitions,formulas,
    lectures:roots.map(({id,number,title,sourcePages})=>({id,number,title,sourcePages}))};
}
module.exports={outline,definition,formula,clean};
