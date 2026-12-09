/* ==========================================================
   Plano de Metas — app (sem dependências)
   ========================================================== */
(() => {
  "use strict";

  const KEY = "gabi-plano-metas-v1";
  const app = document.getElementById("app");
  const NOW = new Date();
  const YEAR = NOW.getFullYear();

  /* ---------- estado ---------- */
  const clone = (o) => JSON.parse(JSON.stringify(o));
  let state = load();

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && Array.isArray(saved.sections)) return mergeSchema(saved);
    } catch (e) { /* ignora */ }
    return clone(SEED);
  }
  // mantém estrutura (campos, títulos) do SEED e os dados (rows) salvos
  function mergeSchema(saved) {
    const out = clone(SEED);
    out.sections.forEach((sec) => {
      const s = saved.sections.find((x) => x.id === sec.id);
      if (s && Array.isArray(s.rows)) sec.rows = s.rows;
    });
    // preenche o LinkedIn da Cida em dados salvos antes de o campo existir
    const cida = (out.sections.find((s) => s.id === "conselho")?.rows || []).find((r) => /cida terci/i.test(r.nome || ""));
    if (cida && !cida.linkedin) cida.linkedin = "https://www.linkedin.com/in/cida-terci";
    out.agenda = Array.isArray(saved.agenda) ? saved.agenda : clone(SEED.agenda);
    out.updatedAt = saved.updatedAt;
    return out;
  }
  function save() {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(KEY, JSON.stringify(state));
    localStorage.setItem(PENDING_KEY, "1");
    schedulePush();
  }

  /* ---------- salvamento online (arquivo dados.json no GitHub, branch "dados") ----------
     Qualquer navegador LÊ os dados (repo público). Para GRAVAR, o navegador precisa
     de um token do GitHub (colado uma vez em "Conectar salvamento online"). */
  const SYNC = { repo: "gabizrm-prog/plano-de-metas", branch: "dados", file: "dados.json" };
  const TOKEN_KEY = "gabi-plano-metas-token";
  const PENDING_KEY = "gabi-plano-metas-pendente";
  const API = `https://api.github.com/repos/${SYNC.repo}/contents/${SYNC.file}`;
  let remoteSha = null, pushTimer = null, pushing = false, pushAgain = false;
  const token = () => localStorage.getItem(TOKEN_KEY) || "";
  const pending = () => localStorage.getItem(PENDING_KEY) === "1";
  const stamp = (s) => (s && s.updatedAt ? Date.parse(s.updatedAt) || 0 : 0);
  const ghHeaders = () => {
    const h = { Accept: "application/vnd.github+json" };
    if (token()) h.Authorization = `Bearer ${token()}`;
    return h;
  };
  const b64encode = (str) => {
    let bin = "";
    new TextEncoder().encode(str).forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  };
  const b64decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

  async function fetchRemote() {
    const r = await fetch(`${API}?ref=${SYNC.branch}&t=${Date.now()}`, { headers: ghHeaders(), cache: "no-store" });
    if (r.status === 404) { remoteSha = null; return null; }
    if (r.status === 401) { const e = new Error("auth"); e.auth = true; throw e; }
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    remoteSha = j.sha;
    return JSON.parse(b64decode(j.content));
  }

  // busca a versão online; se for mais nova que a deste navegador, passa a usar ela
  async function pull() {
    if (token() && pending()) return push(); // alterações daqui ainda não enviadas
    setSync("loading");
    try {
      const remote = await fetchRemote();
      if (remote && Array.isArray(remote.sections) && stamp(remote) > stamp(state)) {
        state = mergeSchema(remote);
        localStorage.setItem(KEY, JSON.stringify(state));
        if (!document.getElementById("modal").open) rerender();
      } else if (token() && (!remote || stamp(state) > stamp(remote))) {
        return push();
      }
      setSync(token() ? "ok" : "read");
    } catch (e) { setSync(e.auth ? "auth" : "off"); }
  }

  function schedulePush(delay = 1200) {
    if (!token()) { setSync("local"); return; }
    setSync("saving");
    clearTimeout(pushTimer);
    pushTimer = setTimeout(push, delay);
  }

  async function push() {
    if (!token()) return;
    if (pushing) { pushAgain = true; return; }
    pushing = true;
    setSync("saving");
    try {
      await fetchRemote(); // pega o sha atual do arquivo
      const body = {
        message: `dados: ${new Date().toLocaleString("pt-BR")}`,
        content: b64encode(JSON.stringify(state, null, 1)),
        branch: SYNC.branch,
      };
      if (remoteSha) body.sha = remoteSha;
      const r = await fetch(API, { method: "PUT", headers: { ...ghHeaders(), "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if ([401, 403, 404].includes(r.status)) { setSync("auth"); return; }
      if (r.status === 409 || r.status === 422) { pushAgain = true; return; } // sha mudou no meio: tenta de novo
      if (!r.ok) throw new Error(String(r.status));
      remoteSha = (await r.json()).content.sha;
      localStorage.removeItem(PENDING_KEY);
      setSync("ok");
    } catch (e) {
      setSync(e.auth ? "auth" : "error");
    } finally {
      pushing = false;
      if (pushAgain) { pushAgain = false; schedulePush(800); }
    }
  }

  function setSync(kind) {
    const note = document.getElementById("syncNote");
    const btn = document.getElementById("btnSync");
    if (!note || !btn) return;
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const msgs = {
      loading: "Buscando dados online…",
      saving: "Salvando online…",
      ok: `☁ Salvo online · ${hora} — aparece em qualquer navegador.`,
      read: "☁ Mostrando os dados online. Para editar daqui e salvar online, conecte este navegador.",
      local: "⚠ Alteração salva só neste navegador. Conecte o salvamento online para aparecer nos outros.",
      auth: "⚠ Token inválido ou sem permissão de escrita. Conecte de novo.",
      off: "⚠ Sem conexão com os dados online — usando o que está salvo neste navegador.",
      error: "⚠ Não deu para salvar online agora. Vou tentar de novo na próxima alteração.",
    };
    note.textContent = msgs[kind] || "";
    btn.textContent = token() ? "Desconectar este navegador" : "Conectar salvamento online";
  }

  function wireSync() {
    document.getElementById("btnSync").addEventListener("click", () => {
      if (token()) {
        localStorage.removeItem(TOKEN_KEY);
        setSync("read");
        toast("Navegador desconectado (os dados online continuam lá)");
        return;
      }
      const t = (prompt("Cole aqui o token do GitHub (só precisa fazer isso uma vez em cada navegador):") || "").trim();
      if (!t) return;
      localStorage.setItem(TOKEN_KEY, t);
      toast("Conectado ✓");
      pull();
    });
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !pushing) pull(); });
    addEventListener("online", () => pull());
    pull();
  }

  /* ---------- utilidades ---------- */
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sec = (id) => state.sections.find((s) => s.id === id);
  const titleField = (s) => s.fields.find((f) => f.title) || s.fields[0];
  const isEmpty = (v) => v === undefined || v === null || String(v).trim() === "";
  const brl = (n) => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

  function yearOf(row) {
    const txt = [row.prazo, row.data, row.quando, row.ano, row.conclusao].filter(Boolean).join(" ");
    const m = txt.match(/20\d\d/g);
    return m ? Math.min(...m.map(Number)) : null;
  }
  function fillRatio(s) {
    const cells = s.rows.length * s.fields.length;
    if (!cells) return 0;
    let n = 0;
    s.rows.forEach((r) => s.fields.forEach((f) => { if (!isEmpty(r[f.key])) n++; }));
    return n / cells;
  }
  function progress(s) {
    if (s.hasStatus) {
      const active = s.rows.filter((r) => r.status !== "paused");
      if (!active.length) return { pct: 0, label: "sem metas ainda" };
      const done = active.filter((r) => r.status === "done").length;
      return { pct: done / active.length, label: `${done} de ${active.length} concluídas` };
    }
    if (s.layout === "dash") {
      const withMeta = s.rows.filter((r) => Number(r.meta) > 0);
      if (!withMeta.length) return { pct: 0, label: "defina as metas do ano" };
      const avg = withMeta.reduce((a, r) => a + Math.min(1, (Number(r.resultado) || 0) / Number(r.meta)), 0) / withMeta.length;
      return { pct: avg, label: `${Math.round(avg * 100)}% das metas anuais` };
    }
    if (!s.rows.length) return { pct: 0, label: "vazia — comece aqui" };
    const f = fillRatio(s);
    return { pct: f, label: `${Math.round(f * 100)}% preenchida` };
  }
  function allGoals() {
    const list = [];
    state.sections.filter((s) => s.hasStatus).forEach((s) => s.rows.forEach((r, i) => list.push({ s, r, i })));
    return list;
  }
  function statusChip(s, i, r) {
    const st = STATUS[r.status] || STATUS.todo;
    return `<button class="st ${st.cls}" data-cycle="${s.id}:${i}" title="Clique para mudar o status">${st.label}</button>`;
  }
  const bar = (pct, cls = "") => `<span class="bar ${cls}"><span style="width:${Math.round(pct * 100)}%"></span></span>`;

  function sectionHead(s) {
    return `
      <section class="page-head paper">
        <div class="pattern pattern--corner" aria-hidden="true"></div>
        <div class="container">
          <a href="#/todas" class="back hand">← todas as abas</a>
          <h1 class="stack-title stack-title--md">
            <span class="tag-box">${String(s.num).padStart(2, "0")}. ${esc(s.icon)}</span>
            <span class="tag-box tag-box--offset tag-box--lilac">${esc(s.title)}</span>
          </h1>
          <p class="kicker hand">${esc(s.kicker)}</p>
          <div class="page-head__progress">${bar(progress(s).pct, "bar--light")}<span class="hand">${esc(progress(s).label)}</span></div>
        </div>
      </section>`;
  }

  /* ---------- painel ---------- */
  function renderHome() {
    const goals = allGoals().filter((g) => g.r.status !== "paused");
    const done = goals.filter((g) => g.r.status === "done").length;
    const doing = goals.filter((g) => g.r.status === "doing").length;
    const pct = goals.length ? done / goals.length : 0;
    const filledTabs = state.sections.filter((s) => fillRatio(s) > 0).length;

    const career = sec("carreira").rows;
    const years = [];
    for (let y = 2026; y <= 2032; y++) years.push(y);
    const start = new Date(2026, 0, 1), end = new Date(2032, 11, 31);
    const nowPct = Math.max(0, Math.min(1, (NOW - start) / (end - start)));

    const focus = allGoals().filter((g) => g.r.status === "doing");
    const upcoming = allGoals()
      .filter((g) => g.r.status !== "done" && g.r.status !== "paused" && g.r.status !== "doing")
      .map((g) => ({ ...g, y: yearOf(g.r) }))
      .filter((g) => g.y && g.y <= YEAR + 1)
      .sort((a, b) => a.y - b.y);

    const goalItem = (g, extra = "") => `
      <li><a href="#/s/${g.s.id}" class="goal">
        <span class="goal__icon">${esc(g.s.icon)}</span>
        <span class="goal__text"><strong>${esc(g.r[titleField(g.s).key] || "(sem título)")}</strong><small>${esc(g.s.title)}${extra}</small></span>
      </a></li>`;

    app.innerHTML = `
      <section class="hero paper" id="inicio">
        <div class="pattern pattern--hero" aria-hidden="true"></div>
        <svg class="squiggle squiggle--hero" viewBox="0 0 400 120" aria-hidden="true"><path d="M5 80c40-60 70 30 110-10s60-50 100 0 70 40 100-20 60-30 80 10"/></svg>
        <div class="container hero__grid">
          <div>
            <p class="hero__hello hand">oi, ${esc(state.owner.split(" ")[0])} ✦ bora pra cima</p>
            <h1 class="stack-title">
              <span class="tag-box">Meu plano</span>
              <span class="tag-box tag-box--offset tag-box--lilac">2026—2031</span>
            </h1>
            <p class="hero__desc">As 13 abas do meu Plano de Desenvolvimento num lugar só. Atualize o status de cada meta, preencha o que falta e acompanhe a evolução.</p>
            <div class="hero__actions">
              <a href="#/todas" class="btn btn--cream">Ver todas as abas →</a>
              <a href="#/s/revisao" class="btn btn--ghost">Revisão semestral</a>
            </div>
          </div>
          <div class="hero__visual">
            <div class="ring" style="--p:${pct}">
              <div class="ring__inner">
                <span class="ring__num">${Math.round(pct * 100)}%</span>
                <span class="hand">das metas concluídas</span>
              </div>
            </div>
            <div class="float-card float-card--1"><span class="float-card__icon">🔥</span><span><strong>${doing} em andamento</strong><small>foco de agora</small></span></div>
            <div class="float-card float-card--2"><span class="float-card__icon">🎯</span><span><strong>${goals.length} metas ativas</strong><small>${done} já concluídas</small></span></div>
          </div>
        </div>
      </section>

      <section class="section paper paper--cream">
        <div class="tear--top" aria-hidden="true"></div>
        <div class="container">
          <ul class="stats-row">
            <li><span class="stats__num">${goals.length}</span><span>metas ativas</span></li>
            <li><span class="stats__num">${doing}</span><span>em andamento</span></li>
            <li><span class="stats__num">${done}</span><span>concluídas</span></li>
            <li><span class="stats__num">${filledTabs}/13</span><span>abas com conteúdo</span></li>
          </ul>

          ${todayPanel()}

          <h2 class="stack-title stack-title--sm"><span class="tag-box tag-box--pink">A jornada</span></h2>
          <div class="track">
            <div class="track__line"><span style="width:${nowPct * 100}%"></span></div>
            <span class="track__now hand" style="left:${nowPct * 100}%">você está aqui</span>
            <ol class="track__years">
              ${years.map((y) => {
                const c = career.find((r) => String(r.ano) === String(y));
                const cls = y < YEAR ? "is-past" : y === YEAR ? "is-now" : "";
                return `<li class="${cls}"><strong>${y}</strong><small>${esc(c ? c.cargo : y === 2026 ? "Estágio" : "")}</small></li>`;
              }).join("")}
            </ol>
          </div>

          <div class="home-cols">
            <div class="panel">
              <h3 class="panel__title">🔥 Foco agora</h3>
              ${focus.length ? `<ul class="goals">${focus.map((g) => goalItem(g)).join("")}</ul>` : `<p class="empty">Nenhuma meta em andamento. Mude o status de uma meta para “em andamento”.</p>`}
            </div>
            <div class="panel panel--lilac">
              <h3 class="panel__title">⏳ Prazo até ${YEAR + 1}</h3>
              ${upcoming.length ? `<ul class="goals">${upcoming.map((g) => goalItem(g, ` · ${g.y}`)).join("")}</ul>` : `<p class="empty">Nada pendente com prazo próximo.</p>`}
            </div>
          </div>
        </div>
      </section>

      ${renderIndex(true)}`;
  }

  function renderIndex(embedded) {
    const cards = state.sections.map((s) => {
      const p = progress(s);
      return `
        <a href="#/s/${s.id}" class="tab-card">
          <span class="tab-card__num hand">${String(s.num).padStart(2, "0")}</span>
          <span class="tab-card__icon">${esc(s.icon)}</span>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.kicker)}</p>
          ${bar(p.pct)}
          <small class="hand">${esc(p.label)}</small>
        </a>`;
    }).join("");
    return `
      <section class="section paper ${embedded ? "paper--deep" : ""}">
        <div class="tear--top" aria-hidden="true"></div>
        <div class="pattern pattern--side" aria-hidden="true"></div>
        <div class="container">
          <div class="section__head">
            <h2 class="stack-title stack-title--md"><span class="tag-box">As 13 abas</span><span class="tag-box tag-box--offset tag-box--lilac">do plano</span></h2>
            <p class="kicker hand">uma para cada meta da planilha</p>
          </div>
          <div class="tab-grid">${cards}</div>
        </div>
      </section>`;
  }

  /* ---------- layouts das abas ---------- */
  const addBtn = (s, label = "Adicionar") => `<button class="add-card" data-add="${s.id}"><span>＋</span>${esc(label)}</button>`;
  const fieldList = (s, r, skip) => s.fields
    .filter((f) => !skip.includes(f.key) && !isEmpty(r[f.key]))
    .map((f) => {
      const v = String(r[f.key]);
      const dd = f.type === "url" && /^https?:\/\//i.test(v)
        ? `<a href="${esc(v)}" target="_blank" rel="noopener">Ver perfil ↗</a>`
        : esc(v);
      return `<div class="kv"><dt>${esc(f.label)}</dt><dd>${dd}</dd></div>`;
    }).join("");

  const LAYOUTS = {
    qa(s) {
      const [q, a, ...rest] = s.fields;
      return `<div class="qa">${s.rows.map((r, i) => `
        <article class="qa__item" data-edit="${s.id}:${i}" tabindex="0">
          <h3>${esc(r[q.key])}</h3>
          ${isEmpty(r[a.key]) ? `<p class="qa__answer qa__answer--empty hand">toque para responder ✎</p>` : `<p class="qa__answer hand">${esc(r[a.key])}</p>`}
          ${rest.length ? `<dl class="kvs">${fieldList(s, r, [q.key, a.key])}</dl>` : ""}
        </article>`).join("")}
        ${addBtn(s, "Nova pergunta")}</div>`;
    },
    timeline(s) {
      return `<div class="timeline">${s.rows.map((r, i) => `
        <article class="tl" data-edit="${s.id}:${i}" tabindex="0">
          <span class="tl__dot ${r.status === "doing" ? "tl__dot--live" : ""} ${r.status === "done" ? "tl__dot--done" : ""}"></span>
          <div class="tl__top"><span class="tl__date hand">${esc(r.ano)}</span>${statusChip(s, i, r)}</div>
          <h3>${esc(r.cargo)}</h3>
          ${fieldList(s, r, ["ano", "cargo"]) ? `<dl class="kvs">${fieldList(s, r, ["ano", "cargo"])}</dl>` : `<p class="empty">Ainda sem objetivos — clique para planejar este ano.</p>`}
        </article>`).join("")}
        ${addBtn(s, "Novo degrau")}</div>`;
    },
    skills(s) {
      const avgNow = s.rows.reduce((a, r) => a + Number(r.atual || 0), 0) / (s.rows.length || 1);
      const avgGoal = s.rows.reduce((a, r) => a + Number(r.desejado || 0), 0) / (s.rows.length || 1);
      return `
        <div class="legend"><span><i class="dot dot--now"></i>nível atual</span><span><i class="dot dot--goal"></i>onde quero chegar</span>
          <span class="legend__avg hand">média: ${avgNow.toFixed(1)} → ${avgGoal.toFixed(1)}</span></div>
        <div class="cards">${s.rows.map((r, i) => {
          const now = Number(r.atual || 0), goal = Number(r.desejado || 0);
          const dots = [1, 2, 3, 4, 5].map((n) => `<span class="lvl ${n <= now ? "lvl--now" : n <= goal ? "lvl--goal" : ""}"></span>`).join("");
          return `
          <article class="note" data-edit="${s.id}:${i}" tabindex="0">
            <div class="note__top">${statusChip(s, i, r)}${r.prazo ? `<span class="hand note__when">até ${esc(r.prazo)}</span>` : ""}</div>
            <h3>${esc(r.competencia)}</h3>
            <div class="levels">
              <button class="lvl-btn" data-lvl="${s.id}:${i}:-1" aria-label="Diminuir nível atual">−</button>
              <div class="lvls" aria-label="Nível ${now} de 5, meta ${goal}">${dots}</div>
              <button class="lvl-btn" data-lvl="${s.id}:${i}:1" aria-label="Aumentar nível atual">+</button>
              <span class="hand levels__txt">${now} → ${goal}</span>
            </div>
            ${fieldList(s, r, ["competencia", "atual", "desejado", "prazo"]) ? `<dl class="kvs">${fieldList(s, r, ["competencia", "atual", "desejado", "prazo"])}</dl>` : ""}
          </article>`;
        }).join("")}
        ${addBtn(s, "Nova competência")}</div>`;
    },
    cards(s) {
      const tf = titleField(s);
      const badge = s.fields.find((f) => f.badge);
      const filters = s.hasStatus && s.rows.length ? `
        <div class="filters">${[["all", "todas"], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) =>
          `<button class="filter ${filter === k ? "is-active" : ""}" data-filter="${k}">${esc(l)}</button>`).join("")}</div>` : "";
      const rows = s.rows.map((r, i) => ({ r, i })).filter(({ r }) => !s.hasStatus || filter === "all" || (r.status || "todo") === filter);
      return `${filters}
        ${!s.rows.length ? `<p class="empty empty--big hand">Essa aba ainda está vazia na planilha. Que tal começar agora?</p>` : ""}
        <div class="cards">${rows.map(({ r, i }) => `
          <article class="note ${r.status === "done" ? "note--done" : ""} ${r.status === "paused" ? "note--paused" : ""}" data-edit="${s.id}:${i}" tabindex="0">
            <div class="note__top">${badge && r[badge.key] ? `<span class="badge">${esc(r[badge.key])}</span>` : ""}${s.hasStatus ? statusChip(s, i, r) : ""}</div>
            <h3>${esc(r[tf.key] || "(sem título)")}</h3>
            ${fieldList(s, r, [tf.key, badge ? badge.key : ""]) ? `<dl class="kvs">${fieldList(s, r, [tf.key, badge ? badge.key : ""])}</dl>` : `<p class="empty">Clique para detalhar.</p>`}
          </article>`).join("")}
        ${addBtn(s)}</div>`;
    },
    money(s) {
      const total = s.rows.reduce((a, r) => a + Number(r.valor || 0), 0);
      const saved = s.rows.reduce((a, r) => a + Number(r.guardado || 0), 0);
      return `
        <ul class="stats-row stats-row--light">
          <li><span class="stats__num">${brl(total)}</span><span>soma dos objetivos</span></li>
          <li><span class="stats__num">${brl(saved)}</span><span>já guardado</span></li>
          <li><span class="stats__num">${total ? Math.round((saved / total) * 100) : 0}%</span><span>do caminho</span></li>
        </ul>
        <div class="cards">${s.rows.map((r, i) => {
          const v = Number(r.valor || 0), g = Number(r.guardado || 0);
          return `
          <article class="note ${r.status === "done" ? "note--done" : ""}" data-edit="${s.id}:${i}" tabindex="0">
            <div class="note__top">${statusChip(s, i, r)}${r.prazo ? `<span class="hand note__when">${esc(r.prazo)}</span>` : ""}</div>
            <h3>${esc(r.objetivo)}</h3>
            ${v ? `${bar(Math.min(1, g / v))}<p class="money">${brl(g)} <small>de ${brl(v)}</small></p>` : `<p class="empty">Defina prazo e valor.</p>`}
          </article>`;
        }).join("")}
        ${addBtn(s, "Novo objetivo")}</div>`;
    },
    dash(s) {
      return `
        <p class="hand dash__year">metas de ${YEAR + (NOW.getMonth() >= 10 ? 1 : 0)} — clique num indicador para definir meta e resultado</p>
        <div class="dash">${s.rows.map((r, i) => {
          const m = Number(r.meta || 0), res = Number(r.resultado || 0);
          return `
          <article class="dash__item" data-edit="${s.id}:${i}" tabindex="0">
            <h3>${esc(r.indicador)}</h3>
            <p class="dash__nums"><span class="stats__num">${res}</span><span class="hand">/ ${m || "—"}</span></p>
            ${bar(m ? Math.min(1, res / m) : 0)}
            <div class="dash__step">
              <button class="lvl-btn" data-res="${s.id}:${i}:-1" aria-label="Diminuir resultado">−</button>
              <button class="lvl-btn" data-res="${s.id}:${i}:1" aria-label="Aumentar resultado">+</button>
            </div>
            ${r.ganho ? `<p class="dash__gain">${esc(r.ganho)}</p>` : ""}
          </article>`;
        }).join("")}
        ${addBtn(s, "Novo indicador")}</div>`;
    }
  };

  let filter = "all";
  function renderSection(id) {
    const s = sec(id);
    if (!s) return renderHome();
    app.innerHTML = `
      ${sectionHead(s)}
      <section class="section section--tight paper paper--cream">
        <div class="tear--top" aria-hidden="true"></div>
        <div class="container">${LAYOUTS[s.layout](s)}</div>
      </section>
      ${pager(s)}`;
  }
  function pager(s) {
    const i = state.sections.indexOf(s);
    const prev = state.sections[i - 1], next = state.sections[i + 1];
    return `
      <section class="pager paper paper--deep">
        <div class="tear--top" aria-hidden="true"></div>
        <div class="container pager__inner">
          ${prev ? `<a href="#/s/${prev.id}" class="btn btn--ghost">← ${esc(prev.title)}</a>` : "<span></span>"}
          ${next ? `<a href="#/s/${next.id}" class="btn btn--cream">${esc(next.title)} →</a>` : `<a href="#/" class="btn btn--cream">Voltar ao painel →</a>`}
        </div>
      </section>`;
  }

  /* ---------- roteamento ---------- */
  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const [a, b] = h.split("/");
    if (a === "s" && b) {
      if (route.last !== b) filter = "all";
      route.last = b;
      renderSection(b);
    } else if (a === "agenda") { route.last = "agenda"; renderAgenda(); }
    else if (a === "todas") { route.last = "todas"; app.innerHTML = renderIndex(false); }
    else { route.last = "home"; renderHome(); }
    document.querySelectorAll("[data-route]").forEach((el) => el.classList.toggle("is-active", el.dataset.route === (route.last || "home")));
    closeMenu();
  }
  function rerender() { const y = scrollY; route(); scrollTo(0, y); }
  window.addEventListener("hashchange", () => { route(); scrollTo(0, 0); });

  /* ---------- interações ---------- */
  const order = ["todo", "doing", "done", "paused"];
  app.addEventListener("click", (e) => {
    const ag = e.target.closest("[data-ag-toggle],[data-ag-edit],[data-ag-add],[data-ag-week],[data-ag-cat]");
    if (ag) return agendaClick(ag);
    if (e.target.closest("a[href]")) return; // links (ex.: LinkedIn) abrem sem abrir o editor
    const t = e.target.closest("[data-cycle],[data-lvl],[data-res],[data-filter],[data-add],[data-edit]");
    if (!t) return;
    if (t.dataset.cycle) {
      const [id, i] = t.dataset.cycle.split(":");
      const r = sec(id).rows[i];
      r.status = order[(order.indexOf(r.status || "todo") + 1) % order.length];
      save(); rerender(); toast(r.status === "done" ? "Meta concluída! 🎉" : `Status: ${STATUS[r.status].label}`);
    } else if (t.dataset.lvl) {
      const [id, i, d] = t.dataset.lvl.split(":");
      const r = sec(id).rows[i];
      r.atual = Math.max(0, Math.min(5, Number(r.atual || 0) + Number(d)));
      if (Number(r.desejado || 0) && r.atual >= Number(r.desejado) && r.status !== "done") { r.status = "done"; toast("Chegou no nível desejado! 🎉"); }
      save(); rerender();
    } else if (t.dataset.res) {
      const [id, i, d] = t.dataset.res.split(":");
      const r = sec(id).rows[i];
      r.resultado = Math.max(0, Number(r.resultado || 0) + Number(d));
      save(); rerender();
    } else if (t.dataset.filter) {
      filter = t.dataset.filter; rerender();
    } else if (t.dataset.add) {
      openModal(t.dataset.add, null);
    } else if (t.dataset.edit) {
      const [id, i] = t.dataset.edit.split(":");
      openModal(id, Number(i));
    }
  });
  app.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-edit],[data-ag-edit]")) { e.preventDefault(); e.target.click(); }
  });

  /* ---------- agenda ---------- */
  const CATS = {
    trabalho: { label: "trabalho", icon: "💼", cls: "cat--trabalho" },
    tarefa:   { label: "tarefa",   icon: "✅", cls: "cat--tarefa" },
    pessoal:  { label: "pessoal",  icon: "🌸", cls: "cat--pessoal" },
    estudo:   { label: "estudo",   icon: "📚", cls: "cat--estudo" }
  };
  const REPEAT = { none: "não repete", daily: "todo dia", weekdays: "dias úteis (seg–sex)", weekly: "toda semana" };
  const DOW = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const todayIso = () => iso(new Date());
  let weekOffset = 0;
  let agCat = "all";

  function occursOn(it, ds) {
    if (!it.date) return false;
    if (it.repeat === "none" || !it.repeat) return it.date === ds;
    if (ds < it.date) return false;
    if ((it.skip || []).includes(ds)) return false;
    const dow = parse(ds).getDay();
    if (it.repeat === "daily") return true;
    if (it.repeat === "weekdays") return dow >= 1 && dow <= 5;
    if (it.repeat === "weekly") return dow === parse(it.date).getDay();
    return false;
  }
  const isDone = (it, ds) => !!(it.done && it.done[ds]);
  function itemsOn(ds, cat = "all") {
    return state.agenda
      .filter((it) => occursOn(it, ds) && (cat === "all" || it.cat === cat))
      .sort((a, b) => (a.start || "99:99").localeCompare(b.start || "99:99"));
  }
  function agItem(it, ds, compact) {
    const c = CATS[it.cat] || CATS.tarefa;
    const done = isDone(it, ds);
    const time = it.start ? `${esc(it.start)}${it.end ? "–" + esc(it.end) : ""}` : "dia todo";
    return `
      <li class="ag ${c.cls} ${done ? "ag--done" : ""}">
        <button class="ag__check" data-ag-toggle="${esc(it.id)}|${ds}" aria-label="${done ? "Desmarcar" : "Marcar como feito"}">${done ? "✓" : ""}</button>
        <div class="ag__body" data-ag-edit="${esc(it.id)}|${ds}" tabindex="0">
          <span class="ag__time hand">${time}${it.repeat && it.repeat !== "none" ? ` <span title="repete">↻</span>` : ""}${!compact && it.notes ? ` <span title="tem observações">✎</span>` : ""}</span>
          <strong class="ag__title">${esc(it.title)}</strong>
          ${compact && it.notes ? `<small class="ag__notes">${esc(it.notes)}</small>` : ""}
        </div>
        ${compact ? `<span class="ag__cat" title="${c.label}">${c.icon}</span>` : ""}
      </li>`;
  }

  function todayPanel() {
    const ds = todayIso();
    const list = itemsOn(ds);
    const done = list.filter((it) => isDone(it, ds)).length;
    return `
      <div class="panel panel--today">
        <div class="panel__row">
          <h3 class="panel__title">📅 Hoje · ${DOW[NOW.getDay()]}, ${NOW.getDate()} ${MONTHS[NOW.getMonth()]}</h3>
          <a href="#/agenda" class="btn btn--line btn--tiny">Abrir agenda →</a>
        </div>
        ${list.length ? `${bar(done / list.length)}<p class="hand today__count">${done} de ${list.length} feitos</p><ul class="ag-list ag-list--today">${list.map((it) => agItem(it, ds, true)).join("")}</ul>`
          : `<p class="empty">Nada marcado para hoje. <button class="link" data-ag-add="${ds}">Adicionar compromisso</button></p>`}
      </div>`;
  }

  function renderAgenda() {
    const base = new Date(); base.setHours(0, 0, 0, 0);
    const monday = addDays(base, -((base.getDay() + 6) % 7) + weekOffset * 7);
    const days = [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(monday, n));
    const tIso = todayIso();
    const weekItems = days.flatMap((d) => itemsOn(iso(d), agCat).map((it) => ({ it, ds: iso(d) })));
    const weekDone = weekItems.filter(({ it, ds }) => isDone(it, ds)).length;
    const pending = weekItems.filter(({ it, ds }) => !isDone(it, ds) && ds < tIso);
    const first = days[0], last = days[6];
    const range = first.getMonth() === last.getMonth()
      ? `${first.getDate()}–${last.getDate()} ${MONTHS[last.getMonth()]}`
      : `${first.getDate()} ${MONTHS[first.getMonth()]} – ${last.getDate()} ${MONTHS[last.getMonth()]}`;

    app.innerHTML = `
      <section class="page-head paper">
        <div class="pattern pattern--corner" aria-hidden="true"></div>
        <div class="container">
          <a href="#/" class="back hand">← painel</a>
          <h1 class="stack-title stack-title--md">
            <span class="tag-box">📅 Minha</span>
            <span class="tag-box tag-box--offset tag-box--lilac">Agenda</span>
          </h1>
          <p class="kicker hand">compromissos do trabalho e tarefas do dia a dia</p>
          <div class="page-head__progress">${bar(weekItems.length ? weekDone / weekItems.length : 0, "bar--light")}<span class="hand">${weekDone} de ${weekItems.length} feitos nesta semana</span></div>
        </div>
      </section>
      <section class="section section--tight paper paper--cream">
        <div class="tear--top" aria-hidden="true"></div>
        <div class="container container--wide">
          <div class="ag-toolbar">
            <div class="ag-nav">
              <button class="lvl-btn" data-ag-week="-1" aria-label="Semana anterior">‹</button>
              <button class="btn btn--line btn--tiny" data-ag-week="0">Hoje</button>
              <button class="lvl-btn" data-ag-week="1" aria-label="Próxima semana">›</button>
              <span class="ag-range">${range}</span>
            </div>
            <button class="btn btn--cream btn--tiny" data-ag-add="${weekOffset === 0 ? tIso : iso(days[0])}">＋ Novo compromisso</button>
          </div>
          <div class="filters filters--ag">
            ${[["all", "tudo"], ...Object.entries(CATS).map(([k, v]) => [k, `${v.icon} ${v.label}`])].map(([k, l]) =>
              `<button class="filter ${agCat === k ? "is-active" : ""}" data-ag-cat="${k}">${esc(l)}</button>`).join("")}
          </div>
          ${pending.length ? `<p class="ag-alert hand">⚠ ${pending.length} ${pending.length === 1 ? "item ficou pendente" : "itens ficaram pendentes"} em dias anteriores desta semana</p>` : ""}
          <div class="week">
            ${days.map((d) => {
              const ds = iso(d);
              const list = itemsOn(ds, agCat);
              return `
              <div class="day ${ds === tIso ? "day--today" : ""} ${ds < tIso ? "day--past" : ""}">
                <div class="day__head">
                  <span class="hand day__dow">${DOW[d.getDay()]}</span>
                  <span class="day__num">${d.getDate()}</span>
                  ${ds === tIso ? `<span class="day__tag hand">hoje</span>` : ""}
                </div>
                <ul class="ag-list">${list.map((it) => agItem(it, ds, false)).join("")}</ul>
                <button class="day__add" data-ag-add="${ds}" aria-label="Adicionar em ${DOW[d.getDay()]} ${d.getDate()}">＋ adicionar</button>
              </div>`;
            }).join("")}
          </div>
        </div>
      </section>`;
  }

  function agendaClick(t) {
    if (t.dataset.agToggle) {
      const [id, ds] = t.dataset.agToggle.split("|");
      const it = state.agenda.find((x) => x.id === id);
      it.done = it.done || {};
      if (it.done[ds]) delete it.done[ds]; else it.done[ds] = true;
      save(); rerender();
      if (it.done[ds]) toast("Feito ✓");
    } else if (t.dataset.agEdit) {
      const [id, ds] = t.dataset.agEdit.split("|");
      openAgendaModal(id, ds);
    } else if (t.dataset.agAdd) {
      openAgendaModal(null, t.dataset.agAdd);
    } else if (t.dataset.agWeek) {
      const d = Number(t.dataset.agWeek);
      weekOffset = d === 0 ? 0 : weekOffset + d;
      rerender();
    } else if (t.dataset.agCat) {
      agCat = t.dataset.agCat; rerender();
    }
  }

  function openAgendaModal(id, ds) {
    const it = id ? state.agenda.find((x) => x.id === id) : { date: ds, cat: "trabalho", repeat: "none" };
    editing = { mode: "agenda", id, ds };
    document.getElementById("modalKicker").textContent = `📅 Agenda · ${id ? "editar" : "novo compromisso"}`;
    document.getElementById("modalDelete").hidden = !id;
    const opt = (obj, cur, lab = (v) => v) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${cur === k ? "selected" : ""}>${esc(lab(v))}</option>`).join("");
    const repeating = id && it.repeat && it.repeat !== "none";
    mFields.innerHTML = `
      <label class="field" for="a_title"><span>O quê</span><input type="text" id="a_title" name="title" required value="${esc(it.title || "")}" placeholder="Ex.: reunião de alinhamento"></label>
      <label class="field field--half" for="a_date"><span>${repeating ? "Começa em" : "Data"}</span><input type="date" id="a_date" name="date" required value="${esc(it.date || ds)}"></label>
      <label class="field field--half" for="a_cat"><span>Categoria</span><select id="a_cat" name="cat">${opt(CATS, it.cat, (v) => `${v.icon} ${v.label}`)}</select></label>
      <label class="field field--half" for="a_start"><span>Início</span><input type="time" id="a_start" name="start" value="${esc(it.start || "")}"></label>
      <label class="field field--half" for="a_end"><span>Fim</span><input type="time" id="a_end" name="end" value="${esc(it.end || "")}"></label>
      <label class="field" for="a_repeat"><span>Repetir</span><select id="a_repeat" name="repeat">${opt(REPEAT, it.repeat || "none")}</select></label>
      <label class="field" for="a_notes"><span>Observações</span><textarea id="a_notes" name="notes" rows="3">${esc(it.notes || "")}</textarea></label>
      ${repeating ? `<p class="field modal__hint">Este compromisso se repete. “Excluir” remove todas as repetições. Para tirar só o dia ${esc(ds.split("-").reverse().join("/"))}: <button type="button" class="link" id="skipOne">pular só este dia</button></p>` : ""}`;
    const skip = document.getElementById("skipOne");
    if (skip) skip.onclick = () => {
      it.skip = [...(it.skip || []), ds];
      save(); closeModal(); rerender();
      toast("Dia pulado", "Desfazer", () => { it.skip = it.skip.filter((x) => x !== ds); save(); rerender(); });
    };
    modal.showModal();
    document.getElementById("a_title").focus();
  }

  function saveAgenda(fd) {
    const isNew = !editing.id;
    const it = isNew ? { id: "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) } : state.agenda.find((x) => x.id === editing.id);
    it.title = String(fd.get("title") || "").trim();
    it.date = fd.get("date");
    it.cat = fd.get("cat");
    it.start = fd.get("start") || "";
    it.end = fd.get("end") || "";
    it.repeat = fd.get("repeat") || "none";
    it.notes = String(fd.get("notes") || "").trim();
    if (isNew) state.agenda.push(it);
    save(); closeModal(); rerender(); toast(isNew ? "Compromisso adicionado ✓" : "Salvo ✓");
  }

  function deleteAgenda() {
    const at = state.agenda.findIndex((x) => x.id === editing.id);
    const removed = state.agenda.splice(at, 1)[0];
    save(); closeModal(); rerender();
    toast("Compromisso excluído", "Desfazer", () => { state.agenda.splice(at, 0, removed); save(); rerender(); });
  }

  /* ---------- modal ---------- */
  const modal = document.getElementById("modal");
  const mFields = document.getElementById("modalFields");
  let editing = null;

  function openModal(id, i) {
    const s = sec(id);
    const r = i === null ? {} : s.rows[i];
    editing = { id, i };
    document.getElementById("modalKicker").textContent = `${s.icon} ${s.title} · ${i === null ? "novo item" : "editar"}`;
    document.getElementById("modalDelete").hidden = i === null;
    const levelOpts = (v) => [0, 1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${Number(v) === n ? "selected" : ""}>${n}</option>`).join("");
    let html = s.fields.map((f) => {
      const v = r[f.key] ?? "";
      const name = `name="${f.key}" id="f_${f.key}"`;
      let input;
      if (f.type === "textarea") input = `<textarea ${name} rows="3">${esc(v)}</textarea>`;
      else if (f.type === "level") input = `<select ${name}>${levelOpts(v)}</select>`;
      else if (f.type === "number") input = `<input type="number" min="0" step="any" inputmode="decimal" ${name} value="${esc(v)}">`;
      else input = `<input type="text" ${name} value="${esc(v)}" ${f.title ? "required" : ""}>`;
      return `<label class="field ${f.type === "level" || f.type === "number" ? "field--half" : ""}" for="f_${f.key}"><span>${esc(f.label)}</span>${input}</label>`;
    }).join("");
    if (s.hasStatus) {
      html += `<fieldset class="field status-pick"><legend>Status</legend>${Object.entries(STATUS).map(([k, v]) =>
        `<label class="st ${v.cls}"><input type="radio" name="status" value="${k}" ${(r.status || "todo") === k ? "checked" : ""}>${v.label}</label>`).join("")}</fieldset>`;
    }
    mFields.innerHTML = html;
    modal.showModal();
    const first = mFields.querySelector(i === null ? "input,textarea" : "textarea, input[type=text]");
    if (first) first.focus();
  }
  function closeModal() { modal.close(); editing = null; }

  document.getElementById("modalForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (editing.mode === "agenda") return saveAgenda(new FormData(e.target));
    const s = sec(editing.id);
    const fd = new FormData(e.target);
    const r = editing.i === null ? {} : s.rows[editing.i];
    s.fields.forEach((f) => {
      const v = fd.get(f.key);
      if (f.type === "level" || f.type === "number") { if (v === "" || v === null) delete r[f.key]; else r[f.key] = Number(v); }
      else { const t = String(v || "").trim(); if (t) r[f.key] = t; else delete r[f.key]; }
    });
    if (s.hasStatus) r.status = fd.get("status") || "todo";
    if (editing.i === null) s.rows.push(r);
    save(); closeModal(); rerender(); toast("Salvo ✓");
  });
  document.getElementById("modalDelete").addEventListener("click", () => {
    if (editing.mode === "agenda") return deleteAgenda();
    const s = sec(editing.id);
    const removed = s.rows.splice(editing.i, 1)[0];
    const at = editing.i;
    save(); closeModal(); rerender();
    toast("Item excluído", "Desfazer", () => { s.rows.splice(at, 0, removed); save(); rerender(); });
  });
  document.getElementById("modalCancel").addEventListener("click", closeModal);
  document.getElementById("modalClose").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

  /* ---------- toast ---------- */
  const toastEl = document.getElementById("toast");
  let toastTimer;
  function toast(msg, actionLabel, action) {
    toastEl.innerHTML = `<span>${esc(msg)}</span>${actionLabel ? `<button>${esc(actionLabel)}</button>` : ""}`;
    if (action) toastEl.querySelector("button").onclick = () => { action(); toastEl.classList.remove("is-on"); };
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), actionLabel ? 6000 : 2200);
  }

  /* ---------- backup ---------- */
  document.getElementById("btnExport").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `plano-metas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });
  document.getElementById("fileImport").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.sections)) throw new Error();
      const before = clone(state);
      state = mergeSchema(data); save(); rerender();
      toast("Backup restaurado ✓", "Desfazer", () => { state = before; save(); rerender(); });
    } catch { toast("Arquivo inválido"); }
    e.target.value = "";
  });
  document.getElementById("btnReset").addEventListener("click", () => {
    const before = clone(state);
    state = clone(SEED); state.agenda = before.agenda; save(); rerender();
    toast("Dados da planilha restaurados", "Desfazer", () => { state = before; save(); rerender(); });
  });

  /* ---------- nav ---------- */
  const nav = document.getElementById("nav");
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  function closeMenu() { navLinks.classList.remove("is-open"); navToggle.setAttribute("aria-expanded", "false"); }
  navToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  addEventListener("scroll", () => nav.classList.toggle("is-scrolled", scrollY > 20), { passive: true });

  route();
  wireSync();
})();
