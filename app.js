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
    out.updatedAt = saved.updatedAt;
    return out;
  }
  function save() {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(KEY, JSON.stringify(state));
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
    .map((f) => `<div class="kv"><dt>${esc(f.label)}</dt><dd>${esc(r[f.key])}</dd></div>`).join("");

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
    } else if (a === "todas") { route.last = "todas"; app.innerHTML = renderIndex(false); }
    else { route.last = "home"; renderHome(); }
    document.querySelectorAll("[data-route]").forEach((el) => el.classList.toggle("is-active", el.dataset.route === (route.last || "home")));
    closeMenu();
  }
  function rerender() { const y = scrollY; route(); scrollTo(0, y); }
  window.addEventListener("hashchange", () => { route(); scrollTo(0, 0); });

  /* ---------- interações ---------- */
  const order = ["todo", "doing", "done", "paused"];
  app.addEventListener("click", (e) => {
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
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-edit]")) { e.preventDefault(); e.target.click(); }
  });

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
    state = clone(SEED); save(); rerender();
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
})();
