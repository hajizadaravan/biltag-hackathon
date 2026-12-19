import { lectures, multimedia } from "./document-multimedia.mjs";

// Only use a paraphrase when the passage supports it. Unfamiliar subjects
// stay in the author's words, with localized teaching and instructions.
const definitions = [
  [["Revenue","Gəlir","Gelir"], /^(?:revenue|sales revenue|gəlir|satış gəliri|gelir|satış geliri|ciro|hasılat)$/, /(?:total (?:income|revenue) from sales|total sales|sales (?:income|revenue)|satış.*(?:toplam|ümumi|cəmi|elde edilen|əldə edilən))/,
    ["Total income from sales.","Satışdan əldə olunan ümumi məbləğdir.","Satışlardan elde edilen toplam tutardır."]],
  [["Cost","Xərc","Maliyet"], /^(?:cost|xərc|məsrəf|gider|maliyet)$/, /(?:production|producing|istehsal|üretim|üretmek)/,
    ["Money spent on production.","İstehsala sərf olunan məbləğdir.","Üretim için harcanan tutardır."]],
  [["Profit margin","Mənfəət marjası","Kâr marjı"], /^(?:(?:profit )?margin|(?:mənfəət )?marja(?:sı)?|(?:k[aâ]r )?marj[ıi]?)$/, /(?:profit.*(?:sales|revenue)|mənfəət.*satış|k[aâ]r.*satış)/,
    ["Profit as a share of sales.","Mənfəətin satış məbləğinə nisbətidir.","Kârın satış tutarına oranıdır."]],
  [["Profit","Mənfəət","Kâr"], /^(?:profit|mənfəət|k[aâ]r)$/, /(?:revenue.*(?:minus|less|deduct|cost|expense)|(?:gelir|gəlir).*(?:xərc|maliyet|gider).*(?:çıx|çıkar|düş))/,
    ["What remains of revenue after deducting costs.","Gəlirdən xərcləri çıxdıqdan sonra qalan məbləğdir.","Gelirden maliyetleri çıkardıktan sonra kalan tutardır."]],
  [["Profit","Mənfəət","Kâr"], /^(?:profit|mənfəət|k[aâ]r)$/, /^(?:profit (?:requires|needs|depends on) revenue|mənfəət gəlir tələb edir|k[aâ]r gelir gerektirir)[.!]?$/,
    ["This calculation requires revenue.","Bunu hesablamaq üçün gəliri bilmək lazımdır.","Bu hesaplama için geliri bilmek gerekir."]],
  [["Forecast","Proqnoz","Tahmin"], /^(?:forecast|proqnoz|tahmin)$/, /(?:future demand|gələcək.*tələb|gelecek.*talep)/,
    ["An estimate of future demand.","Gələcək tələbatın nə qədər olacağına dair hesablamadır.","Gelecekteki talebin ne kadar olacağına ilişkin öngörüdür."]],
  [["Budget","Büdcə","Bütçe"], /^(?:budget|büdcə|bütçe)$/, /(?:future spending|gələcək.*xərc|gelecek.*harcama)/,
    ["A plan for future spending.","Gələcək xərclərin planıdır.","Gelecekteki harcamaları gösteren plandır."]],
  [["Interest","Faiz","Faiz"], /^(?:interest|faiz)$/, /(?:borrowing|borc|borç)/,
    ["The price paid for borrowing money.","Borc puldan istifadəyə görə ödənən haqqdır.","Borç alınan parayı kullanmanın bedelidir."]],
  [["Principal","Əsas borc","Anapara"], /^(?:principal|əsas borc|anapara)$/, /(?:initial|original|ilkin|başlangıç)/,
    ["The amount originally borrowed.","İlkin olaraq borc götürülən məbləğdir.","Başlangıçta borç alınan tutardır."]],
  [["Balance","Qalıq","Bakiye"], /^(?:balance|qalıq|bakiye)$/, /(?:outstanding|ödənilməmiş|ödenmemiş)/,
    ["The amount still owed.","Borcun hələ ödənilməmiş hissəsidir.","Borcun henüz ödenmemiş kısmıdır."]],
  [["Pixel","Piksel","Piksel"], /^(?:pixel|piksel)$/, /(?:smallest (?:picture )?(?:element|unit)|ən kiçik (?:element|vahid)|en küçük (?:birim|öğe))/,
    ["The smallest unit of a digital image.","Rəqəmsal təsvirin ən kiçik vahididir.","Dijital görüntünün en küçük birimidir."]],
  [["Pixel","Piksel","Piksel"], /^(?:pixel|piksel)$/, /(?:colou?red dot|rəngli nöqtə|renkli nokta)/,
    ["A colored dot in an image.","Təsvirin rəngli nöqtəsidir.","Görüntüdeki renkli bir noktadır."]],
  [["Multimedia","Multimediya","Multimedya"], /^(?:multimedia|multimediya|multimedya)$/, /(?:combination of media|(?:combine|integrate).*media|(?:mətn|metin).*(?:səs|ses).*(?:birləş|birleş))/,
    ["Combines several forms of media.","Müxtəlif media növlərini birləşdirir.","Farklı medya türlerini bir araya getirir."]],
  [["Scanner","Skaner","Tarayıcı"], /^(?:scanner|skaner|tarayıcı)$/, /(?:captur.*document|digiti[sz].*(?:document|image)|(?:sənəd|təsvir).*rəqəmsal|(?:belge|görüntü).*dijital)/,
    ["A device for making digital copies of documents.","Sənədlərin rəqəmsal surətini yaradan qurğudur.","Belgelerin dijital kopyasını oluşturan aygıttır."]]
];
const index={en:0,az:1,tr:2};
const canonical=s=>s.normalize("NFC").toLowerCase().replaceAll("i\u0307","i").replace(/\s+/g," ").trim();
const course="multimediya texnologiyalari";
const isCourseTitle=title=>canonical(title).replaceAll("ı","i")===course;
function localTitle(title,language,isCourse) {
  const choose=(en,az,tr)=>[en,az,tr][index[language]];
  if(isCourse) {
    if(isCourseTitle(title)) return choose("Multimedia technologies",title,"Multimedya teknolojileri");
    if(language==="az")return title;
    const translation=lectures.get(title)?.[language];
    if(translation)return translation;
  }
  const prefix=/^(?:lecture|ders|m[üu]hazirə|chapter|bölüm|fəsil)\s*(\d+|[IVXLCDM]+)[.:–— -]*/iu.exec(title);
  const rest=title.slice(prefix?.[0].length??0);
  const labels=[
    ["Exam","İmtahan","Sınav"],
    ["Business basics","Biznesin əsasları","İşletmenin temelleri"],
    ["Business analysis","Biznes təhlili","İş analizi"],
    ["Finance","Maliyyə","Finans"],
    ["Graphics","Qrafika","Grafik"],
    ["Multimedia","Multimediya","Multimedya"],
    ["Image","Təsvir","Görüntü"],
    ["Light","İşıq","Işık"],
    ["Camera","Kamera","Kamera"]
  ];
  const name=labels.find(group=>group.some(text=>canonical(text)===canonical(rest)))?.[index[language]]??rest;
  const marker=prefix && (/^(?:chapter|bölüm|fəsil)/iu.test(prefix[0])?choose("Chapter","Fəsil","Bölüm"):choose("Lecture","Mühazirə","Ders"));
  return prefix?marker+" "+prefix[1]+(name?". "+name:""):name;
}

function localNode(node,language,isCourse) {
  // Retain only original teaching fields, never copies of whole graphs.
  const original=node.original??{
    title:node.title,description:node.description,application:node.application,
    learningObjectives:node.learningObjectives,misconceptions:node.misconceptions
  };
  const term=canonical(original.title), quote=canonical(node.sourceQuote);
  const formula=quote.includes("=");
  const entry=formula ? undefined : definitions.find(([,name,test])=>name.test(term)&&test.test(quote));
  const media=multimedia.get(original.title);
  const localized=media && (node.vocabularyTerm || isCourse) ? media[language] : null;
  const choose=(en,az,tr)=>[en,az,tr][index[language]];
  // Formula identifiers are part of the expression. Keep them unchanged.
  const translated=node.translations?.[language];
  const ai=node.aiLanguage===language;
  const title=localized?.title || entry?.[0][index[language]] || translated?.title || (ai && !formula && node.learningTitle) || original.title;
  const titleAliases=entry?.[0] ?? (localized || isCourse && media
    ? [original.title,media.en.title,media.tr.title] : [original.title]);
  const description=ai?original.description:localized?.description || entry?.[3][index[language]] ||
    translated?.description || (node.aiLanguage?node.sourceQuote:original.description);
  const application=original.application && (localized?.application || original.application);
  const misconceptions=ai || !localized ? (node.aiLanguage&&!ai?[]:original.misconceptions) :
    localized.misconception?[localized.misconception]:[];
  const objective=formula?choose("Calculate "+title+" using the given values.",title+" üçün verilmiş qiymətlərdən nəticəni hesabla.","Verilen değerlerle “"+title+"” sonucunu hesapla."):
    choose("Explain “"+title+"” in your own words.","“"+title+"” anlayışını öz sözlərinlə izah et.","“"+title+"” kavramını kendi sözlerinle açıkla.");
  return {...node,original,sourceTitle:original.title,title,titleAliases,description,
    ...(application?{application}:{}),misconceptions,
    learningObjectives:ai?original.learningObjectives:[objective],
    situation:media?.[language]?.situation,
    localizedTeaching:!!(entry || ai || translated || media && (node.vocabularyTerm || isCourse)),
    salesTotal:entry?.[0][0]==="Revenue"};
}

export function translateGraph(graph,language) {
  if(!Object.hasOwn(index,language) || graph.language===language)return graph;
  const sourceTitle=graph.sourceTitle??graph.title;
  const isCourse=isCourseTitle(sourceTitle??"") && graph.nodes.some(n=>(n.sourceTitle??n.title)==="Multimediya");
  const group=g=>{
    const sourceTitle=g.sourceTitle??g.title;
    return {...g,sourceTitle,title:localTitle(sourceTitle,language,isCourse),
      titleAliases:Object.keys(index).map(code=>localTitle(sourceTitle,code,isCourse))};
  };
  const groups=graph.groups.map(group);
  const nodes=graph.nodes.map(n=>localNode(n,language,isCourse));
  const names=new Map([...groups,...nodes].map(n=>[n.id,n.title]));
  const edges=graph.edges.map(e=>{
    const from=names.get(e.from), to=names.get(e.to);
    const sourceReason=e.sourceReason??e.reason;
    if(e.aiLanguage===language || language==="az" && !e.aiLanguage && isCourse)
      return {...e,sourceReason,reason:sourceReason};
    const messages={
      contains:["Source section · "+to,"Mənbədəki bölmə · "+to,"Kaynak bölümü · "+to],
      requires:["To understand “"+to+"”, first review “"+from+"”.","«"+to+"» mövzusunu anlamaq üçün əvvəlcə «"+from+"» mövzusunu təkrarla.","“"+to+"” konusunu anlamak için önce “"+from+"” konusunu gözden geçir."],
      applies:["“"+from+"” uses “"+to+"”.","«"+from+"» mövzusunda «"+to+"» tətbiq olunur.","“"+from+"” konusunda “"+to+"” kullanılır."],
      relatedTo:["Compare “"+from+"” with “"+to+"”.","«"+from+"» və «"+to+"» anlayışlarını müqayisə et.","“"+from+"” ve “"+to+"” kavramlarını karşılaştır."]
    };
    return {...e,sourceReason,reason:messages[e.type][index[language]]};
  });
  return {...graph,language,sourceTitle,title:localTitle(sourceTitle??"",language,isCourse),groups,nodes,edges,
    ...(graph.coverage?.byLecture?{coverage:{...graph.coverage,byLecture:graph.coverage.byLecture.map(group)}}:{})};
}
