import type { StoredStudy } from './studyModel'

type Exercise = {
  title: string
  parent: number | null
  explanation: string
  example: string
  task: string
  choices: string[]
  answerIndex: number
  success: string
  retry: string
  worked: string
}

const exercises: Exercise[] = [
  {
    title: 'Yüzdeyi anlamak', parent: null,
    explanation: 'Yüzde, bir bütünün yüz eşit parçasından kaçını aldığını gösterir. %25, her yüz parçanın 25’i, yani dörtte biridir.',
    example: '80 sayfalık bir kitabın %25’ini okursan 80 ÷ 4 = 20 sayfa okumuş olursun.',
    task: 'Bir salonda 60 koltuğun %25’i dolu. Kaç koltuk dolu?',
    choices: ['12', '15', '20', '25'], answerIndex: 1,
    success: '60 koltuğu dört eşit gruba böldüğünde bir grupta 15 koltuk olur.',
    retry: '%25, koltuk sayısını değil, dolu kısmın bütüne oranını verir. Dört eşit gruptan birini bul.',
    worked: '36 kalemin %25’i mavi olsun. 36 ÷ 4 = 9 mavi kalem vardır.',
  },
  {
    title: 'Kesirler', parent: 0,
    explanation: 'Kesrin paydasını 100 yapmak için payı ve paydayı aynı sayıyla çarp.',
    example: '3/4 = 75/100 olduğu için dörtte üç, %75 eder.',
    task: 'Bir kutudaki bilyelerin 2/5’i sarı. Sarı bilyelerin yüzdesi kaçtır?',
    choices: ['%20', '%25', '%35', '%40'], answerIndex: 3,
    success: '2 ve 5’i 20 ile çarpınca 40/100 elde edilir.',
    retry: 'Önce paydayı 100’e tamamlayacak çarpanı bul. Aynı çarpanı paya da uygula.',
    worked: '3/20 için çarpan 5’tir. 3 × 5 = 15, yani %15.',
  },
  {
    title: 'İndirim', parent: 0,
    explanation: 'İndirim tutarını bulup ilk fiyattan çıkar. %20 indirimde fiyatın %80’ini ödersin.',
    example: '150 TL’nin %20’si 30 TL’dir. Yeni fiyat 150 − 30 = 120 TL olur.',
    task: '400 TL’lik çantaya %15 indirim yapıldı. Kasada kaç TL ödersin?',
    choices: ['60 TL', '325 TL', '340 TL', '385 TL'], answerIndex: 2,
    success: 'İndirim 400 × 0,15 = 60 TL. Ödenecek tutar 400 − 60 = 340 TL.',
    retry: 'İndirim tutarı cebinde kalan paradır. Kasada ödeyeceğin tutarı bulmak için onu etiketten çıkar.',
    worked: '200 TL’lik üründe %10 indirim 20 TL eder. Kasada 200 − 20 = 180 TL ödersin.',
  },
  {
    title: 'Artış', parent: 0,
    explanation: 'Bir değer %10 arttığında başlangıç değerinin %110’una ulaşır.',
    example: '50 kişilik bir gruba %10 daha eklenirse toplam 55 kişi olur.',
    task: '80 TL’lik bilet %20 zamlandı. Yeni fiyat kaç TL?',
    choices: ['96 TL', '16 TL', '100 TL', '64 TL'], answerIndex: 0,
    success: '80 × 0,20 = 16 TL zam gelir. 80 + 16 = 96 TL.',
    retry: 'Önce artış miktarını hesapla. Yeni değer için bu miktarı başlangıca ekle.',
    worked: '120 TL’ye %25 zam gelirse 120 ÷ 4 = 30 TL eklenir. Sonuç 150 TL olur.',
  },
  {
    title: 'Ondalık gösterim', parent: 1,
    explanation: 'Yüzdeyi ondalık sayıya çevirmek için 100’e böl. Virgül iki basamak sola kayar.',
    example: '%45 = 45 ÷ 100 = 0,45.',
    task: '%7,5 hangi ondalık sayıya eşittir?',
    choices: ['0,75', '0,0075', '0,075', '7,5'], answerIndex: 2,
    success: '7,5 ÷ 100 = 0,075.',
    retry: 'Virgülü iki basamak sola kaydır. Gerektiğinde başa sıfır ekle.',
    worked: '%3,2 için 3,2 ÷ 10 = 0,32 ve bir kez daha 10’a bölünce 0,032 bulunur.',
  },
  {
    title: 'Parçadan bütüne', parent: 1,
    explanation: 'Bir parça ve onun yüzdesi biliniyorsa parçayı oranın ondalık değerine böl.',
    example: 'Sınıfın %50’si 12 kişiyse sınıfta 12 ÷ 0,5 = 24 kişi vardır.',
    task: 'Bir kitabın %30’u 45 sayfa. Kitap toplam kaç sayfa?',
    choices: ['75', '150', '135', '180'], answerIndex: 1,
    success: '45 ÷ 0,30 = 150 sayfa. Kontrol için 150 × 0,30 = 45.',
    retry: 'Bilinen parça üzerinden önce %10’u, sonra %100’ü bulabilirsin.',
    worked: '%40’ı 32 olan sayının %10’u 32 ÷ 4 = 8’dir. Tamamı 8 × 10 = 80 eder.',
  },
  {
    title: 'Etiket fiyatı', parent: 2,
    explanation: 'İndirimli fiyatı, geriye kalan orana bölerek ilk fiyatı bulursun.',
    example: '%20 indirimden sonra 160 TL ödenmişse ilk fiyat 160 ÷ 0,80 = 200 TL’dir.',
    task: '%25 indirimden sonra 180 TL ödedin. İlk fiyat kaç TL idi?',
    choices: ['225 TL', '135 TL', '205 TL', '240 TL'], answerIndex: 3,
    success: '180 TL, ilk fiyatın %75’idir. 180 ÷ 0,75 = 240 TL.',
    retry: 'İndirim ilk fiyat üzerinden hesaplanır. Ödediğin tutarın ilk fiyatın yüzde kaçı olduğunu bul.',
    worked: '%10 indirimle 90 TL ödediysen 90 TL, etiketin %90’ıdır. 90 ÷ 0,90 = 100 TL.',
  },
  {
    title: 'Ardışık indirim', parent: 2,
    explanation: 'Her yeni indirim, bir önceki indirimden kalan fiyata uygulanır.',
    example: '100 TL’ye iki kez %10 indirim gelirse fiyat önce 90 TL, sonra 81 TL olur.',
    task: '200 TL’ye önce %20, sonra %25 indirim uygulanıyor. Son fiyat kaç TL?',
    choices: ['120 TL', '110 TL', '130 TL', '150 TL'], answerIndex: 0,
    success: '200 × 0,80 = 160 TL. Ardından 160 × 0,75 = 120 TL.',
    retry: 'İlk işlemden sonra ikinci indirimin hesaplanacağı tutar değişir. Her adımı ayrı hesapla.',
    worked: '80 TL’ye önce %25 indirim gelirse 60 TL kalır. Sonra %10 indirimle 54 TL ödenir.',
  },
  {
    title: 'Değişim oranı', parent: 3,
    explanation: 'Değişim miktarını başlangıç değerine bölüp 100 ile çarp.',
    example: '40’tan 50’ye artış 10’dur. 10 ÷ 40 × 100 = %25.',
    task: 'Bir kulübün üye sayısı 50’den 65’e çıktı. Artış yüzde kaç?',
    choices: ['%15', '%23', '%30', '%65'], answerIndex: 2,
    success: '15 yeni üyenin ilk 50 üyeye oranı 15 ÷ 50 = 0,30.',
    retry: 'Önce iki sayı arasındaki farkı al. Paydada başlangıçtaki üye sayısını kullan.',
    worked: '20’den 24’e geçerken fark 4’tür. 4 ÷ 20 × 100 = %20.',
  },
  {
    title: 'Yüzde puan', parent: 3,
    explanation: 'İki yüzde arasındaki doğrudan fark yüzde puanla ifade edilir.',
    example: 'Katılım %50’den %60’a çıkarsa 10 yüzde puan artar.',
    task: 'Başarı oranı %60’tan %75’e çıktı. Artış kaç yüzde puan?',
    choices: ['25', '15', '20', '12'], answerIndex: 1,
    success: '75 − 60 = 15 yüzde puan.',
    retry: 'Yüzde puan sorusunda iki oranın sayı değerlerini doğrudan çıkar.',
    worked: 'Bir oran %32’den %40’a çıktığında fark 40 − 32 = 8 yüzde puandır.',
  },
]

export function starterStudy(): StoredStudy {
  return {
    id: 'starter', version: 1, current: 0, source: 'starter', goal: 'Günlük hayatta yüzdeler',
    topics: exercises.map(({ title, parent, explanation, example, task, choices, answerIndex, success, retry, worked }) => ({
      title, parent, turns: [],
      lesson: {
        source: 'starter', explanation, example, task, choices,
        grading: { answerIndex, success, explanation: retry, example: worked },
      },
    })),
  }
}
