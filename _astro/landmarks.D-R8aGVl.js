import{a as e}from"./camera.DoXaHtHr.js";var t=[{id:`mellat-park`,area:`tehran-mellat`,nameEn:`Mellat Park & Valiasr Street`,nameFa:`بوستان ملت و خیابان ولیعصر`,district:`District 3 · Valiasr / Jordan`,at:[35.77883,51.41288],h:1475,widthM:1200,year:`1968`,summary:`Northern Tehran's beloved hillside park along plane-tree-lined Valiasr Street, linking tranquil ponds and gardens with Jordan's modern towers.`,summaryFa:`یکی از بزرگ‌ترین و محبوب‌ترین بوستان‌های شمال تهران در حاشیهٔ خیابان چنارپوش ولیعصر و جردن.`},{id:`mellat-cineplex`,area:`tehran-mellat`,nameEn:`Mellat Park Cineplex`,nameFa:`پردیس سینما گالری ملت`,district:`District 3 · Mellat Park SW`,at:[35.7745,51.4084],h:1455,widthM:520,year:`2008`,architect:`Reza Daneshmir & Catherine Spiridonoff`,summary:`Award-winning sculptural cinema & contemporary art gallery cantilevering cleanly out of the southwestern slope of Mellat Park.`,summaryFa:`پردیس سینمایی و گالری هنر معاصر با معماری شاخص معلق در گوشهٔ جنوب غربی پارک ملت.`},{id:`sabet-pasal`,area:`tehran-mellat`,nameEn:`Sabet Pasal Palace`,nameFa:`کاخ ثابت پاسال`,district:`District 3 · Jordan / Africa Blvd`,at:[35.7794,51.4203],h:1480,widthM:480,year:`1961`,summary:`Historic grand mansion nicknamed 'Tehran's Petit Trianon', tucked inside a walled cedar garden just east of Valiasr Street in Jordan.`,summaryFa:`عمارت تاریخی شاخص محلهٔ جردن با الهام از کاخ پتی تریانون و باغی سرسبز در شرق خیابان ولیعصر.`},{id:`azadi-tower`,area:`tehran-azadi`,nameEn:`Azadi Tower`,nameFa:`برج آزادی`,district:`District 9 · Azadi Square`,at:[35.69973,51.33807],widthM:520,year:`1971`,height:`45 m`,architect:`Hossein Amanat`,summary:`Tehran's western gateway: 8,000 blocks of white Esfahan marble uniting a Sassanid vault with a pointed Persian arch and turquoise mosaic ribs.`,summaryFa:`دروازهٔ غربی تهران؛ ساخته شده از ۸۰۰۰ قطعه سنگ مرمر سفید اصفهان با ترکیب طاق ساسانی و قوس ایرانی.`,featured:!0},{id:`azadi-square`,area:`tehran-azadi`,nameEn:`Azadi Square Gardens`,nameFa:`میدان آزادی`,district:`District 9`,at:[35.69973,51.33807],widthM:950,year:`1971`,summary:`50,000 m² elliptical Persian garden roundabout inspired by Isfahan's Lotfollah dome geometry, linking Azadi Street, Karaj Special Road, and Mehrabad.`,summaryFa:`میدان بیضی‌شکل ۵۰ هزار مترمربعی الهام‌گرفته از هندسهٔ گنبد مسجد شیخ لطف‌الله اصفهان.`},{id:`mehrabad-airport`,area:`tehran-azadi`,nameEn:`Mehrabad International Airport`,nameFa:`فرودگاه بین‌المللی مهرآباد`,district:`District 9 · OIII / THR`,at:[35.6892,51.3134],widthM:2200,year:`1938`,summary:`Iran's busiest domestic airport, tucked right inside western Tehran — airliners approach Runway 29R/29L just south of Azadi Square.`,summaryFa:`پرترددترین فرودگاه داخلی ایران در غرب تهران؛ هواپیماها در مسیر فرود از جنوب میدان آزادی می‌گذرند.`},{id:`milad-tower`,area:`tehran-milad`,nameEn:`Milad Tower`,nameFa:`برج میلاد`,district:`District 2 · Gisha / Shahrak-e Gharb`,at:[35.74484,51.37532],h:1380,widthM:750,year:`2008`,height:`435 m`,architect:`Mohammad Reza Hafezi`,summary:`Iran's tallest structure and the world's 6th tallest tower: an octagonal Persian-motif shaft rising to a 12-storey steel lotus head and 120 m antenna.`,summaryFa:`بلندترین برج ایران و ششمین برج مخابراتی بلند جهان با بدنهٔ هشت‌ضلعی و سازهٔ رأس ۱۲ طبقه.`,featured:!0},{id:`tabiat-bridge`,area:`tehran-tabiat`,nameEn:`Tabiat Bridge`,nameFa:`پل طبیعت`,district:`District 3 · Abbas Abad`,at:[35.75417,51.42028],h:1410,widthM:580,year:`2014`,height:`40 m · 270 m span`,architect:`Leila Araghian`,summary:`A three-level curving white steel diagrid pedestrian bridge spanning Modarres Expressway between Ab-o-Atash Park and Taleghani Park.`,summaryFa:`پل پیاده‌رو سه‌طبقهٔ فلزی با سازهٔ خرپایی که پارک آب و آتش را از فراز بزرگراه مدرس به پارک طالقانی متصل می‌کند.`,featured:!0},{id:`golestan-palace`,area:`tehran-golestan`,nameEn:`Golestan Palace & Shams-ol-Emareh`,nameFa:`کاخ گلستان و شمس‌العماره`,district:`District 12 · Arg Square`,at:[35.67972,51.42148],h:1150,widthM:480,year:`1867`,height:`35 m twin towers`,architect:`Moayyer-ol-Mamalek`,summary:`UNESCO-listed Qajar royal complex crowned by the twin-towered Shams-ol-Emareh, once Tehran's tallest building, overlooking turquoise courtyard pools.`,summaryFa:`مجموعهٔ تاریخی ثبت‌شده در یونسکو با عمارت شاخص شمس‌العماره و کاشی‌کاری‌های هفت‌رنگ قاجاری.`,featured:!0}],n=`
#landmarks-toggle { order: 1; }
#landmarks-panel {
  position: fixed; z-index: 12; top: calc(62px + env(safe-area-inset-top, 0px));
  right: calc(12px + env(safe-area-inset-right, 0px));
  width: min(340px, calc(100vw - 24px)); max-height: calc(100vh - 110px);
  display: flex; flex-direction: column; overflow: hidden;
  border-radius: 14px; background: rgba(255, 255, 255, 0.94); backdrop-filter: blur(10px);
  color: #1f2a37; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
  font: 400 13px/1.45 ui-sans-serif, system-ui, -apple-system, sans-serif;
  transition: opacity 0.18s ease, transform 0.18s ease;
}
#landmarks-panel[hidden] { display: none; }
#landmarks-panel header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 11px 14px; border-bottom: 1px solid rgba(31, 42, 55, 0.1);
}
#landmarks-panel header h2 { margin: 0; font-size: 14px; font-weight: 700; display: flex; gap: 8px; align-items: baseline; }
#landmarks-panel header h2 .fa { font-weight: 600; color: #0e7490; font-size: 13px; }
#landmarks-panel header button {
  border: 0; background: transparent; cursor: pointer; font-size: 18px; line-height: 1;
  color: #64748b; padding: 2px 6px; border-radius: 6px;
}
#landmarks-panel header button:hover { background: rgba(0,0,0,0.06); color: #1f2a37; }
#landmarks-list { overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 8px; }
.lm-card {
  display: flex; flex-direction: column; gap: 4px; text-align: left; width: 100%;
  border: 1px solid rgba(31, 42, 55, 0.1); border-radius: 10px; padding: 10px 11px;
  background: #fff; cursor: pointer; font: inherit; color: inherit;
  transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
}
.lm-card:hover:not(:disabled) { border-color: #0e7490; box-shadow: 0 2px 10px rgba(14, 116, 144, 0.14); }
.lm-card:disabled { opacity: 0.62; cursor: default; background: #f8fafc; }
.lm-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.lm-en { font-weight: 700; font-size: 13.5px; color: #0f172a; }
.lm-fa { font-weight: 600; font-size: 13px; color: #0e7490; direction: rtl; }
.lm-meta { display: flex; flex-wrap: wrap; gap: 6px; font-size: 11px; color: #64748b; }
.lm-badge {
  display: inline-block; padding: 1px 6px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
  background: rgba(14, 116, 144, 0.12); color: #0e7490;
}
.lm-badge.soon { background: rgba(100, 116, 139, 0.14); color: #475569; }
.lm-desc { margin: 2px 0 0; font-size: 12px; color: #334155; }
.lm-desc-fa { margin: 2px 0 0; font-size: 11.5px; color: #475569; direction: rtl; text-align: right; }
body.video #landmarks-panel, body.video #landmarks-toggle { display: none; }
`,r=class{host;panel;btn;openState=!1;items;constructor(r){this.host=r;let i=document.createElement(`style`);i.textContent=n,document.head.appendChild(i);let[[a,o],[s,c]]=r.bounds,l=r.renderedAreas?new Set(r.renderedAreas):null;this.items=t.map(t=>{let[n,i]=e(t.at[0],t.at[1],t.h??r.groundH);return{card:t,x:n,y:i,inBounds:l?l.has(t.area):n>=o&&n<=c&&i>=a&&i<=s}}),this.btn=document.createElement(`button`),this.btn.id=`landmarks-toggle`,this.btn.type=`button`,this.btn.title=`Tehran Landmarks (L)`,this.btn.setAttribute(`aria-label`,`Tehran Landmarks`),this.btn.setAttribute(`aria-pressed`,`false`),this.btn.innerHTML=`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>`,this.btn.addEventListener(`click`,()=>this.toggle()),document.getElementById(`corner-buttons`)?.appendChild(this.btn),this.panel=document.createElement(`aside`),this.panel.id=`landmarks-panel`,this.panel.hidden=!0,this.panel.innerHTML=`
      <header>
        <h2><span>Tehran Landmarks</span><span class="fa" dir="rtl">نشانه‌های تهران</span></h2>
        <button type="button" aria-label="Close landmarks">×</button>
      </header>
      <div id="landmarks-list"></div>
    `,this.panel.querySelector(`header button`).addEventListener(`click`,()=>this.toggle(!1));let u=this.panel.querySelector(`#landmarks-list`),d=[...this.items].sort((e,t)=>Number(t.inBounds)-Number(e.inBounds));for(let e of d){let{card:t,x:n,y:i,inBounds:a}=e,o=document.createElement(`button`);o.type=`button`,o.className=`lm-card`,o.disabled=!a;let s=[t.district,t.year,t.height,t.architect].filter(Boolean).join(` · `),c=a?t.featured?`<span class="lm-badge">3D Model</span>`:``:`<span class="lm-badge soon">Expansion area</span>`;o.innerHTML=`
        <div class="lm-top"><span class="lm-en">${t.nameEn}</span><span class="lm-fa">${t.nameFa}</span></div>
        <div class="lm-meta"><span>${s}</span>${c}</div>
        <p class="lm-desc">${t.summary}</p>
        <p class="lm-desc-fa">${t.summaryFa}</p>
      `,a&&o.addEventListener(`click`,()=>{r.go(n,i,t.widthM,`${t.nameFa} · ${t.nameEn}`),window.innerWidth<=640&&this.toggle(!1)}),u.appendChild(o)}document.body.appendChild(this.panel),window.addEventListener(`keydown`,e=>{e.target?.closest?.(`input, textarea`)||e.key.toLowerCase()===`l`&&this.toggle()})}toggle(e){this.openState=e??!this.openState,this.panel.hidden=!this.openState,this.btn.setAttribute(`aria-pressed`,String(this.openState))}draw(e,t,n,r){if(n<.08||n>.52)return;let i=n>.38?Math.max(0,(.52-n)/.14):1;e.save(),e.globalAlpha=i;for(let{card:i,x:a,y:o,inBounds:s}of this.items){if(!s||!i.featured)continue;let[c,l]=t(a,o),u=36*r*Math.min(1.4,n/.25);if(e.beginPath(),e.arc(c,l-u,5.5*r,0,Math.PI*2),e.fillStyle=`#0e7490`,e.fill(),e.lineWidth=1.6*r,e.strokeStyle=`#fff`,e.stroke(),n>=.16){let t=`${i.nameEn} · ${i.nameFa}`;e.font=`600 ${11.5*r}px ui-sans-serif, system-ui, sans-serif`,e.textAlign=`center`,e.lineWidth=3*r,e.strokeStyle=`rgba(255,255,255,0.92)`,e.fillStyle=`#0f172a`,e.strokeText(t,c,l-u-10*r),e.fillText(t,c,l-u-10*r)}}e.restore()}};export{r as Landmarks};