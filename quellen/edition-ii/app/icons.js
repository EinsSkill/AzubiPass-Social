/* Symbole, Logo und Kurznamen – gemeinsam für App und Lernzettel */
const shapes={
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 home:'M3 10l9-7 9 7v10H15v-7H9v7H3z',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 practice:'M13 2 4 14h7l-1 8 10-13h-8z',
 exam:'M8 5H5v16h14V5h-3M9 3h6v4H9zM8 11h8m-8 4h5',
 cal:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
 save:'M6 3H18V21L12 17 6 21Z',
 chart:'M4 20v-6m5 6V7m5 13V11m5 9V3',
 settings:'M9 4l1-2h4l1 2 2 1 2-.3 2 3.5-1.5 2v3.5l1.5 2-2 3.5-2-.3-2 1-1 2h-4l-1-2-2-1-2 .3-2-3.5 1.5-2v-3.5L3 8l2-3.5 2 .5z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
 bell:'M4 18h16l-2-4V9a6 6 0 0 0-12 0v5zM10 21h4',
 right:'M9 6l6 6-6 6',left:'M15 6l-6 6 6 6',down:'M6 9l6 6 6-6',plus:'M5 12h14M12 5v14',close:'M5 5l14 14m0-14L5 19',
 check:'M4 12l5 5L20 6',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 edit:'M4 16L17 3l4 4-13 13-5 1zM14 6l4 4',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 target:'M21 10a9 9 0 1 1-7-7m3 8a5 5 0 1 1-4-4M12 12l6-6m0 0V3l3-2v3h3l-3 2z',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5z',
 flame:'M12 22c-9 0-10-10-4-15l1 5C13 8 13 4 12 2c10 6 12 20 0 20zM12 21c-4-1-2-5 0-7 3 4 3 6 0 7',
 flag:'M5 22V3q4-2 8 0t8 0v10q-4 2-8 0t-8 0',
 play:'M6 3l14 9-14 9z',more:'M4 12h1m6.5 0h1M19 12h1',
 bag:'M3 7h18v13H3zM8 7V4h8v3M3 11q9 5 18 0M12 12v3',
 calc:'M5 3h14v18H5zM8 7h8m-8 4h1m3 0h1m3 0h.1M8 15h1m3 0h1m3 0v3M8 18h1m3 0h1',
 cart:'M2 3h3l3 13h11l3-9H6M10 20h.5m7 0h.5',
 chat:'M21 11a9 8 0 0 1-12 7.5L3 21l1.5-6A9 8 0 1 1 21 11Z M8 10h8m-8 4h4',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3 12 12 22Q21 12 12 2',
 pen:'M4 20h16M4 16l2-5 10-9 4 4-10 9zM13 5l4 4',
 repeat:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
 print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6z',
 menu:'M3 6h18M3 12h18M3 18h18',
 medal:'M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M8 15l-1 7 5-3 5 3-1-7'
}
function I(n,s=20){return '<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="'+(n=='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[n]+'"/></svg>'}
shapes.people='M15 21v-2a6 5 0 0 0-6-5H7a6 5 0 0 0-6 5v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 3a4 4 0 0 1 0 8m2 3q5 1 5 6'
shapes.heart='M12 21 3 12C-3 3 8 0 12 7c4-7 15-4 9 5Z'
const crest='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#164433"/><path d="M10 19q13 0 20 7v25q-8-7-20-7zM54 19q-13 0-20 7v25q8-7 20-7z" fill="#fffdf3"/><path d="M32 6Q33.5 15 42 16Q34 17 32 24Q30 17 22 16Q30 15 32 6" fill="#f3c96e"/></svg>';
const shortNames={kfb:['Ausbildung & Betrieb','Büroorganisation','Auftragsbearbeitung','Beschaffung','Marketing','Buchführung','Kommunikation','Personalwirtschaft','Finanzierung','Kostenrechnung','Geschäftsprozesse','Veranstaltungen & Reisen','Projektmanagement'],ik:['Unternehmen & Rolle','Projektmanagement','Kundenaufträge','Beschaffung','Buchführung','Produktion','Logistik','Kostenrechnung','Marketing','Jahresabschluss','Gesamtwirtschaft','Personal','Problemlösung']}
const art=[
 '<g transform="rotate(-16 32 30)"><rect x="7" y="8" width="37" height="43" rx="5" fill="#6ca78b"/></g><g transform="rotate(10 36 32)"><rect x="17" y="10" width="38" height="44" rx="5" fill="#f3fff5"/><path d="M25 37h21m-21 6h14"/><path fill="#f6cf73" d="M35 17q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8z"/></g>',
 '<circle cx="29" cy="33" r="24" fill="#e1a34b"/><circle cx="29" cy="33" r="18" fill="#fff9e8"/><circle cx="29" cy="33" r="11" fill="#f4c167"/><circle cx="29" cy="33" r="5" fill="#fff9e4"/><path d="M29 33 51 11M44 18l1-10 9-6-1 8 8-1-7 9z" fill="#e69437"/>',
 '<g transform="rotate(9 32 32)"><rect x="11" y="7" width="40" height="51" rx="5" fill="#8da9cd"/><rect x="16" y="12" width="30" height="41" rx="2" fill="#fff"/><rect x="23" y="4" width="16" height="11" rx="3" fill="#bfd2ec"/><path d="M22 24h17m-17 6h17m-17 6h8"/></g><circle cx="46" cy="45" r="13" fill="#dbeafe"/><path d="M46 37v8l5 3"/>']
function ill(i){return '<svg aria-hidden="true" viewBox="0 0 64 64" width="54" height="54" fill="none" stroke="'+['#1b513c','#825321','#345477'][i]+'" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">'+art[i]+'</svg>'}
