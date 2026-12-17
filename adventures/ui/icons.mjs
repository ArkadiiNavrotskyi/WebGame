// All controls use a 24-unit viewBox. Recolour with currentColor.
export const glyphs={
 left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',north:'M12 21V3m-7 7 7-7 7 7',south:'M12 3v18m-7-7 7 7 7-7',
 pause:'M8 5v14M16 5v14',resume:'M6 4v16l14-8z',restart:'M4 11a8 8 0 1 1 2 7M4 5v6h6',hint:'M9 18h6m-5 3h4M9 15c0-3-4-3-4-7a7 7 0 0 1 14 0c0 4-4 4-4 7zM10 7q1-2 3-2',
 lock:'M5 10H19V21H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',ok:'M3 12l6 6L21 5',turn:'M19 11a7 7 0 1 0-2 6M19 5v6h-6M9 12l3-2 2 2',
 wait:'M5 3h14M5 21h14M7 3c0 6 0 6 5 9-5 3-5 3-5 9M17 3c0 6 0 6-5 9 5 3 5 3 5 9M9 7h6m-5 11h4',
 note:'M8 17V6l12-3v11M8 9l12-3M8 17a3 2 0 1 1-6 1 3 2 0 1 1 6-1M20 14a3 2 0 1 1-6 1 3 2 0 1 1 6-1',
 sail:'M2 16h20l-4 5H6zM11 16V2L3 13h8m3-9v9h6z',clear:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
 bench:'M5 5h14v7H5zM3 13h18v3H3zM6 16v4m12-4v4M5 8h14',box:'M4 6h16v15H4zM7 10h10M9 15h6M8 6V3h8v3',
 sun:'M12 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 earth:'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M4 9h5l3 3-2 2v4l-3-2v-2l-3-2M14 4v4l4 1-2 3 1 2h3',
 mars:'M10 8a6 6 0 1 1 0 12 6 6 0 1 1 0-12M14 10l7-7m-6 0h6v6M5 13l4 2h5',
 moon:'M19 16A9 9 0 0 1 9 3a9 9 0 1 0 10 13zM16 4v6m-3-3h6',eye:'M2 12Q12-2 22 12 12 26 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6',
 overlay:'M3 3h13v13H3zM8 8h13v13H8z',press:'M4 20h16M4 16h16q0-5-6-5V8a4 4 0 1 0-4 0v3q-6 0-6 5z',
 family:'M2 11l10-8 10 8M5 9v12h14V9M12 17c-8-5-1-7 0-4 1-3 8-1 0 4z',city:'M2 21h20M4 21V9h5v12m0-14 4-5 4 5v14M9 7h8m-4 4v2m4-2h4v10',
 link:'M12 21V10m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 6q-3 4 0 8M17 6q3 4 0 8M4 3q-6 7 0 14M20 3q6 7 0 14',
 scan:'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M2 12h20M9 9h6v6H9z',
 short:'M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',long:'M3 10h18v4H3z',red:'M12 3 2 20h20z',green:'M4 4h16v16H4z',blue:'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18',
 jump:'M3 17Q11-9 20 14m-7-2 7 2 1-7M2 21h6m8-3h6',low:'M3 12h4l3 6 4-12 3 6h4',high:'M2 12h3l2 8 3-16 3 16 3-16 2 8h4',
 page:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h6',spark:'M12 2Q13 11 22 12 13 13 12 22 11 13 2 12 11 11 12 2z',
 close:'M5 5l14 14M5 19 19 5',pack:'M4 8a8 6 0 0 1 16 0v13H4zM4 11h16M8 15h8v6H8z',
 crown:'M3 6l5 5 4-8 4 8 5-5-2 12H5zM6 21h12',flag:'M5 22V3q4-2 8 0t8 0v10q-4 2-8 0t-8 0',
 horn:'M3 13q8 1 15-9l3 12Q12 11 5 18zM8 16l2 5h4l-3-6',wave:'M2 8q3-4 7 0t7 0 6 0M2 15q3-4 7 0t7 0 6 0',
 raven:'M3 7l5-4 6 2 6 13-6-3-4 5v-7L6 9zM9 6h1',fish:'M2 12Q10 0 18 12 10 24 2 12zM18 12l4-5v10zM7 11h1',
 signal:'M3 19v-3m5 3v-7m5 7V8m5 11V4',water:'M12 2Q-3 21 12 21T12 2zM9 15q0 2 3 3',cake:'M3 12h18v9H3zM3 16q3 3 6 0t6 0 6 0M12 12V8m0-6q-4 5 0 5t0-5',
 seal:'M12 3a7 7 0 1 1 0 14 7 7 0 1 1 0-14M8 16l-2 6 6-3 6 3-2-6M9 10l2 2 4-5'
};
export function icon(name,color='currentColor'){
 if(!glyphs[name])throw Error('Unknown icon '+name);
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="'+color+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>';
}
