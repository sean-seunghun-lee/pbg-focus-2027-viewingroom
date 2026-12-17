(async function () {
  const app = document.getElementById('app');
  const data = await (await fetch('data.json?v=20261217a')).json();
  const X = data.exhibition;
  const artistBy = Object.fromEntries(data.artists.map(a => [a.slug, a]));
  const workBy = Object.fromEntries(data.works.map(w => [w.id, w]));
  const INQUIRY = 'shlee@printbakery.com';
  const FACTSHEET = 'https://pbg-focus-2027-factsheet.vercel.app';
  const SMS = '+821050138072', SMS_LABEL = '+82 10-5013-8072';
  // sms: link — iOS joins the body with '&', Android with '?'
  const sms = text => `sms:${SMS}${/iP(hone|ad|od)/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(text)}`;
  const period = `${X.dates}${X.closed ? ` (${X.closed})` : ''}`;
  const contact = document.getElementById('contact');
  if (contact) contact.innerHTML = `문의 <a href="mailto:${INQUIRY}">${INQUIRY}</a> · 문자(SMS) <a href="${sms('[Focus 2027] 문의')}">${SMS_LABEL}</a>`;
  // prices are shown (KRW, as in the factsheet); set to false to hide them everywhere
  const SHOW_PRICES = true;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const paras = t => (Array.isArray(t) ? t : String(t || '').split(/\n+/)).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
  const links = a => [
    a.instagram && `<a href="https://www.instagram.com/${esc(a.instagram)}/" target="_blank" rel="noopener">@${esc(a.instagram)}</a>`,
    a.youtube && `<a href="${esc(a.youtube)}" target="_blank" rel="noopener">YouTube Shorts</a>`].filter(Boolean).join(' · ');
  const bline = a => `b. ${esc(a.born)}${links(a) ? ' · ' + links(a) : ''}`;
  const state = { artist: 'all' };

  function card(w) {
    const a = artistBy[w.artist];
    return `<a class="card" href="#/work/${w.id}">
      <div class="ph"><img src="${w.image.thumb}" alt="${esc(w.title)}" loading="lazy"></div>
      <div class="meta"><div class="a">${esc(a.name)} ${esc(a.nameEn)}</div>
        <div class="t">${esc(w.title)}, <span style="font-style:normal">${esc(w.year)}</span></div>
        ${w.sold ? `<div class="p sold">SOLD</div>` : SHOW_PRICES && w.price ? `<div class="p">KRW ${esc(w.price)}</div>` : ''}</div></a>`;
  }

  function worksBlock() {
    const list = data.works.filter(w => state.artist === 'all' || w.artist === state.artist);
    const chips = [`<button class="chip ${state.artist === 'all' ? 'on' : ''}" data-artist="all">전체</button>`]
      .concat(data.artists.map(a => `<button class="chip ${state.artist === a.slug ? 'on' : ''}" data-artist="${a.slug}">${esc(a.name)}</button>`)).join('');
    return `<div class="sec-h"><h2>작품</h2><span class="count">${list.length} / ${data.works.length}점</span></div>
      <div class="controls"><div class="chips">${chips}</div></div>
      <div class="grid">${list.map(card).join('')}</div>`;
  }
  function bindChips(render) {
    app.querySelectorAll('[data-artist]').forEach(b => b.onclick = () => { state.artist = b.dataset.artist; const y = scrollY; render(); scrollTo(0, y); });
  }

  function viewHome() {
    app.innerHTML = `
      <section class="exh">
        <div class="poster" id="poster"><img src="${data.cover.src}" width="${data.cover.w}" height="${data.cover.h}" alt="${esc(X.title)}"></div>
        <div>
          <div class="kicker">PBG Online Viewing Room</div>
          <h1>${esc(X.title)}</h1>
          <div class="when">${esc(period)} · ${esc(X.venue)}</div>
          <div class="when" style="color:var(--muted)">${data.artists.map(a => esc(a.name)).join(' · ')}</div>
          <div class="txt">${paras(X.text)}</div>
          <div class="actions"><a class="btn" href="#/works">작품 보기</a><a class="btn ghost" href="#/artists">작가 소개</a></div>
        </div>
      </section>
      ${worksBlock()}`;
    bindChips(viewHome);
    app.querySelector('#poster').onclick = () => openLb([data.cover], 0);
  }

  function viewWorks() { app.innerHTML = worksBlock(); bindChips(viewWorks); }

  function viewArtists() {
    app.innerHTML = `<div class="sec-h"><h2>작가</h2><span class="count">${data.artists.length}인</span></div>
      <div class="artists">${data.artists.map(a => `
        <a class="acard" href="#/artist/${a.slug}">
          <div class="ph"><img src="${a.portrait.src}" alt="${esc(a.name)}" loading="lazy"></div>
          <div class="n">${esc(a.name)} ${esc(a.nameEn)}</div>
          <div class="s">b. ${esc(a.born)} · 출품작 ${a.works.length}점</div></a>`).join('')}</div>`;
  }

  function viewArtist(slug) {
    const a = artistBy[slug];
    if (!a) return notFound();
    const i = data.artists.indexOf(a), n = data.artists.length;
    const prev = data.artists[(i - 1 + n) % n], next = data.artists[(i + 1) % n];
    app.innerHTML = `<a class="back" href="#/artists">← 전체 작가</a>
      <section class="artist-head">
        <div class="por"><img src="${a.portrait.src}" alt="${esc(a.name)}"></div>
        <div><h1>${esc(a.name)}</h1><div class="cn">${esc(a.nameEn)}</div>
          <div class="bl">${bline(a)}</div>
          <div class="intro">${paras(a.intro)}</div></div>
      </section>
      <div class="sec-h"><h2>출품작</h2><span class="count">${a.works.length}점</span></div>
      <div class="grid">${a.works.map(id => card(workBy[id])).join('')}</div>
      <div class="sec-h"><h2>약력</h2></div>
      <div class="cv">${a.cv.map((s, k) => `
        <details ${k < 3 ? 'open' : ''}><summary>${esc(s.heading)}</summary>
          <ul>${s.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>`).join('')}</div>
      <div class="pn"><a href="#/artist/${prev.slug}">← 이전 작가<b>${esc(prev.name)} ${esc(prev.nameEn)}</b></a>
        <a href="#/artist/${next.slug}" style="text-align:right">다음 작가 →<b>${esc(next.name)} ${esc(next.nameEn)}</b></a></div>`;
  }

  function viewWork(id) {
    const w = workBy[id];
    if (!w) return notFound();
    const a = artistBy[w.artist];
    const imgs = [w.image, ...w.extras];
    const i = data.works.indexOf(w), n = data.works.length;
    const prev = data.works[(i - 1 + n) % n], next = data.works[(i + 1) % n];
    const subject = encodeURIComponent(`[Focus 2027] 작품 문의: ${a.name} – ${w.title}`);
    const body = encodeURIComponent(`안녕하세요, PBG.\n\n아래 작품에 관심이 있어 문의드립니다.\n${a.name} (${a.nameEn}), ${w.title}, ${w.year}\n${w.medium}\n${w.dimensions}${SHOW_PRICES && w.price ? `\nKRW ${w.price}` : ''}\n\n성함:\n연락처:\n`);
    const rows = [['제작연도', w.year], ['재료', w.medium], ['규격', w.dimensions], ['비고', w.note]]
      .filter(r => r[1]).map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('');
    app.innerHTML = `<a class="back" href="#/works">← 전체 작품</a>
      <section class="work">
        <div><div class="stage" id="stage"><img src="${w.image.src}" alt="${esc(w.title)}"></div>
          ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((im, k) => `<button data-k="${k}" class="${k ? '' : 'on'}"><img src="${im.thumb || im.src}" alt=""></button>`).join('')}</div>` : ''}</div>
        <div class="info">
          <h1><a href="#/artist/${a.slug}" style="text-decoration:none">${esc(a.name)}</a></h1>
          <div class="cn">${esc(a.nameEn)}</div>
          <div class="bl">${bline(a)}</div>
          <h2>${esc(w.title)}</h2>
          <dl>${rows}</dl>
          ${w.sold ? `<div class="price"><div class="krw sold">SOLD</div></div>` : SHOW_PRICES && w.price ? `<div class="price"><div class="krw">KRW ${esc(w.price)}</div></div>` : ''}
          <div class="actions">
            <a class="btn" href="mailto:${INQUIRY}?subject=${subject}&body=${body}">이메일 문의</a>
            <a class="btn ghost" href="${sms(`[Focus 2027] 작품 문의: ${a.name}, ${w.title} (${w.year})${SHOW_PRICES && w.price ? `, KRW ${w.price}` : ''}`)}">문자(SMS) 문의</a>
            <a class="btn ghost" href="#/artist/${a.slug}">작가 소개</a>
          </div>
        </div>
      </section>
      <div class="pn"><a href="#/work/${prev.id}">← 이전<b>${esc(artistBy[prev.artist].name)}, ${esc(prev.title)}</b></a>
        <a href="#/work/${next.id}" style="text-align:right">다음 →<b>${esc(artistBy[next.artist].name)}, ${esc(next.title)}</b></a></div>`;
    let cur = 0;
    const stageImg = app.querySelector('#stage img');
    const show = k => { cur = k; stageImg.src = imgs[k].src; app.querySelectorAll('.thumbs button').forEach(b => b.classList.toggle('on', +b.dataset.k === k)); };
    app.querySelectorAll('.thumbs button').forEach(b => b.onclick = () => show(+b.dataset.k));
    app.querySelector('#stage').onclick = () => openLb(imgs, cur);
  }

  function viewInfo() {
    app.innerHTML = `<div class="fairbox"><h2>${esc(X.title)}</h2>
        <p>${esc(period)} · ${esc(X.venue)}<br>${esc(X.address)} · ${esc(X.hours)}</p>
        <div class="actions"><a class="btn" href="${FACTSHEET}" target="_blank" rel="noopener">팩트시트 보기 (PDF)</a>
          <a class="btn ghost" href="mailto:${INQUIRY}?subject=${encodeURIComponent('[Focus 2027] 문의')}">이메일 ${INQUIRY}</a>
          <a class="btn ghost" href="${sms('[Focus 2027] 문의')}">문자(SMS) ${SMS_LABEL}</a></div></div>
      <div class="sec-h"><h2>Gallery Information</h2></div>
      <div class="locs">${data.gallery.map(g => `<div><h3>${esc(g.name)}</h3><p>${g.lines.map(l =>
        /@/.test(l) && !/\s/.test(l) ? `<a href="mailto:${esc(l)}">${esc(l)}</a>` : esc(l)).join('<br>')}</p></div>`).join('')}</div>`;
  }

  function notFound() { app.innerHTML = `<p class="empty">페이지를 찾을 수 없습니다. <a href="#/">전시 홈으로</a></p>`; }

  // lightbox
  const lb = document.getElementById('lightbox'), lbImg = lb.querySelector('img');
  let lbList = [], lbI = 0;
  const lbShow = () => { lbImg.src = lbList[lbI].src; lb.querySelector('.lb-prev').hidden = lb.querySelector('.lb-next').hidden = lbList.length < 2; };
  function openLb(list, i) { lbList = list; lbI = i; lbShow(); lb.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ''; }
  lb.querySelector('.lb-x').onclick = closeLb;
  lb.onclick = e => { if (e.target === lb) closeLb(); };
  lb.querySelector('.lb-prev').onclick = () => { lbI = (lbI - 1 + lbList.length) % lbList.length; lbShow(); };
  lb.querySelector('.lb-next').onclick = () => { lbI = (lbI + 1) % lbList.length; lbShow(); };
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') lb.querySelector('.lb-prev').click();
    if (e.key === 'ArrowRight') lb.querySelector('.lb-next').click();
  });

  function route() {
    const [, page, arg] = (location.hash || '#/').split('/');
    const nav = page === 'artists' || page === 'artist' ? 'artists' : page === 'works' || page === 'work' ? 'works' : page === 'info' ? 'info' : 'home';
    document.querySelectorAll('[data-nav]').forEach(x => x.classList.toggle('on', x.dataset.nav === nav));
    let title = X.title;
    if (page === 'work') { viewWork(arg); const w = workBy[arg]; if (w) title = `${artistBy[w.artist].name}, ${w.title} | ${X.title}`; }
    else if (page === 'artist') { viewArtist(arg); const a = artistBy[arg]; if (a) title = `${a.name} ${a.nameEn} | ${X.title}`; }
    else if (page === 'artists') viewArtists();
    else if (page === 'works') viewWorks();
    else if (page === 'info') viewInfo();
    else viewHome();
    if (page) scrollTo(0, 0);
    document.title = `${title} | PBG`;
  }
  addEventListener('hashchange', route);
  route();
})();
