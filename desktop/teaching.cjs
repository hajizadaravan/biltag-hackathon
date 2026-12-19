"use strict";
// EN, AZ, TR. Each authored prompt has one identity across translations.
const rows=[
  ["First position", "İlk mövqe", "İlk konum"],
  ["The first item in a Python list has index 0. Each subsequent index increases by one.", "Python siyahısında ilk elementin indeksi 0-dır. Hər növbəti elementin indeksi bir vahid artır.", "Python listelerinde ilk öğenin indeksi 0’dır. Sonraki her öğede indeks bir artar."],
  ["The number in square brackets tells you how many places to move from the start.", "Kvadrat mötərizədəki ədəd başlanğıcdan neçə addım irəliləməli olduğunu göstərir.", "Köşeli parantezdeki sayı, baştan kaç adım ilerleyeceğini söyler."],
  ["[7, 4][0] → 7. Moving zero places gives you the first item.", "[7, 4][0] → 7. Heç bir addım atmadan ilk elementi alırsan.", "[7, 4][0] → 7. Hiç adım atmadan ilk öğeyi alırsın."],
  ["What is the index of the first item?", "Siyahıda ilk elementin indeksi neçədir?", "İlk öğenin indeksi kaçtır?"],
  ["Which way do you move when the index increases by one?", "İndeks bir vahid artanda hansı istiqamətdə gedirsən?", "İndeks bir artınca hangi yöne gidersin?"],
  ["What number does [8, 3, 5][0] return?", "[8, 3, 5][0] hansı ədədi qaytarır?", "[8, 3, 5][0] hangi sayıyı verir?"],
  ["Which index selects 31 from [31, 18, 12]?", "[31, 18, 12] siyahısından 31-i seçmək üçün hansı indeksi yazmalısan?", "[31, 18, 12] içinden 31’i almak için hangi indeksi yazarsın?"],
  ["What value does [64, 22, 17][0] return?", "[64, 22, 17][0] hansı qiyməti qaytarır?", "[64, 22, 17][0] hangi değeri verir?"],
  ["Daily readings are [19, 12, 8]. What is ölçümler[0]?", "Gündəlik ölçmələr [19, 12, 8] şəklindədir. ölçümler[0] neçədir?", "Günlük ölçümler [19, 12, 8]. ölçümler[0] kaçtır?"],
  ["How many places have you moved at the starting point?", "Başlanğıcda neçə addım atmısan?", "Başlangıç noktasında kaç adım attın?"],
  ["Finding a value", "Qiymətin tapılması", "Değeri bulma"],
  ["liste[i] returns the item at index i. For example, [6, 9, 2][1] returns 9.", "liste[i] ifadəsi i indeksindəki elementi qaytarır. Məsələn, [6, 9, 2][1] ifadəsinin nəticəsi 9-dur.", "liste[i] ifadesi i indeksindeki öğeyi verir. Örneğin [6, 9, 2][1] sonucu 9’dur."],
  ["The first index is 0, the second is 1 and the third is 2. Find the position, then read the value there.", "İlk indeks 0, ikinci indeks 1, üçüncü indeks 2-dir. Əvvəl mövqeyi tap, sonra həmin mövqedəki qiyməti oxu.", "İlk konum 0. İkinci konum 1, üçüncü konum 2. Önce konumu bul, sonra oradaki değeri oku."],
  ["[10, 20, 30][2] → 30 because we start at 0 and move two places.", "[10, 20, 30][2] → 30, çünki 0-dan başlayıb iki addım irəlilədik.", "[10, 20, 30][2] → 30 çünkü 0’dan başlayıp iki adım ilerledik."],
  ["What does [4, 7, 2][1] return?", "[4, 7, 2][1] ifadəsinin nəticəsi neçədir?", "[4, 7, 2][1] sonucu nedir?"],
  ["Does [15, 30, 45][2] select the first or last item?", "[15, 30, 45][2] ilk elementi seçir, yoxsa sonuncunu?", "[15, 30, 45][2] ilk mi, son mu?"],
  ["What number does [12, 24, 36, 48][2] return?", "[12, 24, 36, 48][2] hansı ədədi qaytarır?", "[12, 24, 36, 48][2] hangi sayıyı verir?"],
  ["Daily sales are [23, 40, 11, 32]. What is satışlar[3]?", "Gündəlik satışlar [23, 40, 11, 32] şəklindədir. satışlar[3] neçədir?", "Günlük satışlar [23, 40, 11, 32]. satışlar[3] kaçtır?"],
  ["Temperatures are [7, 11, 16, 9]. What is sıcaklıklar[2]?", "Temperatur göstəriciləri [7, 11, 16, 9] şəklindədir. sıcaklıklar[2] neçədir?", "Sıcaklıklar [7, 11, 16, 9]. sıcaklıklar[2] kaçtır?"],
  ["Which index selects 43 from [21, 43, 65]?", "[21, 43, 65] siyahısından 43-ü seçmək üçün hansı indeksi yazmalısan?", "[21, 43, 65] içinden 43’ü almak için hangi indeksi yazarsın?"],
  ["Write the index below each number, starting at zero.", "Sıfırdan başlayaraq hər ədədin altında onun indeksini yaz.", "Her sayının altına sıfırdan başlayarak konumunu yaz."],
  ["Use each day’s position to read its sales. The first day has index 0 and the second has index 1.", "Hər günün satış sayını siyahıdakı mövqeyinə görə tap. İlk günün indeksi 0, ikinci günün indeksi 1-dir.", "Her günün satışını listedeki konumundan okuyabilirsin. İlk gün 0, ikinci gün 1 indeksindedir."],
  ["[35, 20, 44][1] → 20. This is the second day’s sales figure.", "[35, 20, 44][1] → 20. İkinci günün satış sayını tapdıq.", "[35, 20, 44][1] → 20. İkinci günün satışını okuduk."],
  ["What is [35, 20, 44][1]?", "[35, 20, 44][1] neçədir?", "[35, 20, 44][1] kaçtır?"],
  ["Which index represents the first day in [41, 26, 53]?", "[41, 26, 53] siyahısında ilk günün indeksi neçədir?", "[41, 26, 53] listesindeki ilk gün hangi indekstedir?"],
  ["What is [41, 26, 53][0]?", "[41, 26, 53][0] neçədir?", "[41, 26, 53][0] kaçtır?"],
  ["Daily sales are [18, 47, 33]. How many sales were made on day three?", "Gündəlik satışlar [18, 47, 33] şəklindədir. Üçüncü gün neçə satış olub?", "Günlük satışlar [18, 47, 33]. Üçüncü gün kaç satış yapılmış?"],
  ["Sales are [90, 72, 61]. How many sales were made on day two?", "Satışlar [90, 72, 61] şəklindədir. İkinci gün neçə satış olub?", "Satışlar [90, 72, 61]. İkinci gün kaç satış yapıldı?"],
  ["Sales are [14, 25, 37]. What is satışlar[2]?", "Satışlar [14, 25, 37] şəklindədir. satışlar[2] neçədir?", "Satışlar [14, 25, 37]. satışlar[2] kaçtır?"],
  ["Find the index for day three and read the value at that position.", "Üçüncü günün indeksini tap və həmin mövqedəki ədədi oxu.", "Üçüncü günün indeksini bulup listedeki sayıyı oku."],
  ["Comparing sales", "Satış fərqinin tapılması", "Satış farkını bulma"],
  ["To find the difference in sales between two days, subtract the lower figure from the higher one.", "İki günün satışları arasındakı fərqi tapmaq üçün böyük satış sayından kiçiyini çıx.", "İki gün arasındaki satış farkı, yüksek satıştan düşük satış çıkarılarak bulunur."],
  ["Read both sales figures. Subtract the smaller number from the larger one to find the difference.", "Əvvəlcə hər iki günün satış sayını oxu. Böyük ədəddən kiçik ədədi çıxaraq fərqi tap.", "Önce iki günün satış sayılarını oku. Sonra küçük olanı büyük olandan çıkar; sonuç aradaki farktır."],
  ["Monday had 62 sales and Tuesday had 38. The difference is 62 − 38 = 24.", "Bazar ertəsi 62, çərşənbə axşamı 38 satış olub. Fərq 62 − 38 = 24-dür.", "Pazartesi 62, salı 38 satış: 62 − 38 = 24 satış farkı."],
  ["What is the difference between 62 and 38 sales?", "Satış sayı 62 və 38 olarsa, fərq neçədir?", "Satışlar 62 ve 38 ise fark kaçtır?"],
  ["Daily sales are [57, 29]. Which number do you subtract from?", "Gündəlik satışlar [57, 29] şəklindədir. Fərqi tapmaq üçün hansı ədəddən çıxmalısan?", "Günlük satışlar [57, 29]. Farkı bulurken hangi sayıdan çıkarma yaparsın?"],
  ["One day had 57 sales and the next had 29. What is the difference?", "Bir gün 57, o biri gün 29 satış olub. Fərq neçədir?", "Bir gün 57, diğer gün 29 satış yaptı. Aradaki fark kaçtır?"],
  ["Friday had 92 sales and Saturday had 54. What is the difference?", "Cümə günü 92, şənbə günü 54 satış olub. Fərq neçədir?", "Cuma 92, cumartesi 54 satış yapıldı. Satış farkı kaçtır?"],
  ["Tuesday had 27 sales and Wednesday had 58. What is the difference?", "Çərşənbə axşamı 27, çərşənbə günü 58 satış olub. Fərq neçədir?", "Salı 27, çarşamba 58 satış yapıldı. Aradaki fark kaçtır?"],
  ["Sales for two days were 85 and 43. What is the difference?", "İki gündə müvafiq olaraq 85 və 43 satış olub. Fərq neçədir?", "İki günde sırasıyla 85 ve 43 satış yapıldı. Fark kaçtır?"],
  ["Subtract the lower sales figure from the higher one.", "Böyük satış sayından kiçiyini çıx.", "Büyük satış sayısından küçük satış sayısını çıkar."],
  ["Reading Python lists · Adaptive", "Python siyahılarının oxunması · Adaptiv", "Python listelerini okumak · Uyarlanabilir"],
  ["Reading sales data", "Satış məlumatlarının oxunması", "Satış verilerini okumak"],
  ["Reading Python lists", "Python siyahılarının oxunması", "Python listelerini okumak"],
  ["Calculate profit from sales", "Satışdan mənfəətin hesablanması", "Satıştan kâr hesaplamak"],
  ["You solved this with help. Try a new question on your own.", "Köməklə həll etdin. Yeni sualı özün həll etməyə çalış.", "Yardımla çözüldü. Yeni bir soruda yardımsız kontrol edelim."],
  ["Correct. You completed this step.", "Düzdür. Bu addımı tamamladın.", "Yanıt doğru. Bu adımı tamamladın."],
  ["Let’s check the same skill with a different example.", "Eyni bacarığı başqa nümunə ilə yoxlayaq.", "Aynı beceriyi farklı bir örnekte doğrulayalım."],
  ["Let’s explore the starting index with an example.", "İlk indeksi nümunə ilə araşdıraq.", "Başlangıç indeksini örnek üzerinde inceleyelim."],
  ["Read the value at the given index again.", "Göstərilən indeksdəki qiyməti yenidən oxu.", "İndeksin gösterdiği yerdeki değeri yeniden oku."],
  ["We checked the starting position. Let’s return to the previous question.", "Başlanğıc mövqeyi yoxladıq. Əvvəlki suala qayıdaq.", "Başlangıç konumunu kontrol ettik. Önceki soruya dönelim."],
  ["Let’s review where the list starts before trying again.", "Əvvəlcə siyahının hansı indeksdən başladığına baxaq.", "İlk indeks karıştı. Önce başlangıç konumunu çalışalım."],
  ["Correct. A fresh check is needed to confirm independent work.", "Düzdür. Müstəqil həlli təsdiqləmək üçün yeni sual lazımdır.", "Yanıt doğru. Bağımsız çözüm için yeni bir kontrol gerekiyor."],
  ["Let’s check the first item’s index with a separate question.", "İlk elementin indeksini ayrıca sualla yoxlayaq.", "İlk öğenin indeksini ayrı bir soruyla kontrol edelim."],
  ["Let’s separate the position from the value stored there.", "Sıra nömrəsi ilə həmin mövqedəki qiyməti fərqləndirək.", "Sıra numarasıyla listedeki değeri ayıralım."],
  ["Your answer matches the expected value.", "Cavabın gözlənilən qiymətə uyğundur.", "Yanıt beklenen değerle eşleşiyor."],
  ["Your answer differs from the expected value.", "Cavabın gözlənilən qiymətə uyğun deyil.", "Yanıt beklenen değerle eşleşmiyor."],
  ["Let’s practise the first position with an example.", "İlk mövqeyi nümunə ilə məşq edək.", "İlk konumu bir örnekte çalışalım."],
  ["You’re back at the original question after practising the first position.", "İlk mövqe üzrə məşqdən sonra əvvəlki suala qayıtdın.", "İlk konum çalışmasından asıl soruya döndün."],
  ["The third item has index 2 and value 36.", "Üçüncü elementin indeksi 2, qiyməti 36-dır.", "Sıra 3, indeks 2, o konumdaki değer 36."],
  ["What is the value of the third item in [12, 24, 36, 48]?", "[12, 24, 36, 48] siyahısında üçüncü elementin qiyməti neçədir?", "[12, 24, 36, 48] listesindeki üçüncü öğenin değeri nedir?"],
  ["What is the index of the first item in [17, 25, 41]?", "[17, 25, 41] siyahısında ilk elementin indeksi neçədir?", "[17, 25, 41] listesinde ilk öğenin indeksi kaçtır?"],
];
const index=new Map(rows.flatMap(row=>row.map(value=>[value,row])));
const has=value=>index.has(value);
function text(value,lang){
  if(typeof value!=="string")return value;
  const row=index.get(value);
  if(row)return row[{en:0,az:1,tr:2}[lang]??2];
  const dynamic=value.match(/^(?:Okumalar|Ölçmələr|Readings) (\[[\d, ]+\])\. (?:okumalar|ölçmələr|readings)(\[\d+\])/u);
  if(!dynamic)return value;
  const [,items,i]=dynamic;
  return lang==="en"?"Readings "+items+". readings"+i+" = ?":lang==="az"?"Ölçmələr "+items+". ölçmələr"+i+" neçədir?":"Okumalar "+items+". okumalar"+i+" kaçtır?";
}
function topics(nodes,lang,material=false) {
  return nodes.map(n=>{
    const node={...n,builtin:true,sourceTitle:text(n.title,"tr")};
    for(const field of ["title","explanation","example","practice","predict","question","measure","hint"])
      node[field]=text(n[field],lang);
    if(material)node.quote=text(n.quote,lang);
    node.alternatives=n.alternatives.map(a=>({...a,text:text(a.text,lang)}));
    return node;
  });
}
function switchBuiltin(session,lang) {
  const next={...session,attempts:snapshots(session),sessionLearningLanguage:lang,nodes:topics(session.nodes,lang)};
  if(session.adaptive) {
    // Keep the exact active question, even if a decision is still pending.
    next.adaptive={...session.adaptive,message:text(session.adaptive.message,lang)};
  }
  return next;
}
const authored=n=>n.builtin || (["py.index","py.lookup","sales.difference"].includes(n.id)&&has(n.quote)&&has(n.title));
function containsQuotation(source,node){
 if(!node?.quote)return false;
 const quotes=authored(node)?index.get(node.quote):null;
 return (quotes??[node.quote]).some(q=>source.includes(q));
}
function conceptKey(n){
 if(authored(n))return JSON.stringify(["builtin",n.id,text(n.title,"tr"),text(n.quote,"tr"),!!n.recall]);
 if(n.grounded || /^concept-\d+-/.test(n.id) || n.sourceTitle && !n.originalTitle)return JSON.stringify(["source",n.id,n.quote,!!n.recall]);
 return JSON.stringify([n.originalTitle??n.title,n.quote,!!n.recall]);
}
function withLanguages(session){
 if(!session || session.sessionLearningLanguage)return session;
 const detected=require("./language.cjs").detectLanguage(session.source).language;
 // Original document activities were in Azerbaijani and the classic lessons in Turkish.
 return {...session,sessionLearningLanguage:session.document?.graph?.language??(session.document?"az":"tr"),
  detectedSourceLanguage:detected,
  builtin:!session.document && session.nodes.every(authored),
  generationModel:session.generationModel??session.model};
}
function snapshots(session){
 const fields={measure:"measure",teach:"question",practice:"practice",predict:"predict",review:"question"};
 return session.attempts.map(a=>{
  if(a.prompt!=null)return a;
  const node=session.nodes.find(n=>n.id===a.id);
  const prompt=node?.[fields[a.phase]];
  return prompt?{...a,prompt}:a;
 });
}
function switchGenerated(session,lang,translated){
 if(translated.length!==session.nodes.length)throw Error("Model response language mismatch");
 const nodes=session.nodes.map((old,i)=>{
   const next=translated[i];
   if(old.quote!==next.quote || old.id!==next.id)throw Error("Model response language mismatch");
   const aliases=new Map(old.promptAliases??[]);
   const alias=(a,b)=>{if(a&&b&&a!==b)aliases.set(b,aliases.get(a)??a)};
   for(const key of ["measure","predict","question","practice"])alias(old[key],next[key]);
   old.alternatives?.forEach((a,j)=>alias(a.text,next.alternatives?.[j]?.text));
   return {...next,originalTitle:old.originalTitle??old.title,promptAliases:[...aliases]};
 });
 return {...session,nodes,attempts:snapshots(session),sessionLearningLanguage:lang};
}
module.exports={conceptKey,switchBuiltin,switchGenerated,withLanguages,containsQuotation,text,rows,topics,has,authored};
