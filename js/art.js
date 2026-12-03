/* 剪紙風 SVG 圖形：葉片、星芒、黑鳥、折線、盤子、辦桌圓桌 */
(function () {
  const C = {
    yellow: '#F8D23C', purple: '#6A3DB0', dgreen: '#1E5B37', green: '#2DA84D',
    lime: '#A6D04A', pink: '#E5157F', red: '#E8384F', orange: '#F07A21',
    blue: '#1BA1E2', black: '#1B1414', cream: '#FFFBEF'
  };

  // 共用濾鏡：讓色塊邊緣有剪紙／孔版的毛邊感
  const defs = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <defs>
      <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2"/>
      </filter>
      <filter id="grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="8" result="t"/>
        <feColorMatrix in="t" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.2 1.25" result="speck"/>
        <feComposite in="SourceGraphic" in2="speck" operator="in"/>
      </filter>
    </defs>
  </svg>`;

  function wrap(vb, inner, cls = '', style = '') {
    return `<svg class="${cls}" viewBox="${vb}" style="${style}" aria-hidden="true">${inner}</svg>`;
  }

  function leaf(color = C.lime, cls = '', style = '') {
    return wrap('0 0 40 100',
      `<g filter="url(#rough)"><path fill="${color}" filter="url(#grain)" d="M20 0 C34 16 40 36 30 50 C39 62 35 84 20 100 C5 84 1 62 10 50 C0 36 6 16 20 0Z"/></g>`, cls, style);
  }

  function burstPath(cx, cy, r1, r2, n) {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? r2 : r1;
      const a = (Math.PI * i) / n - Math.PI / 2;
      d += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
    }
    return d + 'Z';
  }

  function burst(color = C.pink, cls = '', style = '', n = 16) {
    return wrap('0 0 100 100',
      `<g filter="url(#rough)"><path fill="${color}" filter="url(#grain)" d="${burstPath(50, 50, 48, 26, n)}"/></g>`, cls, style);
  }

  function bird(cls = '', style = '', eye = C.blue) {
    return wrap('0 0 100 56',
      `<g filter="url(#rough)">
        <path fill="${C.black}" d="M1 29 L21 25.5 L21 31Z"/>
        <path fill="${C.black}" d="M18 21 C30 8 62 10 80 20 L100 11 L92 29 C80 44 46 50 24 40 C15 36 13 28 18 21Z"/>
        <circle cx="25" cy="25" r="2.2" fill="${eye}"/>
      </g>`, cls, style);
  }

  function zigzag(cls = '', style = '', color = C.black) {
    return wrap('0 0 300 60',
      `<path d="M8 14 C90 8 180 6 250 12 L120 34 C190 30 250 32 292 50" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" filter="url(#rough)"/>`, cls, style);
  }

  function dash(color = C.purple, cls = '', style = '') {
    return wrap('0 0 20 100', `<rect x="5" y="2" width="10" height="96" rx="2" fill="${color}" filter="url(#rough)"/>`, cls, style);
  }

  function arc(color = C.red, cls = '', style = '') {
    return wrap('0 0 100 60', `<path d="M10 58 C10 10 90 10 90 58" fill="none" stroke="${color}" stroke-width="16" filter="url(#rough)"/>`, cls, style);
  }

  // 各 NPC 的菜色插圖（畫在直徑 100 的盤子裡）
  const dishArt = {
    mountain: `
      <path fill="${C.green}" d="M14 66 L38 30 L56 58 L68 40 L88 66Z"/>
      <path fill="${C.dgreen}" d="M30 66 L46 46 L60 66Z"/>
      <path d="M22 72 C36 64 50 78 64 70 S82 70 84 66" fill="none" stroke="${C.orange}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="70" cy="28" r="7" fill="${C.pink}"/>`,
    cloth: `
      <rect x="24" y="24" width="52" height="52" rx="4" fill="${C.pink}" transform="rotate(-8 50 50)"/>
      <path fill="${C.lime}" d="M50 30 C58 38 60 46 54 52 C60 58 58 66 50 72 C42 66 40 58 46 52 C40 46 42 38 50 30Z"/>
      <circle cx="34" cy="36" r="4" fill="${C.yellow}"/><circle cx="68" cy="66" r="4" fill="${C.yellow}"/>`,
    wood: `
      <circle cx="40" cy="46" r="20" fill="${C.orange}"/>
      <circle cx="40" cy="46" r="13" fill="none" stroke="${C.cream}" stroke-width="2.5"/>
      <circle cx="40" cy="46" r="6" fill="none" stroke="${C.cream}" stroke-width="2.5"/>
      <rect x="56" y="48" width="24" height="26" rx="5" fill="${C.red}"/>
      <circle cx="68" cy="61" r="6" fill="${C.black}"/>
      <path d="M60 38 C64 32 72 32 76 38" fill="none" stroke="${C.black}" stroke-width="3" stroke-linecap="round"/>`,
    fern: `
      <circle cx="50" cy="50" r="34" fill="${C.blue}"/>
      <path d="M50 82 C50 60 52 40 60 20" fill="none" stroke="${C.cream}" stroke-width="3"/>
      ${[0, 1, 2, 3, 4, 5].map(i => {
        const y = 72 - i * 9, w = 16 - i * 2;
        return `<path fill="${C.cream}" d="M${51 + i} ${y} C${44 - w / 2} ${y - 6} ${38 - w / 2} ${y - 2} ${36 - w / 2} ${y + 2} C${42} ${y + 2} ${47} ${y + 2} ${51 + i} ${y}Z"/>
                <path fill="${C.cream}" d="M${51 + i} ${y} C${58 + w / 2} ${y - 8} ${64 + w / 2} ${y - 6} ${67 + w / 2} ${y - 3} C${61} ${y - 1} ${56} ${y} ${51 + i} ${y}Z"/>`;
      }).join('')}`,
    tea: `
      <path fill="${C.red}" d="M26 44 H70 C70 64 60 76 48 76 C36 76 26 64 26 44Z"/>
      <path d="M70 50 C82 50 82 64 68 64" fill="none" stroke="${C.red}" stroke-width="5"/>
      <path fill="${C.lime}" d="M40 20 C52 22 56 32 48 40 C38 38 34 28 40 20Z"/>
      <path fill="${C.green}" d="M56 18 C66 22 66 32 58 38 C50 32 50 24 56 18Z"/>`,
    whistle: `
      <circle cx="32" cy="40" r="9" fill="${C.purple}"/><circle cx="50" cy="34" r="10" fill="${C.pink}"/>
      <circle cx="68" cy="40" r="9" fill="${C.orange}"/>
      <path fill="${C.purple}" d="M20 72 C20 56 44 56 44 72Z"/>
      <path fill="${C.pink}" d="M36 72 C36 52 64 52 64 72Z"/>
      <path fill="${C.orange}" d="M56 72 C56 56 80 56 80 72Z"/>`,
    starfarm: `
      <path fill="${C.dgreen}" d="M22 50 H78 C78 68 66 78 50 78 C34 78 22 68 22 50Z"/>
      ${[[34,46],[42,42],[50,45],[58,41],[66,46],[46,38],[56,36]].map(([x,y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.6" fill="${C.cream}" transform="rotate(-20 ${x} ${y})"/>`).join('')}
      <path fill="${C.yellow}" d="${burstPath(30, 24, 9, 4, 5)}"/>
      <path fill="${C.pink}" d="${burstPath(70, 22, 7, 3, 5)}"/>
      <circle cx="52" cy="20" r="2.5" fill="${C.orange}"/>`,
    grain: `
      <path d="M38 80 C40 60 42 42 40 24" fill="none" stroke="${C.dgreen}" stroke-width="3"/>
      ${[[40,22],[36,30],[44,30],[35,38],[45,38]].map(([x,y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3.4" fill="${C.red}"/>`).join('')}
      <path fill="${C.lime}" d="M40 60 C30 56 24 50 22 44 C30 46 36 52 40 60Z"/>
      <path fill="${C.cream}" stroke="${C.black}" stroke-width="2.5" d="M56 40 H76 L74 76 C74 79 72 80 70 80 H62 C60 80 58 79 58 76Z"/>
      <path fill="${C.orange}" d="M57.5 56 H74.5 L74 76 C74 79 72 80 70 80 H62 C60 80 58 79 58 76Z"/>`,
    book: `
      <path fill="${C.blue}" d="M20 40 C32 34 42 36 50 42 V78 C42 72 32 70 20 76Z"/>
      <path fill="${C.cream}" stroke="${C.black}" stroke-width="2" d="M50 42 C58 36 68 34 80 40 V76 C68 70 58 72 50 78Z"/>
      <path d="M57 48 H73 M57 55 H73 M57 62 H70" stroke="${C.black}" stroke-width="2"/>
      <path fill="${C.orange}" d="M50 34 C44 26 48 18 52 12 C53 20 60 22 58 30 C57 34 54 36 50 34Z"/>
      <path fill="${C.yellow}" d="M50 33 C48 28 50 24 52 21 C53 26 56 28 54 31 C53 33 52 34 50 33Z"/>`,
    pot: `
      <path fill="${C.blue}" d="M22 46 H78 V64 C78 74 70 80 60 80 H40 C30 80 22 74 22 64Z"/>
      <rect x="18" y="42" width="64" height="8" rx="4" fill="${C.black}"/>
      <path d="M14 56 H22 M78 56 H86" stroke="${C.black}" stroke-width="5" stroke-linecap="round"/>
      <path d="M38 34 C34 28 42 24 38 16 M50 34 C46 28 54 24 50 16 M62 34 C58 28 66 24 62 16" fill="none" stroke="${C.pink}" stroke-width="3" stroke-linecap="round"/>`,
    mystery: `
      <path fill="${C.black}" d="M20 48 H80 C80 68 66 80 50 80 C34 80 20 68 20 48Z"/>
      <path fill="${C.pink}" d="${burstPath(50, 34, 16, 9, 10)}"/>
      <text x="50" y="40" text-anchor="middle" font-size="18" font-weight="900" fill="${C.cream}" font-family="sans-serif">?</text>`
  };

  function plate(npc, opts = {}) {
    const { hidden = false, star = false, cls = '' } = opts;
    const inner = hidden
      ? `<text x="50" y="60" text-anchor="middle" font-size="30" font-weight="900" fill="#d9cfb3" font-family="sans-serif">?</text>`
      : `<g filter="url(#rough)">${dishArt[npc.art] || ''}</g>`;
    const s = star ? `<g transform="translate(70 4) scale(.3)" filter="url(#rough)"><path fill="${C.pink}" d="${burstPath(50, 50, 48, 28, 12)}"/><text x="50" y="62" text-anchor="middle" font-size="34" font-weight="900" fill="#fff" font-family="sans-serif">招</text></g>` : '';
    return wrap('0 0 100 100',
      `<circle cx="50" cy="52" r="47" fill="rgba(0,0,0,.18)"/>
       <circle cx="50" cy="50" r="47" fill="${C.cream}" stroke="${hidden ? '#e8dcc0' : C.black}" stroke-width="2.5" ${hidden ? 'stroke-dasharray="6 5"' : ''}/>
       <circle cx="50" cy="50" r="40" fill="none" stroke="#e8dcc0" stroke-width="1.5"/>
       ${inner}${s}`, 'plate ' + cls);
  }

  // 辦桌紅色圓桌：dishes = [{npc, hidden, star, own}]
  function table(dishes, opts = {}) {
    const size = opts.size || 320;
    const n = dishes.length;
    const plates = dishes.map((d, i) => {
      const a = (Math.PI * 2 * i) / n - Math.PI / 2;
      const r = 33;
      const x = 50 + r * Math.cos(a), y = 50 + r * Math.sin(a);
      const label = d.hidden ? '' : `<span class="plate-label">${d.npc.dish}</span>`;
      const badge = d.badge ? `<span class="seat-badge">${d.badge}</span>` : '';
      return `<div class="seat ${d.hidden ? 'empty' : 'served'} ${d.fresh ? 'fresh' : ''}" style="left:${x}%;top:${y}%;width:${Math.min(24, 180 / n).toFixed(1)}%">
        ${plate(d.npc, { hidden: d.hidden, star: d.star })}${badge}${label}</div>`;
    }).join('');
    return `<div class="banquet" style="--size:${size}px">
      <div class="tablecloth"></div>
      <div class="lazy">${opts.center || ''}</div>
      ${plates}
    </div>`;
  }

  window.ART = { C, defs, leaf, burst, bird, zigzag, dash, arc, plate, table, burstPath };
})();
