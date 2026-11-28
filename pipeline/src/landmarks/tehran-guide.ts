/**
 * Curated Tehran landmark guide (bilingual Persian + English), shared by the web viewer's
 * Landmark Cards panel and the bilingual search index.
 */
export interface LandmarkCard {
  id: string;
  area: string;         // areas.ts patch id containing this landmark
  nameEn: string;
  nameFa: string;
  district: string;
  at: [number, number]; // [lat, lon]
  h?: number;           // optional ground ellipsoid height (m); defaults to region.groundH
  widthM: number;       // opening zoom width when flying to this landmark
  year: string;
  height?: string;
  architect?: string;
  summary: string;
  summaryFa: string;
  featured?: boolean;   // hand-modeled in 3D
}

export const TEHRAN_LANDMARKS: LandmarkCard[] = [
  {
    id: "mellat-park",
    area: "tehran-mellat",
    nameEn: "Mellat Park & Valiasr Street",
    nameFa: "بوستان ملت و خیابان ولیعصر",
    district: "District 3 · Valiasr / Jordan",
    at: [35.77883, 51.41288],
    h: 1475,
    widthM: 1200,
    year: "1968",
    summary: "Northern Tehran's beloved hillside park along plane-tree-lined Valiasr Street, linking tranquil ponds and gardens with Jordan's modern towers.",
    summaryFa: "یکی از بزرگ‌ترین و محبوب‌ترین بوستان‌های شمال تهران در حاشیهٔ خیابان چنارپوش ولیعصر و جردن.",
  },
  {
    id: "mellat-cineplex",
    area: "tehran-mellat",
    nameEn: "Mellat Park Cineplex",
    nameFa: "پردیس سینما گالری ملت",
    district: "District 3 · Mellat Park SW",
    at: [35.7745, 51.4084],
    h: 1455,
    widthM: 520,
    year: "2008",
    architect: "Reza Daneshmir & Catherine Spiridonoff",
    summary: "Award-winning sculptural cinema & contemporary art gallery cantilevering cleanly out of the southwestern slope of Mellat Park.",
    summaryFa: "پردیس سینمایی و گالری هنر معاصر با معماری شاخص معلق در گوشهٔ جنوب غربی پارک ملت.",
  },
  {
    id: "sabet-pasal",
    area: "tehran-mellat",
    nameEn: "Sabet Pasal Palace",
    nameFa: "کاخ ثابت پاسال",
    district: "District 3 · Jordan / Africa Blvd",
    at: [35.7794, 51.4203],
    h: 1480,
    widthM: 480,
    year: "1961",
    summary: "Historic grand mansion nicknamed 'Tehran's Petit Trianon', tucked inside a walled cedar garden just east of Valiasr Street in Jordan.",
    summaryFa: "عمارت تاریخی شاخص محلهٔ جردن با الهام از کاخ پتی تریانون و باغی سرسبز در شرق خیابان ولیعصر.",
  },
  {
    id: "azadi-tower",
    area: "tehran-azadi",
    nameEn: "Azadi Tower",
    nameFa: "برج آزادی",
    district: "District 9 · Azadi Square",
    at: [35.69973, 51.33807],
    widthM: 520,
    year: "1971",
    height: "45 m",
    architect: "Hossein Amanat",
    summary: "Tehran's western gateway: 8,000 blocks of white Esfahan marble uniting a Sassanid vault with a pointed Persian arch and turquoise mosaic ribs.",
    summaryFa: "دروازهٔ غربی تهران؛ ساخته شده از ۸۰۰۰ قطعه سنگ مرمر سفید اصفهان با ترکیب طاق ساسانی و قوس ایرانی.",
    featured: true,
  },
  {
    id: "azadi-square",
    area: "tehran-azadi",
    nameEn: "Azadi Square Gardens",
    nameFa: "میدان آزادی",
    district: "District 9",
    at: [35.69973, 51.33807],
    widthM: 950,
    year: "1971",
    summary: "50,000 m² elliptical Persian garden roundabout inspired by Isfahan's Lotfollah dome geometry, linking Azadi Street, Karaj Special Road, and Mehrabad.",
    summaryFa: "میدان بیضی‌شکل ۵۰ هزار مترمربعی الهام‌گرفته از هندسهٔ گنبد مسجد شیخ لطف‌الله اصفهان.",
  },
  {
    id: "mehrabad-airport",
    area: "tehran-azadi",
    nameEn: "Mehrabad International Airport",
    nameFa: "فرودگاه بین‌المللی مهرآباد",
    district: "District 9 · OIII / THR",
    at: [35.6892, 51.3134],
    widthM: 2200,
    year: "1938",
    summary: "Iran's busiest domestic airport, tucked right inside western Tehran — airliners approach Runway 29R/29L just south of Azadi Square.",
    summaryFa: "پرترددترین فرودگاه داخلی ایران در غرب تهران؛ هواپیماها در مسیر فرود از جنوب میدان آزادی می‌گذرند.",
  },
  {
    id: "milad-tower",
    area: "tehran-milad",
    nameEn: "Milad Tower",
    nameFa: "برج میلاد",
    district: "District 2 · Gisha / Shahrak-e Gharb",
    at: [35.74484, 51.37532],
    h: 1380,
    widthM: 750,
    year: "2008",
    height: "435 m",
    architect: "Mohammad Reza Hafezi",
    summary: "Iran's tallest structure and the world's 6th tallest tower: an octagonal Persian-motif shaft rising to a 12-storey steel lotus head and 120 m antenna.",
    summaryFa: "بلندترین برج ایران و ششمین برج مخابراتی بلند جهان با بدنهٔ هشت‌ضلعی و سازهٔ رأس ۱۲ طبقه.",
    featured: true,
  },
  {
    id: "tabiat-bridge",
    area: "tehran-tabiat",
    nameEn: "Tabiat Bridge",
    nameFa: "پل طبیعت",
    district: "District 3 · Abbas Abad",
    at: [35.75417, 51.42028],
    h: 1410,
    widthM: 580,
    year: "2014",
    height: "40 m · 270 m span",
    architect: "Leila Araghian",
    summary: "A three-level curving white steel diagrid pedestrian bridge spanning Modarres Expressway between Ab-o-Atash Park and Taleghani Park.",
    summaryFa: "پل پیاده‌رو سه‌طبقهٔ فلزی با سازهٔ خرپایی که پارک آب و آتش را از فراز بزرگراه مدرس به پارک طالقانی متصل می‌کند.",
    featured: true,
  },
  {
    id: "golestan-palace",
    area: "tehran-golestan",
    nameEn: "Golestan Palace & Shams-ol-Emareh",
    nameFa: "کاخ گلستان و شمس‌العماره",
    district: "District 12 · Arg Square",
    at: [35.67972, 51.42148],
    h: 1150,
    widthM: 480,
    year: "1867",
    height: "35 m twin towers",
    architect: "Moayyer-ol-Mamalek",
    summary: "UNESCO-listed Qajar royal complex crowned by the twin-towered Shams-ol-Emareh, once Tehran's tallest building, overlooking turquoise courtyard pools.",
    summaryFa: "مجموعهٔ تاریخی ثبت‌شده در یونسکو با عمارت شاخص شمس‌العماره و کاشی‌کاری‌های هفت‌رنگ قاجاری.",
    featured: true,
  },
];
