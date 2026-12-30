// All icons share a 24 unit grid.
const paths = {
  bars:'M3 6h18M3 12h18M3 18h18', chevron:'m6 9 6 6 6-6',close:'m5 5 14 14M19 5 5 19',
  arrowRight:'M4 12h16m-7-7 7 7-7 7', up:'M12 20V4m-7 7 7-7 7 7',
  left:'m14.5 5-7 7 7 7', right:'m9.5 5 7 7-7 7',
  external:'M5 19 19 5M6 5h13v13',
  folder:'M3 5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm0 5h18',
  file:'M13.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.5L13.5 2ZM13 2v7h7M8 13h8m-8 4h6',
  book:'M3 4c4-1 6-.5 9 1 3-1.5 5-2 9-1v15c-4-1-6-.5-9 1-3-1.5-5-2-9-1V4Zm9 1v15',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  copy:'M8 8h13v13H8zM3 16V3h13',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  link:'M10.4 13.6a4.6 4.6 0 0 0 6.5 0l3.2-3.2a4.6 4.6 0 0 0-6.5-6.5l-1.9 1.9m1.9 4.6a4.6 4.6 0 0 0-6.5 0l-3.2 3.2a4.6 4.6 0 0 0 6.5 6.5l1.9-1.9',
  share:'M8.5 10.6 15.5 6m-7 7.4 7 4.6M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-7.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5 5',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.5',
  x:'M2.75 3h4.9l13.6 18h-4.9L2.75 3ZM21 3l-7.6 8.1m-2.8 2.2L3 21'
};
export const icons=Object.fromEntries(Object.entries(paths).map(([key,d])=>[key,`<svg aria-hidden="true" class="icon i-${key}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`]))
