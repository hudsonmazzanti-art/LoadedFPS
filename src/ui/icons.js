// Flat icons, drawn on a 48 grid. Fill = currentColor, .k = knock-out colour (var --k).
const S = (b, c = '') => `<svg class="ic ${c}" viewBox="0 0 48 48" aria-hidden="true">${b}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';
export const I = {
  chip: `<svg class="ic chip" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#1d0f0c"/><circle cx="24" cy="24" r="21" fill="#d8321f"/><circle cx="24" cy="24" r="17.5" fill="none" stroke="#fff0d2" stroke-width="7" stroke-dasharray="9.16 9.16"/><circle cx="24" cy="24" r="12.5" fill="#f3b63a"/><path d="M24 15.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z" fill="#5a1420"/></svg>`,
  heart: S('<path d="M24 43C18 36 4 27 4 16 4 9 9 5 14.5 5 19 5 22.5 7.5 24 11.5 25.5 7.5 29 5 33.5 5 39 5 44 9 44 16 44 27 30 36 24 43z" fill="currentColor"/>'),
  flame: S('<path d="M25 3c3 9 14 14 14 27 0 9-7 15-15 15S9 39 9 30c0-7 4-10 6-16 3 3 4 5 4 8 5-4 7-11 6-19z" fill="currentColor"/><path d="M24 26c2 4 7 6 7 11 0 4-3 6.5-7 6.500S17 41 17 37c0-4 5-6 7-11z" fill="var(--k,#f3b63a)"/>'),
  gear: S('<path d="M20 3h8l1.5 6 4 1.700L39 7.500l5.5 5.5-3.2 5.5 1.7 4 6 0" fill="none"/><g fill="currentColor"><rect x="19.5" y="2" width="9" height="44" rx="3"/><rect x="19.5" y="2" width="9" height="44" rx="3" transform="rotate(60 24 24)"/><rect x="19.5" y="2" width="9" height="44" rx="3" transform="rotate(120 24 24)"/><circle cx="24" cy="24" r="16"/></g><circle cx="24" cy="24" r="7" fill="var(--k)"/>'),
  back: S(`<path d="M29 9L14 24l15 15" ${st} stroke-width="8"/>`),
  pause: S('<rect x="11" y="8" width="9.5" height="32" rx="3" fill="currentColor"/><rect x="27.5" y="8" width="9.5" height="32" rx="3" fill="currentColor"/>'),
  check: S(`<path d="M9 25l10 10 20-22" ${st} stroke-width="8"/>`),
  lock: S('<path d="M15 21v-6a9 9 0 0118 0v6" fill="none" stroke="currentColor" stroke-width="6"/><rect x="8" y="20" width="32" height="24" rx="6" fill="currentColor"/><circle cx="24" cy="32" r="4" fill="var(--k)"/>'),
  spin: S(`<path d="M39 24a15 15 0 11-5-11" ${st}/><path d="M37 3v12H25z" fill="currentColor"/>`),
  fire: S('<path d="M24 2l5.5 11.500L42 8l-5 12.500L46 24l-9 3.500L42 40l-12.5-5.500L24 46l-5.5-11.500L6 40l5-12.500L2 24l9-3.500L6 8l12.5 5.500z" fill="currentColor"/><circle cx="24" cy="24" r="7" fill="var(--k)"/>'),
  reload: S('<rect x="3" y="11" width="35" height="27" rx="6" fill="currentColor"/><g fill="var(--k)"><rect x="7.5" y="16" width="7.5" height="17" rx="2"/><rect x="17" y="16" width="7.5" height="17" rx="2"/><rect x="26.5" y="16" width="7.5" height="17" rx="2"/></g><path d="M38 28h4V13" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="42" cy="10" r="5" fill="currentColor"/>'),
  jump: S(`<path d="M10 24L24 9l14 15" ${st} stroke-width="8"/><path d="M12 40h24" ${st} stroke-width="7"/>`),
  dash: S(`<path d="M7 10l13 14L7 38M25 10l13 14-13 14" ${st} stroke-width="8"/>`),
  swap: S(`<path d="M8 17h29M28 7l10 10M40 32H11M20 42L10 32" ${st}/>`),
  use: S('<path d="M17 45c-6-5-11-13-12-17-1-3 3-5 5-2l5 6V9c0-5 7-5 7 0v11c0-4 6.5-4 6.5 0v2c0-4 6.5-4 6.5 0v3c0-3 6-3 6 1v9c0 4-2 7-4 10z" fill="currentColor"/>'),
  bed: S('<path d="M3 10v30M3 34h42v6M45 34v-7c0-5-4-7-8-7H20v12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="20" y="19" width="25" height="13" rx="5" fill="currentColor"/><circle cx="12" cy="24" r="5.5" fill="currentColor"/>'),
  glass: S('<path d="M5 9h38L26.5 28v12H35v5H13v-5h8.500V28z" fill="currentColor"/><path d="M13 13.500h22l-4.5 5h-13z" fill="var(--k)"/><circle cx="35" cy="8" r="6" fill="currentColor"/>'),
  key: S('<circle cx="15" cy="16" r="12" fill="currentColor"/><circle cx="12.5" cy="13.5" r="4" fill="var(--k)"/><path d="M20 24l19 19M31 35l7-7M37 41l6-6" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>'),
  tip: S('<path d="M7 24h34l-4 17c-.7 3-3 4-5 4H16c-2 0-4.3-1-5-4z" fill="currentColor"/><ellipse cx="24" cy="24" rx="19" ry="5" fill="currentColor"/><ellipse cx="24" cy="24" rx="13" ry="2.2" fill="var(--k)"/><circle cx="17" cy="11" r="7" fill="currentColor"/><circle cx="31" cy="9" r="7" fill="currentColor"/>'),
  edge: S('<path d="M24 2C29 11 43 17 43 28c0 7-5 10-10 10-3 0-5-1-6.5-3 .500 5 2.5 8 6 10h-17c3.5-2 5.5-5 6-10-1.5 2-3.5 3-6.5 3C10 38 5 35 5 28 5 17 19 11 24 2z" fill="currentColor"/>'),
  paw: S('<path d="M14 5c5-4 13-2 14 4 1 7 1 12 6 18 6 8 7 18-2 18H17c-9 0-10-9-9-16 1-8 2-17 6-24z" fill="currentColor"/><path d="M17 45v-8M25 45v-8M9 12h20" stroke="var(--k)" stroke-width="3.5" stroke-linecap="round"/><circle cx="36" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="4"/>'),
  double: S('<ellipse cx="17" cy="33" rx="14" ry="8" fill="currentColor"/><path d="M3 20v13h28V20z" fill="currentColor"/><ellipse cx="17" cy="19" rx="14" ry="6.5" fill="currentColor"/><ellipse cx="17" cy="18.5" rx="8" ry="3" fill="var(--k)"/><path d="M38 9v14M31 16h14" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/>'),
  hot: S('<path d="M8 5h33v9C32 22 28 32 27 44H15c1-12 6-21 13-28H16v5H8z" fill="currentColor"/>'),
  heads: S('<circle cx="24" cy="19" r="17" fill="currentColor"/><rect x="16" y="36" width="16" height="10" rx="3" fill="currentColor"/><circle cx="18" cy="17" r="3.5" fill="var(--k)"/><circle cx="30" cy="17" r="3.5" fill="var(--k)"/><path d="M17 26q7 5 14 0" stroke="var(--k)" stroke-width="3.5" fill="none"/>'),
  moon: S('<path d="M31 4A21 21 0 1044 32 17 17 0 0131 4z" fill="currentColor"/>'),
  rush: S(`<path d="M3 14h14M3 24h9M3 34h14" ${st} stroke-width="5"/><path d="M22 6l22 18-22 18 5-18z" fill="currentColor"/>`),
  gold: S('<path d="M17 4h14l-3 9c10 5 15 13 15 21 0 8-6 11-19 11S5 42 5 34c0-8 5-16 15-21z" fill="currentColor"/><path d="M24 20v18M29 24c-6-4-12 1-5 4.500s1 9-5.5 5" fill="none" stroke="var(--k)" stroke-width="3.5" stroke-linecap="round"/>'),
  blackout: S('<path d="M24 3a15 15 0 00-8 27.500V36h16v-5.500A15 15 0 0024 3z" fill="currentColor"/><rect x="17" y="38" width="14" height="7" rx="3" fill="currentColor"/><path d="M6 6l36 36" stroke="var(--k)" stroke-width="5"/>'),
  crack: S('<path d="M5 6h38v36H5z" fill="currentColor"/><path d="M27 6l-6 13 9 5-9 6 5 12M21 19L5 15M30 24l13-4M21 30L8 42" fill="none" stroke="var(--k)" stroke-width="3.5"/>'),
};
export const COMP_IC = { room: 'bed', chef: 'glass', valet: 'key', tip: 'tip', edge: 'edge', luck: 'paw' };
export const MOD_IC = { double: 'double', hot: 'hot', heads: 'heads', moon: 'moon', rush: 'rush', gold: 'gold', blackout: 'blackout', glass: 'crack' };
