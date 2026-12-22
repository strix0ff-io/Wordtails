// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Common words that stand in as wrong options while a course is still small.
// Every row lists the same concepts in the same order, so a concept that means
// the same as the tested word can be left out reliably.

import type { Teaching } from './i18n/types.ts'
import { isLanguage } from './languages.ts'

export type Pos = 'n' | 'a' | 'v'
export const CONCEPT_POS: Pos[] = [
  'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n', 'n',
  'a', 'a', 'a', 'v', 'v', 'v',
]
// water house book sun bread friend city night hand window road tree milk table door fish school winter | big small new | eat read sleep
const T: Record<string, string> = {
  en: 'water|house|book|sun|bread|friend|city|night|hand|window|road|tree|milk|table|door|fish|school|winter|big|small|new|to eat|to read|to sleep',
  ru: 'вода|дом|книга|солнце|хлеб|друг|город|ночь|рука|окно|дорога|дерево|молоко|стол|дверь|рыба|школа|зима|большой|маленький|новый|есть|читать|спать',
  es: 'agua|casa|libro|sol|pan|amigo|ciudad|noche|mano|ventana|camino|árbol|leche|mesa|puerta|pez|escuela|invierno|grande|pequeño|nuevo|comer|leer|dormir',
  de: 'Wasser|Haus|Buch|Sonne|Brot|Freund|Stadt|Nacht|Hand|Fenster|Straße|Baum|Milch|Tisch|Tür|Fisch|Schule|Winter|groß|klein|neu|essen|lesen|schlafen',
  fr: 'eau|maison|livre|soleil|pain|ami|ville|nuit|main|fenêtre|route|arbre|lait|table|porte|poisson|école|hiver|grand|petit|nouveau|manger|lire|dormir',
  it: 'acqua|casa|libro|sole|pane|amico|città|notte|mano|finestra|strada|albero|latte|tavolo|porta|pesce|scuola|inverno|grande|piccolo|nuovo|mangiare|leggere|dormire',
  pt: 'água|casa|livro|sol|pão|amigo|cidade|noite|mão|janela|estrada|árvore|leite|mesa|porta|peixe|escola|inverno|grande|pequeno|novo|comer|ler|dormir',
  ja: '水|家|本|太陽|パン|友達|町|夜|手|窓|道|木|牛乳|机|ドア|魚|学校|冬|大きい|小さい|新しい|食べる|読む|寝る',
  ko: '물|집|책|태양|빵|친구|도시|밤|손|창문|길|나무|우유|책상|문|물고기|학교|겨울|크다|작다|새롭다|먹다|읽다|자다',
  zh: '水|房子|书|太阳|面包|朋友|城市|夜晚|手|窗户|路|树|牛奶|桌子|门|鱼|学校|冬天|大|小|新|吃|读|睡觉',
  tr: 'su|ev|kitap|güneş|ekmek|arkadaş|şehir|gece|el|pencere|yol|ağaç|süt|masa|kapı|balık|okul|kış|büyük|küçük|yeni|yemek|okumak|uyumak',
  pl: 'woda|dom|książka|słońce|chleb|przyjaciel|miasto|noc|ręka|okno|droga|drzewo|mleko|stół|drzwi|ryba|szkoła|zima|duży|mały|nowy|jeść|czytać|spać',
  ar: 'ماء|بيت|كتاب|شمس|خبز|صديق|مدينة|ليل|يد|نافذة|طريق|شجرة|حليب|طاولة|باب|سمكة|مدرسة|شتاء|كبير|صغير|جديد|يأكل|يقرأ|ينام',
  he: 'מים|בית|ספר|שמש|לחם|חבר|עיר|לילה|יד|חלון|דרך|עץ|חלב|שולחן|דלת|דג|בית ספר|חורף|גדול|קטן|חדש|לאכול|לקרוא|לישון',
  uk: 'вода|будинок|книга|сонце|хліб|друг|місто|ніч|рука|вікно|дорога|дерево|молоко|стіл|двері|риба|школа|зима|великий|маленький|новий|їсти|читати|спати',
  ka: 'წყალი|სახლი|წიგნი|მზე|პური|მეგობარი|ქალაქი|ღამე|ხელი|ფანჯარა|გზა|ხე|რძე|მაგიდა|კარი|თევზი|სკოლა|ზამთარი|დიდი|პატარა|ახალი|ჭამა|კითხვა|ძილი',
  hy: 'ջուր|տուն|գիրք|արև|հաց|ընկեր|քաղաք|գիշեր|ձեռք|պատուհան|ճանապարհ|ծառ|կաթ|սեղան|դուռ|ձուկ|դպրոց|ձմեռ|մեծ|փոքր|նոր|ուտել|կարդալ|քնել',
  kk: 'су|үй|кітап|күн|нан|дос|қала|түн|қол|терезе|жол|ағаш|сүт|үстел|есік|балық|мектеп|қыс|үлкен|кішкентай|жаңа|жеу|оқу|ұйықтау',
  sr: 'вода|кућа|књига|сунце|хлеб|пријатељ|град|ноћ|рука|прозор|пут|дрво|млеко|сто|врата|риба|школа|зима|велик|мали|нов|јести|читати|спавати',
  nl: 'water|huis|boek|zon|brood|vriend|stad|nacht|hand|raam|weg|boom|melk|tafel|deur|vis|school|winter|groot|klein|nieuw|eten|lezen|slapen',
  sv: 'vatten|hus|bok|sol|bröd|vän|stad|natt|hand|fönster|väg|träd|mjölk|bord|dörr|fisk|skola|vinter|stor|liten|ny|äta|läsa|sova',
  no: 'vann|hus|bok|sol|brød|venn|by|natt|hånd|vindu|vei|tre|melk|bord|dør|fisk|skole|vinter|stor|liten|ny|spise|lese|sove',
  da: 'vand|hus|bog|sol|brød|ven|by|nat|hånd|vindue|vej|træ|mælk|bord|dør|fisk|skole|vinter|stor|lille|ny|spise|læse|sove',
  fi: 'vesi|talo|kirja|aurinko|leipä|ystävä|kaupunki|yö|käsi|ikkuna|tie|puu|maito|pöytä|ovi|kala|koulu|talvi|iso|pieni|uusi|syödä|lukea|nukkua',
  is: 'vatn|hús|bók|sól|brauð|vinur|borg|nótt|hönd|gluggi|vegur|tré|mjólk|borð|hurð|fiskur|skóli|vetur|stór|lítill|nýr|borða|lesa|sofa',
  cs: 'voda|dům|kniha|slunce|chléb|přítel|město|noc|ruka|okno|cesta|strom|mléko|stůl|dveře|ryba|škola|zima|velký|malý|nový|jíst|číst|spát',
  sk: 'voda|dom|kniha|slnko|chlieb|priateľ|mesto|noc|ruka|okno|cesta|strom|mlieko|stôl|dvere|ryba|škola|zima|veľký|malý|nový|jesť|čítať|spať',
  bg: 'вода|къща|книга|слънце|хляб|приятел|град|нощ|ръка|прозорец|път|дърво|мляко|маса|врата|риба|училище|зима|голям|малък|нов|ям|чета|спя',
  hr: 'voda|kuća|knjiga|sunce|kruh|prijatelj|grad|noć|ruka|prozor|put|drvo|mlijeko|stol|vrata|riba|škola|zima|velik|malen|nov|jesti|čitati|spavati',
  sl: 'voda|hiša|knjiga|sonce|kruh|prijatelj|mesto|noč|roka|okno|cesta|drevo|mleko|miza|vrata|riba|šola|zima|velik|majhen|nov|jesti|brati|spati',
  mk: 'вода|куќа|книга|сонце|леб|пријател|град|ноќ|рака|прозорец|пат|дрво|млеко|маса|врата|риба|училиште|зима|голем|мал|нов|јаде|чита|спие',
  be: 'вада|дом|кніга|сонца|хлеб|сябар|горад|ноч|рука|акно|дарога|дрэва|малако|стол|дзверы|рыба|школа|зіма|вялікі|маленькі|новы|есці|чытаць|спаць',
  ro: 'apă|casă|carte|soare|pâine|prieten|oraș|noapte|mână|fereastră|drum|copac|lapte|masă|ușă|pește|școală|iarnă|mare|mic|nou|a mânca|a citi|a dormi',
  hu: 'víz|ház|könyv|nap|kenyér|barát|város|éjszaka|kéz|ablak|út|fa|tej|asztal|ajtó|hal|iskola|tél|nagy|kicsi|új|enni|olvasni|aludni',
  el: 'νερό|σπίτι|βιβλίο|ήλιος|ψωμί|φίλος|πόλη|νύχτα|χέρι|παράθυρο|δρόμος|δέντρο|γάλα|τραπέζι|πόρτα|ψάρι|σχολείο|χειμώνας|μεγάλος|μικρός|νέος|τρώω|διαβάζω|κοιμάμαι',
  lt: 'vanduo|namas|knyga|saulė|duona|draugas|miestas|naktis|ranka|langas|kelias|medis|pienas|stalas|durys|žuvis|mokykla|žiema|didelis|mažas|naujas|valgyti|skaityti|miegoti',
  lv: 'ūdens|māja|grāmata|saule|maize|draugs|pilsēta|nakts|roka|logs|ceļš|koks|piens|galds|durvis|zivs|skola|ziema|liels|mazs|jauns|ēst|lasīt|gulēt',
  et: 'vesi|maja|raamat|päike|leib|sõber|linn|öö|käsi|aken|tee|puu|piim|laud|uks|kala|kool|talv|suur|väike|uus|sööma|lugema|magama',
  az: 'su|ev|kitab|günəş|çörək|dost|şəhər|gecə|əl|pəncərə|yol|ağac|süd|masa|qapı|balıq|məktəb|qış|böyük|kiçik|yeni|yemək|oxumaq|yatmaq',
  uz: 'suv|uy|kitob|quyosh|non|doʻst|shahar|tun|qoʻl|deraza|yoʻl|daraxt|sut|stol|eshik|baliq|maktab|qish|katta|kichik|yangi|yemoq|oʻqimoq|uxlamoq',
  mn: 'ус|гэр|ном|нар|талх|найз|хот|шөнө|гар|цонх|зам|мод|сүү|ширээ|хаалга|загас|сургууль|өвөл|том|жижиг|шинэ|идэх|унших|унтах',
  fa: 'آب|خانه|کتاب|خورشید|نان|دوست|شهر|شب|دست|پنجره|جاده|درخت|شیر|میز|در|ماهی|مدرسه|زمستان|بزرگ|کوچک|جدید|خوردن|خواندن|خوابیدن',
  ur: 'پانی|گھر|کتاب|سورج|روٹی|دوست|شہر|رات|ہاتھ|کھڑکی|سڑک|درخت|دودھ|میز|دروازہ|مچھلی|اسکول|سردی|بڑا|چھوٹا|نیا|کھانا|پڑھنا|سونا',
  hi: 'पानी|घर|किताब|सूरज|रोटी|दोस्त|शहर|रात|हाथ|खिड़की|सड़क|पेड़|दूध|मेज़|दरवाज़ा|मछली|स्कूल|सर्दी|बड़ा|छोटा|नया|खाना|पढ़ना|सोना',
  bn: 'জল|বাড়ি|বই|সূর্য|রুটি|বন্ধু|শহর|রাত|হাত|জানালা|রাস্তা|গাছ|দুধ|টেবিল|দরজা|মাছ|স্কুল|শীত|বড়|ছোট|নতুন|খাওয়া|পড়া|ঘুমানো',
  ta: 'தண்ணீர்|வீடு|புத்தகம்|சூரியன்|ரொட்டி|நண்பன்|நகரம்|இரவு|கை|ஜன்னல்|சாலை|மரம்|பால்|மேசை|கதவு|மீன்|பள்ளி|குளிர்காலம்|பெரிய|சிறிய|புதிய|சாப்பிடு|படி|தூங்கு',
  th: 'น้ำ|บ้าน|หนังสือ|ดวงอาทิตย์|ขนมปัง|เพื่อน|เมือง|กลางคืน|มือ|หน้าต่าง|ถนน|ต้นไม้|นม|โต๊ะ|ประตู|ปลา|โรงเรียน|ฤดูหนาว|ใหญ่|เล็ก|ใหม่|กิน|อ่าน|นอน',
  vi: 'nước|nhà|sách|mặt trời|bánh mì|bạn|thành phố|đêm|tay|cửa sổ|đường|cây|sữa|bàn|cửa|cá|trường học|mùa đông|lớn|nhỏ|mới|ăn|đọc|ngủ',
  id: 'air|rumah|buku|matahari|roti|teman|kota|malam|tangan|jendela|jalan|pohon|susu|meja|pintu|ikan|sekolah|musim dingin|besar|kecil|baru|makan|membaca|tidur',
  ms: 'air|rumah|buku|matahari|roti|kawan|bandar|malam|tangan|tingkap|jalan|pokok|susu|meja|pintu|ikan|sekolah|musim sejuk|besar|kecil|baharu|makan|membaca|tidur',
  tl: 'tubig|bahay|aklat|araw|tinapay|kaibigan|lungsod|gabi|kamay|bintana|daan|puno|gatas|mesa|pinto|isda|paaralan|taglamig|malaki|maliit|bago|kumain|magbasa|matulog',
  ca: 'aigua|casa|llibre|sol|pa|amic|ciutat|nit|mà|finestra|camí|arbre|llet|taula|porta|peix|escola|hivern|gran|petit|nou|menjar|llegir|dormir',
  gl: 'auga|casa|libro|sol|pan|amigo|cidade|noite|man|xanela|camiño|árbore|leite|mesa|porta|peixe|escola|inverno|grande|pequeno|novo|comer|ler|durmir',
  eu: 'ura|etxea|liburua|eguzkia|ogia|laguna|hiria|gaua|eskua|leihoa|bidea|zuhaitza|esnea|mahaia|atea|arraina|eskola|negua|handia|txikia|berria|jan|irakurri|lo egin',
  ga: 'uisce|teach|leabhar|grian|arán|cara|cathair|oíche|lámh|fuinneog|bóthar|crann|bainne|bord|doras|iasc|scoil|geimhreadh|mór|beag|nua|ith|léigh|codail',
  cy: 'dŵr|tŷ|llyfr|haul|bara|ffrind|dinas|nos|llaw|ffenestr|ffordd|coeden|llaeth|bwrdd|drws|pysgodyn|ysgol|gaeaf|mawr|bach|newydd|bwyta|darllen|cysgu',
  sq: 'ujë|shtëpi|libër|diell|bukë|mik|qytet|natë|dorë|dritare|rrugë|pemë|qumësht|tavolinë|derë|peshk|shkollë|dimër|i madh|i vogël|i ri|ha|lexoj|fle',
  sw: 'maji|nyumba|kitabu|jua|mkate|rafiki|mji|usiku|mkono|dirisha|barabara|mti|maziwa|meza|mlango|samaki|shule|baridi|kubwa|dogo|mpya|kula|kusoma|kulala',
  la: 'aqua|domus|liber|sol|panis|amicus|urbs|nox|manus|fenestra|via|arbor|lac|mensa|porta|piscis|schola|hiems|magnus|parvus|novus|edere|legere|dormire',
  eo: 'akvo|domo|libro|suno|pano|amiko|urbo|nokto|mano|fenestro|vojo|arbo|lakto|tablo|pordo|fiŝo|lernejo|vintro|granda|malgranda|nova|manĝi|legi|dormi',
}

const tables = new Map<string, string[]>()
export function conceptRow(lang: string): string[] {
  let row = tables.get(lang)
  if (!row) {
    row = isLanguage(lang) ? (T[lang]?.split('|') ?? []) : []
    tables.set(lang, row)
  }
  return row
}

// A wider choice of wrong translations, and words to begin with, in the languages words are
// translated into: locales/<code>/words.ts. Lessons are built on the server, so the phone has none.
const teachings = new Map<string, Teaching>()
export const setTeaching = (lang: string, t: Teaching): void => { teachings.set(lang, t) }
export const teachingOf = (lang: string): Teaching | undefined => teachings.get(lang)

/** How verbs and adjectives look in their dictionary form, judged by the first word. `not` lists common nouns with such an ending. */
interface Looks { verb?: RegExp; notVerb?: RegExp; adjective?: RegExp; notAdjective?: RegExp }
const LOOKS: Record<string, Looks> = {
  ru: {
    verb: /(ать|ять|еть|ить|оть|уть|ыть|сть|зть|чь|ти|ться|тись|чься)$/, notVerb: /((?<!^)есть|ость|асть|исть|узть|дочь|ночь|речь|печь|мать|мышь|кисть|часть|честь|гость|кость)$/,
    adjective: /..(ый|ий|ой|ая|яя|ое|ее|ые|ие)$/, notAdjective: /(ние|тие|сие|вие|лие|рие|ция)$/,
  },
  en: { verb: /^to$/, adjective: /(ful|ous|ish|ive|less|able|ible|al|ic)$/, notAdjective: /(animal|music|meal|hospital|metal|olive|fabric|traffic|dish|fish)$/ },
  es: {
    verb: /..(ar|er|ir|ír)(se)?$/, notVerb: /^(lugar|mujer|azúcar|hogar|collar|dólar|ayer|alquiler|placer|taller|bar|mar|militar|familiar|particular|popular|similar|regular|escolar|singular|celular|amanecer|atardecer|líder|póster|cualquier)$/,
    adjective: /(os[oa]|[ai]d[oa]|able|ible|iv[oa]|ic[oa]|al|ante|iente|dor|dora|ñ[oa]|^(gran(de)?|nuev[oa]|viej[oa]|buen[oa]|mal[oa]|fácil|difícil|fuerte|débil|dulce|triste|feliz|alegre|profund[oa]|estrech[oa]|vací[oa]|rar[oa]|car[oa]|liger[oa]|fuerte|joven|libre))$/,
    notAdjective: /^(animal|hospital|cristal|final|señal|canal|metal|sal|música|médico|público|helado|estado|lado|mercado|pescado|soldado|abogado|cuidado|entrada|llegada|espada|mirada|comida|vida|salida|bebida|medida|partido|sonido|marido|vestido|apellido|ruido|oso|beso|peso|paso|vaso|caso|cosa|mesa|rosa|casa|fábrica|gigante|restaurante|estudiante|instante|paciente|cliente|diente|ambiente|niñ[oa]|año|baño|sueño|español|montaña|mañana|compañ[ií]a|ordenador|jugador|color|olor|dolor|calor|valor|amor|motor|computadora)$/,
  },
  // Nouns have a capital in German, so whatever is written small is something else.
  de: { verb: /^\p{Ll}.*(en|ern|eln|^tun|^sein)$/u, notVerb: /^(offen|eigen|trocken|golden|seiden|betrunken|verschieden|selten|zufrieden|bescheiden|erwachsen|gegen|neben|zwischen|morgen|draußen|oben|unten|hinten|sieben|modern|gestern)$/, adjective: /^\p{Ll}/u },
  fr: {
    verb: /..(er|ir|oir|ndre|ttre|uire|ître|vre|^(être|faire|dire|lire|rire|boire|croire|plaire|taire|écrire|conduire))$/,
    notVerb: /^(mer|hiver|papier|métier|fer|cher|dernier|premier|panier|quartier|escalier|courrier|policier|cahier|danger|boulanger|étranger|léger|entier|régulier|plaisir|soir|noir|espoir|miroir|couloir|mouchoir|trottoir|avenir|souvenir|désir|cuir|hier|février|janvier|fier|collier|clavier|oreiller|chandelier|oeuvre|œuvre|livre|lèvre|chèvre|fièvre|cadre|cendre|pauvre|cuivre|poivre|maître|bannir)$/,
    adjective: /(eux|euse|if|ive|able|ible|ique|el|elle|al|ale|ant|ante|ent|ente|^(grand|petit|nouveau|vieux|bon|mauvais|beau|joli|long|court|chaud|froid|fort|faible|doux|triste|calme|vide|étroit|profond|étrange|rapide|tranquille|sucré|cher|léger|joyeux|pointu|jeune|libre|noir|blanc|rouge|vert|bleu))e?$/,
    notAdjective: /(ment|^(animal|hôpital|journal|cheval|canal|musique|boutique|politique|fabrique|table|sable|câble|hôtel|tunnel|ciel|sel|miel|enfant|restaurant|éléphant|instant|accident|argent|vent|dent|client|président|talent|parent|chapelle|échelle|poubelle|rive|olive|lessive|adjectif))$/,
  },
  it: {
    verb: /..(are|ere|ire|arsi|ersi|irsi|rre)$/, notVerb: /^(mare|altare|affare|militare|familiare|popolare|particolare|cellulare|regolare|similare|singolare|bicchiere|carabiniere|mestiere|quartiere|cameriere|infermiere|corriere|cantiere|sentiere|pensiere|genere|cenere|polvere|povere|torre|cattedrale)$/,
    adjective: /(os[oa]|iv[oa]|ic[oa]|ale|ile|abile|ibile|ante|ente|[aiu]t[oa]|^(grande|piccol[oa]|nuov[oa]|vecchi[oa]|buon[oa]?|cattiv[oa]|bell[oa]|brutt[oa]|lung[oa]|cort[oa]|cald[oa]|fredd[oa]|forte|debole|dolce|triste|felice|strett[oa]|vuot[oa]|profond[oa]|stran[oa]|veloce|tranquill[oa]|car[oa]|legger[oa]|allegr[oa]|affilat[oa]|rapid[oa]|giovane|liber[oa]))$/,
    notAdjective: /^(animale|ospedale|giornale|canale|segnale|finale|sale|locale|musica|fabbrica|amic[oa]|medico|pubblico|traffico|portico|fienile|aprile|stile|fucile|gente|ponte|fronte|fonte|dente|cliente|presidente|incidente|paziente|ambiente|studente|serpente|ristorante|elefante|gigante|insegnante|istante|gelato|mercato|soldato|avvocato|stato|passato|prato|gatt[oa]|latte|lato|vita|vite|città|salita|uscita|partita|marito|vestito|dito|invito|appetito|aiuto|minuto|saluto|caduta|tosse|naso|vaso|cosa|rosa|casa|sposa|sposo|riposo|olivo|arrivo|motivo|archivio)$/,
  },
  ja: { verb: /[\p{Script=Han}ぁ-ん].*[うくぐすつぬぶむる]$/u, adjective: /[\p{Script=Han}ぁ-ん].*(い|な)$/u },
  zh: { adjective: /的$/ },
  // Dictionary forms of verbs are given in the present, "he eats", as in the table above.
  ar: { verb: /^ي\p{L}{2,}/u, notVerb: /^(يوم|يمين|يسار|يناير|يوليو|يونيو|يابان|يتيم|يقين|يخت)$/ },
}

/** Rough part of speech of a translation, good enough to pick options of the same kind. */
export function guessPos(translation: string, base: string): Pos {
  const looks = LOOKS[base]
  const s = base === 'de' ? translation.trim() : translation.toLowerCase().trim()
  const w = s.split(/\s+/)[0] ?? ''
  if (looks?.verb?.test(w) && !looks.notVerb?.test(w)) return 'v'
  // In English the adjective may be the last word: "very useful".
  const a = base === 'en' ? s : w
  if (looks?.adjective?.test(a) && !looks.notAdjective?.test(a)) return 'a'
  return 'n'
}
