// Everything that lasts between runs: who you play, stakes, house jobs, and the progress strip on the results screen.
import { HEROES, HERO_IDS } from '../heroes/index.js';
import { JOBS, STAKES, activeJobs, nextUnlock, progress, rankBar, reward, stakeOpen, stakePay } from '../progress.js';
import { $, $$, SPRING, anim, el, esc, fmt } from './dom.js';
import { I } from './icons.js';
import { heroPic } from './heroart.js';
import { charmSVG } from './charmart.js';
const pill = (n, cls = '') => `<span class="pill ${cls}">${I.chip}<b class="num">${fmt(n)}</b></span>`;
const head = (t, right = '') => `<header class="s-head"><button type="button" class="btn icon back" aria-label="Back">${I.back}</button><h1>${t}</h1>${right}</header>`;
const isBack = e => e.key === 'Escape' && !e.repeat;
const tap = (ctx, b, f, s = 'ui_tap') => { if (b) b.onclick = () => { ctx.play(s); f(); }; };
const keys = (n, e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return false; const f = $$(n, 'button:not(:disabled)').filter(x => x.offsetParent), i = f.indexOf(document.activeElement); if (f.length) f[(i + d + f.length) % f.length].focus(); return true; };
const bar = f => `<span class="pbar"><i style="transform:scaleX(${Math.max(0, Math.min(1, f)).toFixed(3)})"></i></span>`;
const shake = b => anim(b, [0, -7, 7, -5, 5, 0].map(x => ({ transform: `translateX(${x}px)` })), 300, { easing: 'linear' });

// ---------------------------------------------------------------- who is playing
export function heroes(ctx, d0) {
  let d = d0; const on = d.on || {}, n = el(`<div class="screen heroes" role="dialog" aria-label="Characters">${head('Characters', pill(d.bank, 'bank'))}<div class="h-cards"></div><footer class="h-foot"></footer></div>`), list = $(n, '.h-cards'), foot = $(n, '.h-foot');
  const take = r => { if (!r) return false; d = { ...d, ...r }; $(n, '.bank .num').textContent = fmt(d.bank); return true; };
  function draw(focus) {
    const s = d.save, top = list.scrollTop, left = list.scrollLeft;
    list.innerHTML = HERO_IDS.map(id => { const H = HEROES[id], h = s.heroes[id], sel = s.hero === id, b = rankBar(h.xp), nx = nextUnlock(s, id);
      return `<article class="hcard ${sel ? 'sel' : ''} ${h.owned ? 'own' : 'lock'}" style="--c:${H.color}"><button type="button" class="hc-pick" data-id="${id}" aria-pressed="${sel}"><span class="hc-p">${heroPic(id)}</span><span class="hc-t"><em>${esc(H.game)}</em><b>${esc(H.name)}</b><span>${esc(H.desc)}</span></span>${sel ? `<i class="hc-on">${I.check}</i>` : ''}</button>
        ${h.owned ? `<div class="hc-f"><div class="hc-r"><b>Rank ${b.rank}</b>${bar(b.frac)}<span class="num">${b.max ? 'Top' : `${b.into}/${b.need}`}</span></div><p>${nx ? `Rank ${nx.rank}. ${esc(nx.text)}` : 'Everything unlocked'}</p></div>` : `<div class="hc-f buy"><button type="button" class="btn go sm ${d.bank < H.price ? 'short' : ''}" data-buy="${id}"><span>Buy for ${fmt(H.price)}</span></button><p>${d.bank < H.price ? `${fmt(H.price - d.bank)} chips to go` : 'Yours for good'}</p></div>`}</article>`; }).join('');
    list.scrollTop = top; list.scrollLeft = left;
    const H = HEROES[s.hero], open = stakeOpen(s, s.hero), k = s.heroes[s.hero].stake | 0, S = k ? STAKES[k - 1] : null;
    foot.innerHTML = `<div class="stk ${open ? '' : 'shut'}">${open ? `<button type="button" class="btn icon dn" aria-label="Lower stakes" ${k ? '' : 'disabled'}>${I.back}</button>` : I.lock}<p><b>${open ? k ? `Stake ${k}: ${S.name}` : 'Normal stakes' : 'Higher stakes'}</b><span>${open ? k ? `${S.desc}${k > 1 ? ', plus every rule below' : ''}. Pays ${Math.round((stakePay(k) - 1) * 100)}% more` : 'Raise them for harder rules and bigger pay' : `Break the House as ${esc(H.name)} to open eight harder levels`}</span></p>${open ? `<button type="button" class="btn icon up" aria-label="Raise stakes" ${k < open ? '' : 'disabled'}>${I.back}</button>` : ''}</div><button type="button" class="btn go h-play"><span>Play as ${esc(H.name)}</span></button>`;
    $$(list, '.hc-pick').forEach(b => b.onclick = () => { const id = b.dataset.id, h = d.save.heroes[id]; if (!h.owned) { ctx.play('ui_tap'); shake(b.parentNode.querySelector('[data-buy]')); return; } if (d.save.hero === id) return; take(on.pick?.(id)); ctx.play('reel_stop'); draw(id); pop(id); });
    $$(list, '[data-buy]').forEach(b => b.onclick = () => { const id = b.dataset.buy; if (d.bank < HEROES[id].price || !take(on.buy?.(id))) { ctx.play('deny'); return shake(b); } ctx.play('dip_legend'); draw(id); pop(id); });
    tap(ctx, $(foot, '.h-play'), () => on.play?.(), 'reel_stop'); for (const [c, v] of [['.dn', -1], ['.up', 1]]) { const b = $(foot, c); if (b) b.onclick = () => { ctx.play('chip', { pitch: 1 + (k + v) * .06 }); take(on.stake?.(k + v)); draw(c); }; }
    if (focus) (focus[0] === '.' ? $(foot, focus + ':not(:disabled)') || $(foot, '.h-play') : $(list, `[data-id="${focus}"]`))?.focus({ preventScroll: true });
  }
  const pop = id => { const c = $(list, `[data-id="${id}"]`).parentNode; anim(c, [{ transform: 'scale(.94)' }, { transform: 'none' }], 360, { easing: SPRING }); anim($(c, '.hero-p'), [{ transform: 'rotate(-9deg) scale(1.15)' }, { transform: 'none' }], 460, { easing: SPRING }); };
  tap(ctx, $(n, '.back'), () => on.back?.(), 'ui_back'); draw(); ctx.mount(n, e => { if (isBack(e)) { $(n, '.back').click(); return true; } return keys(n, e); });
  const me = $(list, '.hcard.sel'); if (me) list.scrollTop = Math.max(0, me.offsetTop - list.offsetTop - 60); ctx.focus($(n, '.h-play'));
  $$(list, '.hcard').forEach((c, i) => anim(c, [{ transform: 'translateY(50px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420, { easing: SPRING, delay: i * 60, fill: 'backwards' }));
}

// ---------------------------------------------------------------- house jobs
const prize = j => { const r = reward(j); return `<div class="j-w">${r.charm ? charmSVG(r.charm) : ''}<p><em>${esc(r.kind)}</em><b>${esc(r.title)}</b>${r.text ? `<span>${esc(r.text)}</span>` : ''}</p></div>`; };
export function jobs(ctx, d) {
  const on = d.on || {}, s = d.save, act = activeJobs(s, s.hero), done = JOBS.filter(j => s.jobs[j.id]), left = JOBS.filter(j => !s.jobs[j.id]), count = (j, at) => j.n < 2 ? '' : `<div class="j-p">${bar(at / j.n)}<span class="num">${fmt(at)}/${fmt(j.n)}</span></div>`;
  const row = j => { const dn = s.jobs[j.id], r = reward(j); return `<li class="${dn ? 'done' : ''}"><span class="j-k">${dn ? I.check : I.lock}</span><div><b>${esc(j.name)}</b><p>${esc(j.desc)}</p>${dn ? '' : count(j, progress(s, j))}</div><p class="j-r"><em>${esc(r.kind)}</em>${esc(r.title)}</p></li>`; };
  const n = el(`<div class="screen jobs" role="dialog" aria-label="House jobs">${head('House jobs', `<span class="pill cnt"><b class="num">${done.length} of ${JOBS.length}</b></span>`)}<div class="s-scroll j-scroll"><section class="j-top">${act.length ? act.map(j => `<article class="jcard"><h2>${esc(j.name)}</h2><p>${esc(j.desc)}${j.total ? '. Adds up over every run' : ''}</p>${count(j, progress(s, j))}${prize(j)}</article>`).join('') : '<article class="jcard"><h2>All done</h2><p>Nothing left on the list for this character</p></article>'}</section>
    <section class="j-all"><h2>All jobs</h2><ul>${left.map(row).join('')}${done.map(row).join('')}</ul></section></div></div>`);
  tap(ctx, $(n, '.back'), () => on.back?.(), 'ui_back'); const sc = $(n, '.j-scroll'); ctx.mount(n, e => { if (isBack(e)) { $(n, '.back').click(); return true; } const k = { ArrowDown: 120, ArrowUp: -120, PageDown: 400, PageUp: -400 }[e.key]; if (k) { sc.scrollBy(0, k); return true; } return false; }); ctx.focus($(n, '.back'));
  $$(n, '.jcard').forEach((c, i) => anim(c, [{ transform: `translateY(40px) rotate(${i % 2 ? 2 : -2}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 420, { easing: SPRING, delay: i * 70, fill: 'backwards' }));
}

// ---------------------------------------------------------------- results: xp bar, what opened, what is next
export const progStrip = p => {
  const got = [...p.jobs.map(j => { const r = reward(j); return { k: r.kind, t: r.title }; }), ...p.unlocks.map(u => ({ k: `Rank ${u.rank}`, t: u.text })), ...(p.stake ? [{ k: 'Stakes', t: `Level ${p.stake.n} is open: ${p.stake.name}` }] : [])], more = got.length > 3 ? got.length - 2 : 0, show = more ? got.slice(0, 2) : got, g = p.goal[0];
  return `<div class="r-prog"><div class="rp-a">${heroPic(p.hero)}<div><div class="rp-l"><b>Rank <i>${p.from.rank}</i></b><span class="num">+${fmt(p.gain)} xp</span></div>${bar(p.from.frac)}</div></div>
    ${show.length ? `<ul class="rp-new">${show.map(x => `<li><em>${esc(x.k)}</em><span>${esc(x.t)}</span></li>`).join('')}${more ? `<li><em>New</em><span>${more} more unlocked</span></li>` : ''}</ul>` : ''}
    <p class="rp-next">${p.next ? `<b>Rank ${p.next.rank}</b> ${esc(p.next.text)}` : g ? `<b>Next job</b> ${esc(g.job.desc)}${g.job.n > 1 ? ` (${fmt(g.at)}/${fmt(g.job.n)})` : ''}` : 'You have unlocked everything here'}</p></div>`;
};
export async function runStrip(ctx, n, p, wait, skipped) { // fills the bar rank by rank
  const f = $(n, '.r-prog .pbar i'), r = $(n, '.rp-l i'); let from = p.from.frac;
  for (let k = p.from.rank; k <= p.to.rank && !skipped(); k++) { const to = k < p.to.rank ? 1 : p.to.frac; anim(f, [{ transform: `scaleX(${from})` }, { transform: `scaleX(${to})` }], 460); f.style.transform = `scaleX(${to})`; await wait(470); if (!n.isConnected) return; if (k < p.to.rank && !skipped()) { r.textContent = k + 1; from = 0; ctx.play('hand_up'); anim(r.parentNode, [{ transform: 'scale(1.4)' }, { transform: 'none' }], 380, { easing: SPRING }); } }
  r.textContent = p.to.rank; f.style.transform = `scaleX(${p.to.frac})`; if (!skipped()) $$(n, '.rp-new li').forEach((x, i) => { anim(x, [{ transform: 'scale(.7)' }, { transform: 'none' }], 380, { easing: SPRING, delay: i * 90 }); if (!i) ctx.play('dip_reveal'); });
}
