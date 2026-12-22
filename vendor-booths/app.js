(function () {
  const { escapeHtml, formatBriefProse: prose } = window.EglnySite;

  const QUESTION_KEYS = ["stage", "type", "setup", "prep", "permit", "power", "round"];

  function money(n) {
    return `$${Number(n).toLocaleString("en-US")}`;
  }

  function todayIso() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function joinList(parts) {
    if (parts.length <= 1) return parts.join("");
    if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
    return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
  }

  function firstCell(cell) {
    return String(Array.isArray(cell) ? cell[0] : cell ?? "").trim();
  }

  /* ---------- state ---------- */

  const STORAGE_KEY = "eglny:vendor-booths:answers";

  function loadSaved() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      return Object.fromEntries(QUESTION_KEYS.filter((k) => typeof saved?.[k] === "string").map((k) => [k, saved[k]]));
    } catch {
      return {};
    }
  }

  function saveAnswers(page, state) {
    try {
      const answers = Object.fromEntries(QUESTION_KEYS.filter((k) => state[k] && state[k] !== segmentedDefault(page, k)).map((k) => [k, state[k]]));
      if (Object.keys(answers).length) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage blocked (private mode); the URL still carries the answers */
    }
  }

  /** A URL with answers (a shared link) wins; otherwise restore this browser's last answers. */
  function readState() {
    const params = new URLSearchParams(window.location.search);
    const state = {};
    for (const key of [...QUESTION_KEYS, "view"]) {
      const v = params.get(key);
      if (v) state[key] = v;
    }
    if (Object.keys(state).length) return state;
    return loadSaved();
  }

  function isSegmented(page, key) {
    return Boolean(page.questions?.[key]?.segmented);
  }

  /** Segmented questions always have a value: the first option until another is picked. */
  function segmentedDefault(page, key) {
    return isSegmented(page, key) ? page.questions[key].options?.[0]?.value : undefined;
  }

  function writeState(page, state) {
    const url = new URL(window.location.href);
    for (const key of [...QUESTION_KEYS, "view"]) {
      if (state[key] && state[key] !== segmentedDefault(page, key)) url.searchParams.set(key, state[key]);
      else url.searchParams.delete(key);
    }
    url.hash = "";
    window.history.replaceState({}, "", url);
    if (!state.view) saveAnswers(page, state);
  }

  function boothType(page, id) {
    return (page.boothTypes ?? []).find((t) => t.id === id) ?? null;
  }

  function isTruck(t, state) {
    return Boolean(t?.cooks && state.setup === "truck");
  }

  /** Trucks and trailers can't sell without a County MFF permit, so they never need our TFF. */
  function hasPermit(t, state) {
    return isTruck(t, state) || state.permit === "yes";
  }

  function permitNote(page, t, state) {
    const F = page.fees?.permit ?? {};
    return isTruck(t, state) ? F.truckNote : F.haveNote;
  }

  function visibleQuestions(page, state) {
    const keys = ["stage"];
    if (!state.stage) return keys;
    keys.push("type");
    const t = boothType(page, state.type);
    if (!t) return keys;
    if (t.cooks) keys.push("setup");
    if (t.food && !t.cooks) keys.push("prep");
    if (!t.food) keys.push("power");
    else if (!isTruck(t, state)) keys.push("permit");
    if (state.stage === "approved" && !t.skipRound) keys.push("round");
    return keys;
  }

  function questionOptions(page, key) {
    if (key === "type") {
      return (page.boothTypes ?? []).map((t) => ({ value: t.id, label: t.label, hint: t.hint }));
    }
    return page.questions?.[key]?.options ?? [];
  }

  /** Drop answers to questions that no longer apply, or values that aren't valid options. */
  function pruneState(page, state) {
    let current = state;
    for (;;) {
      const visible = visibleQuestions(page, current);
      const next = { view: state.view };
      for (const key of QUESTION_KEYS) {
        if (!visible.includes(key)) continue;
        const valid = questionOptions(page, key).some((o) => o.value === state[key]);
        const value = valid ? state[key] : segmentedDefault(page, key);
        if (value) next[key] = value;
      }
      // Filling a default (e.g. stage) can reveal the next question; repeat until nothing changes.
      if (visibleQuestions(page, next).length === visible.length) return next;
      current = next;
    }
  }

  function isComplete(page, state) {
    return visibleQuestions(page, state).every((key) => state[key]);
  }

  /* ---------- inventory ---------- */

  function inventoryRow(page, label) {
    const table = page.inventory?.table;
    const headers = table?.headers ?? [];
    const spotsCol = headers.findIndex((h) => String(h ?? "").toLowerCase().includes("spot"));
    const remCol = headers.findIndex((h) => String(h ?? "").trim().toLowerCase() === "remaining");
    const row = (table?.rows ?? []).find((r) => firstCell(r?.[0]) === label);
    if (!row) return null;
    const spots = firstCell(row[spotsCol]);
    const remaining = firstCell(row[remCol]);
    return {
      spots,
      spotsCount: (spots.match(/\d+/) ?? [""])[0],
      remaining,
      full: remaining === "0",
    };
  }

  /** "Total booths filled" bar; same math as post_fb.py reads from this table. */
  function renderProgress(inv) {
    const rows = inv?.table?.rows ?? [];
    const headers = inv?.table?.headers ?? [];
    const spotsCol = headers.findIndex((h) => String(h ?? "").trim().toLowerCase().includes("spot"));
    const remCol = headers.findIndex((h) => String(h ?? "").trim().toLowerCase() === "remaining");
    if (spotsCol < 0 || remCol < 0 || !rows.length) return "";
    const cfg = inv?.progress ?? {};
    let total = 0;
    let remaining = 0;
    let reserved = Number(cfg.heldSpots) || 0;
    let approx = false;
    for (const row of rows) {
      const label = firstCell(row?.[0]);
      const spotsMatch = firstCell(row?.[spotsCol]).match(/\d+/);
      if (!spotsMatch) continue;
      const spots = Number(spotsMatch[0]);
      if (!Number.isFinite(spots) || spots <= 0) continue;
      const remText = firstCell(row?.[remCol]);
      total += spots;
      if (remText.startsWith("~")) approx = true;
      const remMatch = remText.match(/\d+/);
      const rem = remMatch ? Math.min(spots, Number(remMatch[0])) : 0;
      if ((cfg.reservedRows ?? []).includes(label)) reserved += spots;
      else if ((cfg.openIsReservedRows ?? []).includes(label)) reserved += rem;
      else remaining += rem;
    }
    if (total <= 0) return "";
    const filled = Math.max(0, total - remaining - reserved);
    const confirmedPct = Math.round((filled / total) * 100);
    const pct = Math.round(((filled + reserved) / total) * 100);
    const reservedPct = pct - confirmedPct;
    const tilde = approx ? "~" : "";
    const legend = reserved
      ? `<ul class="inventory-progress__legend">
          <li class="inventory-progress__key inventory-progress__key--filled">Confirmed ${tilde}${confirmedPct}%</li>
          <li class="inventory-progress__key inventory-progress__key--reserved">Reserved ${tilde}${reservedPct}%</li>
          <li class="inventory-progress__key inventory-progress__key--open">Open ${tilde}${Math.max(0, 100 - pct)}%</li>
        </ul>`
      : "";
    return `
      <div class="inventory-progress">
        <div class="inventory-progress__header">
          <span class="inventory-progress__label">Total booths filled</span>
          <span class="inventory-progress__pct">${escapeHtml(`${tilde}${pct}%`)}</span>
        </div>
        <div class="inventory-progress__track" role="progressbar" aria-label="Total booths filled" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
          <div class="inventory-progress__fill" style="width: ${confirmedPct}%"></div>
          ${reserved ? `<div class="inventory-progress__reserved" style="width: ${reservedPct}%"></div>` : ""}
        </div>
        ${legend}
      </div>`;
  }

  function spotsChip(row) {
    if (!row) return "";
    if (row.full) return `<span class="ls-chip ls-chip--pending">Waitlist only</span>`;
    return `<span class="ls-chip ls-chip--done">${escapeHtml(row.remaining)} of ${escapeHtml(row.spotsCount)} left</span>`;
  }

  function cardFeeText(page, card) {
    if (card.feeText) return prose(card.feeText);
    const types = (card.types ?? []).map((id) => boothType(page, id)).filter(Boolean);
    if (!types.length) return "";
    const base = types[0];
    const fmt = (fee) => (fee === 0 ? "Free" : money(fee));
    const extras = types
      .filter((t) => t.boothFee !== base.boothFee)
      .map((t) => `${escapeHtml(t.short ?? t.label)} ${fmt(t.boothFee)}`);
    return `<strong>${fmt(base.boothFee)}</strong>${extras.length ? ` <span class="booth-card-extra">(${extras.join(", ")})</span>` : ""}`;
  }

  function renderOverview(page, { showAll = false, complete = false } = {}) {
    const inv = page.inventory ?? {};
    const cards = (inv.cards ?? [])
      .map((card) => {
        const row = inventoryRow(page, card.row);
        return `
        <li class="booth-card">
          <h3 class="booth-card-title">${escapeHtml(card.title)}</h3>
          <p class="booth-card-fee">${cardFeeText(page, card)}</p>
          ${spotsChip(row)}
        </li>`;
      })
      .join("");
    return `
      <section class="booths-section" id="${escapeHtml(inv.id ?? "inventory")}">
        <h2>${escapeHtml(inv.title ?? "Booth types")}</h2>
        ${inv.intro ? `<p class="muted">${prose(inv.intro)}</p>` : ""}
        ${renderProgress(inv)}
        <ul class="booth-card-grid">${cards}</ul>
        ${
          showAll
            ? ""
            : `<p class="booth-card-foot">Booth fee for the whole weekend. Deposits, permits, and insurance depend on your booth; ${complete ? "yours are below" : "answer the questions below to see yours"}.</p>`
        }
      </section>`;
  }

  /* ---------- fees ---------- */

  /** Round 1 paperwork is due a week before payments so Round 2 offers can be sized. */
  function paperworkKey(state) {
    return state.stage === "approved" && state.round === "1" ? "r1Paperwork" : "jan29";
  }

  function needsCoi(t, state) {
    return Boolean(t.food || state.power === "yes");
  }

  function cooksOnSite(t, state) {
    return Boolean(t.cooks || state.prep === "cooked");
  }

  function buildFees(page, t, state) {
    const F = page.fees ?? {};
    const approved = state.stage === "approved";
    const round1 = approved && state.round === "1";
    const items = [];

    if (t.boothFee === 0) {
      items.push({ label: F.boothFee?.label ?? "Booth fee", amount: 0, free: true, note: "No booth fee, no application deposit.", payments: [] });
    } else {
      const payments = [];
      let rest = t.boothFee;
      if (t.appDeposit) {
        const deposit = F.appDeposit?.amount ?? 25;
        payments.push({ amount: deposit, when: "apply", paid: approved, what: "application deposit" });
        rest -= deposit;
      }
      if (round1 && t.round1Lock) {
        payments.push({ amount: t.round1Lock, when: "nov20", paid: true, what: "to lock" });
        rest -= t.round1Lock;
        if (rest > 0) payments.push({ amount: rest, when: "jan29" });
      } else if (round1) {
        payments.push({ amount: rest, when: "nov20", paid: true });
      } else {
        payments.push({ amount: rest, when: "jan29" });
      }
      items.push({
        label: F.boothFee?.label ?? "Booth fee",
        dueName: "the rest of your booth fee",
        amount: t.boothFee,
        note: t.boothFeeNote ?? (t.appDeposit && !approved ? F.appDeposit?.note : null),
        payments,
      });
    }

    if (t.trash && F.trash) {
      items.push({ label: F.trash.label, amount: F.trash.amount, refundable: true, note: F.trash.note, payments: [{ amount: F.trash.amount, when: "jan29" }] });
    }
    if (cooksOnSite(t, state) && F.cooking) {
      items.push({ label: F.cooking.label, amount: F.cooking.amount, refundable: true, note: F.cooking.note, payments: [{ amount: F.cooking.amount, when: "jan29" }] });
    }
    if (t.food && F.permit && !isTruck(t, state)) {
      if (hasPermit(t, state)) {
        items.push({ label: F.permit.label, amount: 0, note: F.permit.haveNote, payments: [] });
      } else {
        const high = t.cooks || state.prep !== "packaged";
        const amount = high ? F.permit.high : F.permit.low;
        items.push({
          label: F.permit.label,
          dueName: "the County food permit fee",
          amount,
          note: `${high ? F.permit.highNote : F.permit.lowNote} ${F.permit.note}`,
          payments: [{ amount, when: "jan29" }],
        });
      }
    }
    if (needsCoi(t, state) && F.coi) {
      const amount = t.food ? F.coi.food : F.coi.power;
      items.push({
        label: F.coi.label,
        amount,
        approx: true,
        note: [F.coi.note, t.coiNote].filter(Boolean).join(" "),
        payments: [{ amount, when: paperworkKey(state), upload: true }],
      });
    }
    if (t.furniture !== "kids" && !t.cooks && F.canopy) {
      items.push({ label: F.canopy.label, amount: F.canopy.amount, optional: true, note: F.canopy.note, payments: [] });
    }
    return items;
  }

  function whenLabel(page, payment) {
    if (payment.when === "apply") return "when you apply";
    const label = page.dates?.[payment.when]?.label ?? payment.when;
    return `${payment.upload ? "upload proof by" : "by"} ${label}`;
  }

  function renderFeeBox(page, item) {
    const amount = item.free ? "Free" : `${item.approx ? "~" : ""}${money(item.amount)}`;
    const chips = [
      item.refundable ? `<span class="ls-chip ls-chip--done">Refundable</span>` : "",
      item.optional ? `<span class="ls-chip ls-chip--optional">Optional</span>` : "",
      item.approx ? `<span class="ls-chip">Estimate</span>` : "",
    ].join("");
    const pays = (item.payments ?? []).length > 1 || item.payments?.[0]?.what
      ? `<ul class="fee-box-pay">${item.payments
          .map(
            (p) =>
              `<li${p.paid ? ' class="is-paid"' : ""}><strong>${money(p.amount)}</strong> ${escapeHtml(p.what ? `${p.what} ` : "")}${escapeHtml(whenLabel(page, p))}${p.paid ? " · paid" : ""}</li>`,
          )
          .join("")}</ul>`
      : item.payments?.length
        ? `<p class="fee-box-when">${escapeHtml(whenLabel(page, item.payments[0]).replace(/^./, (c) => c.toUpperCase()))}</p>`
        : "";
    const cls = ["fee-box", item.refundable ? "fee-box--refundable" : "", item.optional ? "fee-box--optional" : ""].filter(Boolean).join(" ");
    return `
      <li class="${cls}">
        <span class="fee-box-amount">${escapeHtml(amount)}</span>
        <div class="fee-box-main">
          <p class="fee-box-label">${escapeHtml(item.label)} ${chips}</p>
          ${item.note ? `<p class="fee-box-note">${prose(item.note)}</p>` : ""}
          ${pays}
        </div>
      </li>`;
  }

  function renderCosts(page, t, state) {
    const items = buildFees(page, t, state);
    const counted = items.filter((i) => !i.optional);
    const approx = counted.some((i) => i.approx && i.amount > 0);
    const tilde = approx ? "~" : "";
    const payments = counted.flatMap((i) => i.payments ?? []);
    const sum = (list) => list.reduce((n, p) => n + p.amount, 0);
    const paid = sum(payments.filter((p) => p.paid));
    const atApply = sum(payments.filter((p) => !p.paid && p.when === "apply"));
    const later = sum(payments.filter((p) => !p.paid && p.when !== "apply"));
    const total = sum(counted);
    const refundable = sum(counted.filter((i) => i.refundable));
    const dueByKey = new Map();
    for (const p of payments) {
      if (p.paid || p.when === "apply") continue;
      dueByKey.set(p.when, [...(dueByKey.get(p.when) ?? []), p]);
    }
    const dueRows = [...dueByKey.entries()]
      .sort(([a], [b]) => String(page.dates?.[a]?.iso ?? "").localeCompare(String(page.dates?.[b]?.iso ?? "")))
      .map(([key, list]) => {
        const approxHere = counted.some((i) => i.approx && i.payments?.some((p) => p.when === key));
        return [`By ${page.dates?.[key]?.label ?? key}`, `${approxHere ? "~" : ""}${money(sum(list))}`];
      });

    const rows = [];
    if (paid) rows.push(["Already paid", money(paid)]);
    if (atApply) rows.push(["When you apply", money(atApply)]);
    rows.push(...dueRows);
    const summary = total
      ? `<dl class="fee-total">
          ${rows.map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join("")}
          <div class="fee-total-sum"><dt>Total</dt><dd>${escapeHtml(`${tilde}${money(total)}`)}</dd></div>
          ${refundable ? `<div class="fee-total-back"><dt>Back after the festival</dt><dd>${escapeHtml(money(refundable))}</dd></div>` : ""}
        </dl>
        ${refundable ? `<p class="fee-total-note">You get the ${escapeHtml(money(refundable))} in deposits back when your pad passes inspection. Optional items aren’t counted.</p>` : ""}`
      : `<p class="fee-total-free">Nothing to pay.</p>`;

    return `
      <section class="booths-section" id="costs">
        <h2>Your costs</h2>
        <p class="muted">${prose(page.weekendNote ?? "")}</p>
        <div class="booth-costs-grid">
          <ul class="fee-stack">${items.map((i) => renderFeeBox(page, i)).join("")}</ul>
          <aside class="fee-summary" aria-label="Cost summary">
            ${summary}
            ${later && state.stage === "apply" && page.dueLaterNote ? `<p class="fee-total-note">${prose(page.dueLaterNote)}</p>` : ""}
          </aside>
        </div>
      </section>`;
  }

  /* ---------- dates ---------- */

  function renderDates(page, t, state) {
    const D = page.dates ?? {};
    const approved = state.stage === "approved";
    const round1 = approved && state.round === "1";
    const items = buildFees(page, t, state).filter((i) => !i.optional);
    const due = items.filter((i) => (i.payments ?? []).some((p) => !p.paid && p.when === "jan29" && !p.upload));
    const hasDeposits = items.some((i) => i.refundable);
    const entries = [];

    if (approved) {
      if (round1 && t.boothFee > 0) {
        entries.push({
          iso: D.nov20?.iso,
          when: D.nov20?.label,
          title: "Booth locked",
          body: t.round1Lock ? `You paid ${money(t.round1Lock)} of the ${money(t.boothFee)} booth fee.` : "You paid your booth fee.",
        });
      }
      if (t.boothFee > 0) {
        entries.push({ iso: D.jan15?.iso, when: D.jan15?.label, title: "Last day to cancel for a full refund" });
      }
    } else {
      entries.push({
        when: `Now through ${D.jan15?.label ?? "Jan 15"}`,
        title: "Apply on Eventeny",
        body: t.appDeposit ? `Pay the ${money(page.fees?.appDeposit?.amount ?? 25)} application deposit.` : "No deposit.",
      });
      entries.push({ iso: D.jan22?.iso, when: D.jan22?.label, title: "Decisions", body: "Offer, waitlist, or declined." });
    }

    const paperParts = [];
    if (t.food && hasPermit(t, state)) paperParts.push(isTruck(t, state) ? "Send your MFF permit number." : "Send your permit number.");
    if (needsCoi(t, state)) paperParts.push("Upload your insurance certificate.");
    if (approved && t.cooks && state.setup === "truck") paperParts.push("Send your truck or trailer size and upload a photo of your hood service tag.");
    const earlyPaper = round1 && paperParts.length > 0;
    if (earlyPaper) {
      entries.push({
        iso: D.r1Paperwork?.iso,
        when: D.r1Paperwork?.label,
        title: "Paperwork due",
        body: [...paperParts, page.round1PaperworkNote ?? ""].join(" ").trim(),
      });
    }

    const jan29Parts = [];
    if (due.length) {
      jan29Parts.push(`Pay ${joinList(due.map((i) => i.dueName ?? `the ${i.label.toLowerCase()}`))}.`);
    }
    if (!earlyPaper) jan29Parts.push(...paperParts);
    if (approved && t.boothFee > 0) jan29Parts.push("Last day to cancel with a partial refund.");
    if (jan29Parts.length) {
      const title = !approved ? "If you get an offer" : earlyPaper || !paperParts.length ? "Payments due" : "Payments and paperwork due";
      entries.push({ iso: D.jan29?.iso, when: D.jan29?.label, title, body: jan29Parts.join(" ") });
    }

    if (!approved) {
      entries.push({
        iso: D.feb6?.iso,
        when: D.feb6?.label,
        title: "Last waitlist offers",
        body: t.appDeposit ? "Still unassigned? We refund your $25 starting Sun, Feb 7." : "",
      });
    }
    entries.push({ iso: D.feb12?.iso, when: D.feb12?.label, title: "Load-in", body: "Exact window in your onboarding packet." });
    entries.push({
      iso: D.feb13?.iso,
      when: D.feb13?.label,
      title: "Booth ready for inspections",
      body: t.food ? "Late food vendors can’t sell either day." : "",
    });
    entries.push({ iso: D.festival?.iso, when: D.festival?.label, title: "Festival, 11 AM–7 PM", body: "Tear down after 7 PM Sunday." });
    if (hasDeposits) {
      entries.push({ iso: D.refunds?.iso, when: D.refunds?.label, title: "Deposits refunded", body: "If your pad passes inspection." });
    }

    const today = todayIso();
    const list = entries
      .map((e) => {
        const past = e.iso && e.iso < today;
        return `
        <li class="ls-timeline-item${past ? " is-past" : ""}">
          <p class="ls-timeline-when">${escapeHtml(e.when ?? "")}${past ? " · done" : ""}</p>
          <p class="booth-date-title">${escapeHtml(e.title)}</p>
          ${e.body ? `<p class="ls-timeline-body">${prose(e.body)}</p>` : ""}
        </li>`;
      })
      .join("");
    return `
      <section class="booths-section" id="dates">
        <h2>Your dates</h2>
        <ol class="ls-timeline booth-dates">${list}</ol>
      </section>`;
  }

  /* ---------- checklist ---------- */

  function factValue(v) {
    return Array.isArray(v) ? bulletList(v) : prose(v);
  }

  function renderFacts(rows) {
    return `<dl class="booth-facts">${(rows ?? [])
      .map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${factValue(v)}</dd></div>`)
      .join("")}</dl>`;
  }

  function openCanopyBrands(page) {
    const info = page.canopyBrands;
    if (!info?.brands?.length) return false;
    let dialog = document.getElementById("canopy-brands-modal");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "canopy-brands-modal";
      dialog.className = "roster-lane-modal canopy-brands-modal";
      dialog.setAttribute("aria-labelledby", "canopy-brands-title");
      dialog.innerHTML = `
      <div class="roster-lane-modal-inner">
        <form method="dialog" class="roster-lane-modal-toolbar">
          <h2 class="roster-lane-modal-title" id="canopy-brands-title">Known fire-certified canopy brands</h2>
          <button type="submit" class="roster-lane-modal-close" aria-label="Close">&times;</button>
        </form>
        <div class="roster-lane-modal-body">
          <ul class="booth-bullets">${info.brands
            .map((b) => `<li><a href="${escapeHtml(b.url)}" target="_blank" rel="noopener">${escapeHtml(b.name)}</a></li>`)
            .join("")}</ul>
          ${info.intro ? `<p class="muted">${prose(info.intro)}</p>` : ""}
        </div>
      </div>`;
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });
      document.body.appendChild(dialog);
    }
    dialog.showModal();
    return true;
  }

  /**
   * Card body as stacked sections. Items are [label, value] pairs, or strings;
   * a string starting with "**Label:**" becomes a labeled row.
   */
  function renderSegments(items) {
    const rows = (items ?? []).filter(Boolean).map((item) => {
      if (Array.isArray(item)) return item;
      const m = String(item).match(/^\*\*([^*]+?):\*\*\s*(.+)$/s);
      return m ? [m[1], m[2].replace(/^./, (c) => c.toUpperCase())] : [null, item];
    });
    return `<div class="booth-parts">${rows
      .map(([k, v]) =>
        k
          ? `<div class="booth-part"><span class="booth-part-label">${escapeHtml(k)}</span><div class="booth-part-value">${factValue(v)}</div></div>`
          : `<div class="booth-part booth-part--full"><div class="booth-part-value">${factValue(v)}</div></div>`,
      )
      .join("")}</div>`;
  }

  function bulletList(lines) {
    return lines?.length ? `<ul class="booth-bullets">${lines.map((l) => `<li>${prose(l)}</li>`).join("")}</ul>` : "";
  }

  function renderChecklist(page, t, state) {
    const items = [];
    const ins = page.insurance ?? {};
    const paperDue = page.dates?.[paperworkKey(state)]?.label ?? "Fri, Jan 29";
    if (state.stage === "apply" && t.applyNotes?.length) {
      items.push({ title: "Before you apply", wide: true, html: renderSegments(t.applyNotes) });
    }
    if (needsCoi(t, state)) {
      items.push({
        title: "Insurance certificate (COI)",
        wide: true,
        html: renderSegments([(ins.when ?? "").replace("{due}", paperDue), ...(ins.facts ?? [])]),
      });
    } else {
      items.push({
        title: "Insurance",
        html: renderSegments([ins.notNeeded, "If you add power or a generator, you’ll need a COI."]),
      });
    }
    if (t.food) {
      items.push({
        title: "Food permit",
        wide: true,
        html: renderSegments(
          hasPermit(t, state)
            ? [permitNote(page, t, state), ["Due", `**${paperDue}**`]]
            : ["We file a single-event permit (TFF) with the County for you and charge their fee."],
        ),
      });
    }
    const truck = t.cooks && state.setup === "truck";
    if (truck) {
      const when = state.stage === "approved" ? `by **${paperDue}**` : "after you’re approved";
      items.push({
        title: "Your truck or trailer",
        wide: true,
        html: renderSegments((page.pads?.truck ?? []).map((l) => l.replaceAll("{when}", when))),
      });
    } else {
      items.push({ title: "Your pad", html: renderSegments(page.pads?.[t.pad]) });
    }
    const F = page.furniture ?? {};
    if (truck) {
      items.push({ title: "Table and chairs", html: renderSegments([F.standard]) });
    } else {
      items.push({
        title: t.furniture === "kids" ? "Furniture" : "Table, chairs, and canopy",
        html: renderSegments(t.furniture === "kids" ? [F.kids] : [["Table and chairs", F.standard], ["Canopy", t.cooks ? String(F.canopyCooking ?? "").replace(/^\*\*[^*]+:\*\*\s*/, "").replace(/^./, (c) => c.toUpperCase()) : F.canopy]]),
      });
    }
    const P = page.power ?? {};
    if (truck) items.push({ title: "Power", html: renderSegments([P.truck, P.propane]) });
    else if (t.cooks) items.push({ title: "Power", html: renderSegments([P.general, P.cooking, P.propane]) });
    else if (t.food) items.push({ title: "Power", html: renderSegments([P.general, P.propane]) });
    else if (state.power === "yes") items.push({ title: "Power", html: renderSegments([P.general]) });
    const I = page.inspection ?? {};
    items.push({ title: "Inspection day", html: renderSegments([I.all, t.food ? I.food : null]) });
    if (items.filter((i) => !i.wide).length % 2) items[items.length - 1].wide = true;

    return `
      <section class="booths-section" id="checklist">
        <h2>Your checklist</h2>
        <ul class="booth-checklist">${items
          .map((i) => `<li class="booth-check${i.wide ? " booth-check--wide" : ""}"><h3 class="booth-check-title">${escapeHtml(i.title)}</h3>${i.html}</li>`)
          .join("")}</ul>
      </section>`;
  }

  /* ---------- apply ---------- */

  function round2Closed(page) {
    const closes = page.round2?.closes;
    return Boolean(closes && todayIso() > closes);
  }

  function renderApply(page, t, state) {
    const ev = page.eventeny ?? {};
    if (state.stage === "approved") {
      return `
        <section class="booths-section booth-apply" id="apply">
          <h2>Pay and upload on Eventeny</h2>
          <p>Payments, your insurance upload, and booth details are in your Eventeny vendor account. Questions: ${prose(`**[${page.contactEmail}](mailto:${page.contactEmail})**`)}.</p>
          <p><a class="ls-btn ls-btn--primary btn btn-primary" href="${escapeHtml(ev.href)}" target="_blank" rel="noopener">${escapeHtml(ev.vendorLabel ?? "Open Eventeny")}</a></p>
        </section>`;
    }
    if (round2Closed(page)) {
      return `
        <section class="booths-section booth-apply" id="apply">
          <h2>Apply</h2>
          <p>${prose(page.round2?.closed ?? "")}</p>
        </section>`;
    }
    const row = inventoryRow(page, t.inventoryRow);
    const appName = page.apps?.[t.app] ?? "";
    const pick = t.pick ? ` and pick ${prose(t.pick)}` : "";
    const full = row?.full
      ? `<aside class="ls-infobox ls-infobox--warning" role="note"><div class="ls-infobox-body"><p><strong>No spots left right now.</strong> You can still apply and join the selection waitlist for this booth type.</p></div></aside>`
      : row
        ? `<p class="booth-apply-spots">${spotsChip(row)}</p>`
        : "";
    return `
      <section class="booths-section booth-apply" id="apply">
        <h2>Apply</h2>
        ${full}
        <p>On Eventeny, open the <strong>${escapeHtml(appName)}</strong> application${pick}.${t.pickNote ? ` ${prose(t.pickNote)}` : ""} You need a free Eventeny account.</p>
        <p class="muted">${prose(page.round2?.open ?? "")}</p>
        <p><a class="ls-btn ls-btn--primary btn btn-primary" href="${escapeHtml(ev.href)}" target="_blank" rel="noopener">${escapeHtml(ev.applyLabel ?? "Apply on Eventeny")}</a></p>
      </section>`;
  }

  /* ---------- shared detail sections ---------- */

  function detailsBlock(id, title, body, open) {
    return `
      <details class="ls-collapsible ls-collapsible--caret-start booth-detail" id="${escapeHtml(id)}"${open ? " open" : ""}>
        <summary class="ls-collapsible-summary"><span class="ls-collapsible-caret" aria-hidden="true"></span><span>${escapeHtml(title)}</span></summary>
        <div class="ls-collapsible-body">${body}</div>
      </details>`;
  }

  const DETAIL_RENDERERS = {
    selection(page) {
      const s = page.selection ?? {};
      const outcomes = (s.outcomes ?? [])
        .map((o) => `<li class="booth-outcome booth-outcome--${escapeHtml(o.id)}"><h4>${escapeHtml(o.title)}</h4><p>${prose(o.body)}</p></li>`)
        .join("");
      return [s.id ?? "timeline", s.title, `<p>${prose(s.intro)}</p><p>${prose(s.rounds)}</p><ul class="booth-outcomes">${outcomes}</ul>${bulletList(s.bullets)}`];
    },
    criteria(page) {
      const c = page.criteria ?? {};
      const f = c.factors ?? {};
      const head = (f.headers ?? []).map((h) => `<th>${escapeHtml(h)}</th>`).join("");
      const body = (f.rows ?? []).map((r) => `<tr>${r.map((cell) => `<td>${prose(cell)}</td>`).join("")}</tr>`).join("");
      return [
        c.id ?? "criteria",
        c.title,
        `<p>${prose(c.intro)}</p><div class="ls-table-wrap"><table class="ls-table ls-table--framed"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`,
      ];
    },
    cancellations(page) {
      const c = page.cancellations ?? {};
      const steps = renderFacts((c.steps ?? []).map((s) => [s.when, s.body]));
      const button = c.button?.href
        ? `<p><a class="ls-btn ls-btn--secondary btn btn-secondary" href="${escapeHtml(c.button.href)}">${escapeHtml(c.button.label)}</a></p>`
        : "";
      return [c.id ?? "cancellations", c.title, `${steps}${bulletList(c.bullets)}${button}`];
    },
    depositRefunds(page) {
      const d = page.depositRefunds ?? {};
      return [
        d.id ?? "deposit-refunds",
        d.title,
        `<p>${prose(d.intro)}</p><p class="booth-sub">What can hold a deposit</p>${renderFacts(d.holds)}${bulletList(d.bullets)}`,
      ];
    },
    agreement(page) {
      const g = page.agreement ?? {};
      return [g.id ?? "agreement", g.title, `<p>${prose(g.intro)}</p>${bulletList(g.bullets)}`];
    },
    hours(page) {
      const h = page.hours ?? {};
      return [h.id ?? "hours", h.title, `${renderFacts(h.schedule)}${bulletList(h.bullets)}`];
    },
    insurance(page) {
      const i = page.insurance ?? {};
      const F = page.fees?.coi ?? {};
      return [
        i.id ?? "insurance",
        i.title,
        `<p><strong>Who needs one:</strong> ${prose(i.who)}</p><p><strong>Everyone else:</strong> ${prose(i.notNeeded)}</p><p>${prose((i.when ?? "").replace("**{due}**", `**${page.dates?.jan29?.label ?? "Fri, Jan 29"}** (Round 1: **${page.dates?.r1Paperwork?.label ?? "Fri, Jan 22"}**)`))}</p>${renderFacts(i.facts)}<p class="muted">Rough cost of a 2-day policy: ~${money(F.food)} for food, ~${money(F.power)} for power only. Free kids activity tables may have it sponsored.</p>`,
      ];
    },
    setup(page) {
      const P = page.power ?? {};
      const F = page.furniture ?? {};
      return [
        "setup",
        "Pads, power, and furniture",
        `<p class="booth-sub">Pads</p>${bulletList([...(page.pads?.standard ?? []).map((l) => `**Most booths:** ${l}`), ...(page.pads?.cooking ?? []).map((l) => l.replace(/^\*\*Canopy:\*\*/, "**Cooking canopy:**"))])}<p class="booth-sub">Food trucks and trailers</p>${bulletList((page.pads?.truck ?? []).map((l) => l.replaceAll("{when}", "after you’re approved")))}<p class="booth-sub">Power</p>${bulletList([P.general, P.cooking && `**Cooking canopies:** ${P.cooking}`, P.truck && `**Trucks and trailers:** ${P.truck.replace(/^Pads have \*\*no outlets\*\*\. /, "")}`, P.propane].filter(Boolean))}<p class="booth-sub">Furniture</p>${bulletList([`**Paid booths:** ${F.standard}`, `**Free kids tables:** ${F.kids}`, F.canopy, F.canopyCooking].filter(Boolean))}<p class="booth-sub">Inspection day</p>${bulletList([page.inspection?.all, page.inspection?.food].filter(Boolean))}`,
      ];
    },
  };

  function renderDetails(page, keys, open) {
    const blocks = keys.map((key) => DETAIL_RENDERERS[key]?.(page)).filter(Boolean);
    const title = open ? "Rules and policies" : "More details";
    return {
      html: `
      <section class="booths-section" id="details">
        <h2>${title}</h2>
        <div class="booth-details">${blocks.map(([id, t, body]) => detailsBlock(id, t, body, open)).join("")}</div>
      </section>`,
      toc: [{ id: "details", label: title }, ...blocks.map(([id, t]) => ({ id, label: t, sub: true }))],
    };
  }

  function detailKeysFor(t, state) {
    const keys = [];
    if (state.stage === "apply") keys.push("selection");
    if (state.stage === "apply" && t.food && t.round1Lock) keys.push("criteria");
    if (t.boothFee > 0) keys.push("cancellations");
    if (t.trash) keys.push("depositRefunds");
    keys.push("agreement");
    keys.push("hours");
    return keys;
  }

  /** Shown before costs so applicants who can't qualify find out first. */
  function renderRestrictions(page) {
    const r = page.restrictions ?? {};
    return `
      <section class="booths-section" id="${escapeHtml(r.id ?? "restrictions")}">
        <h2>${escapeHtml(r.title ?? "What’s not allowed")}</h2>
        <div class="booth-rules">
          <div class="booth-rule"><h3>${escapeHtml(r.denyTitle ?? "")}</h3>${bulletList(r.deny)}</div>
          <div class="booth-rule"><h3>${escapeHtml(r.salesTitle ?? "")}</h3>${bulletList(r.sales)}</div>
        </div>
        ${r.footnote ? `<p class="muted">${prose(r.footnote)}</p>` : ""}
      </section>`;
  }

  /* ---------- show everything ---------- */

  function renderComparison(page) {
    const F = page.fees ?? {};
    const dash = "—";
    const rows = (page.boothTypes ?? []).map((t) => {
      const cooking = t.cooks ? money(F.cooking?.amount) : t.food ? `${money(F.cooking?.amount)} if you cook on site` : dash;
      const permit = !t.food ? dash : t.cooks ? money(F.permit?.high) : `${money(F.permit?.low)} or ${money(F.permit?.high)}`;
      const coi = t.food ? `~${money(F.coi?.food)}` : `~${money(F.coi?.power)} if you use power`;
      return [
        t.label,
        t.boothFee === 0 ? "Free" : money(t.boothFee),
        t.appDeposit ? money(F.appDeposit?.amount) : dash,
        t.trash ? money(F.trash?.amount) : dash,
        cooking,
        permit,
        coi,
      ];
    });
    const headers = ["Booth type", "Booth fee", "Application deposit", "Trash deposit", "Cooking cleanup deposit", "Food permit", "Insurance"];
    const head = headers.map((h) => `<th>${escapeHtml(h).replace("Application", "Appli&shy;cation")}</th>`).join("");
    const body = rows
      .map((r) => `<tr>${r.map((cell, i) => `<td data-label="${escapeHtml(headers[i])}">${escapeHtml(cell)}</td>`).join("")}</tr>`)
      .join("");
    return `
      <section class="booths-section" id="fees">
        <h2>Fees by booth type</h2>
        <p class="muted">${prose(page.weekendNote ?? "")}</p>
        <div class="ls-table-wrap"><table class="ls-table ls-table--framed ls-table--stack booth-compare"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
        <ul class="booth-bullets">
          <li>${prose(`The application deposit counts toward your booth fee and is refunded if you’re not selected. Nonprofit tables pay ${money(boothType(page, "nonprofit")?.boothFee ?? 75)} only if approved.`)}</li>
          <li>${prose(`Deposits are refundable. Food permit: ${money(F.permit?.low)} for pre-packaged food, ${money(F.permit?.high)} for food made on site, or $0 with an MEV or MFF permit that covers the event.`)}</li>
          <li>${prose("Booth fees, deposits, permits, and insurance are due **Fri, Jan 29**. Round 1 vendors upload insurance and send permit numbers earlier, by **Fri, Jan 22**. Round 1 cooking and drinks vendors locked with part of the booth fee by Nov 20; other Round 1 vendors paid the full booth fee.")}</li>
          <li>${prose(`Optional ${money(F.canopy?.amount)} canopy rental for any paid booth except cooking booths.`)}</li>
        </ul>
      </section>`;
  }

  /* ---------- questions ---------- */

  function renderChoice(page, key, state) {
    const q = page.questions?.[key] ?? {};
    const options = questionOptions(page, key)
      .map(
        (o) => `
            <label class="booth-opt">
              <input type="radio" name="${escapeHtml(key)}" value="${escapeHtml(o.value)}"${state[key] === o.value ? " checked" : ""} />
              <span class="booth-opt-text"><span class="booth-opt-label">${escapeHtml(o.label)}</span>${o.hint ? `<span class="booth-opt-hint">${escapeHtml(o.hint)}</span>` : ""}</span>
            </label>`,
      )
      .join("");
    return `
          <fieldset class="booth-q booth-q--wide booth-q--${escapeHtml(key)}">
            <legend class="booth-q-legend">${escapeHtml(q.legend ?? "")}</legend>
            <div class="booth-opts">${options}</div>
          </fieldset>`;
  }

  /** Short either/or question as a segmented control; radios underneath, so arrow keys move the choice. */
  function renderSegmented(page, key, state, wide) {
    const q = page.questions?.[key] ?? {};
    const options = (q.options ?? [])
      .map(
        (o) => `
              <label class="booth-seg-opt">
                <input type="radio" name="${escapeHtml(key)}" value="${escapeHtml(o.value)}"${state[key] === o.value ? " checked" : ""} />
                <span>${escapeHtml(o.label)}</span>
              </label>`,
      )
      .join("");
    return `
          <fieldset class="booth-q booth-q--seg${wide ? " booth-q--wide" : ""}">
            <legend class="booth-q-legend">${escapeHtml(q.legend ?? "")}</legend>
            ${q.hint ? `<p class="booth-q-hint">${escapeHtml(q.hint)}</p>` : ""}
            <div class="booth-seg">${options}</div>
          </fieldset>`;
  }

  function renderQuestions(page, state) {
    const keys = visibleQuestions(page, state);
    const cells = keys
      .map((key) => (isSegmented(page, key) ? renderSegmented(page, key, state, key === "stage") : renderChoice(page, key, state)))
      .join("");
    const answered = Boolean(state.type) || QUESTION_KEYS.some((k) => state[k] && state[k] !== segmentedDefault(page, k));
    return `
      <form class="booth-form" id="booth-form" aria-label="Find what applies to your booth">
        <div class="booth-q-grid">${cells}</div>
        ${answered ? `<p class="booth-form-reset"><button type="button" class="ls-btn ls-btn--tertiary btn" data-booths-reset>Start over</button></p>` : ""}
      </form>`;
  }

  /* ---------- page ---------- */

  /** Returns the results HTML plus the TOC entries for exactly what was rendered. */
  function buildView(page, state) {
    const inventory = { id: page.inventory?.id ?? "inventory", label: "Booth types" };
    const start = { id: "start", label: "Your booth" };
    const restrictions = { id: page.restrictions?.id ?? "restrictions", label: page.restrictions?.title ?? "What’s not allowed" };
    if (state.view === "all") {
      const details = renderDetails(
        page,
        ["insurance", "setup", "selection", "criteria", "cancellations", "depositRefunds", "agreement", "hours"],
        true,
      );
      return {
        html: `${renderRestrictions(page)}${renderComparison(page)}${details.html}`,
        toc: [inventory, start, restrictions, { id: "fees", label: "Fees by booth type" }, ...details.toc],
      };
    }
    const t = boothType(page, state.type);
    if (!t || !isComplete(page, state)) {
      return { html: "", toc: [inventory, start] };
    }
    const details = renderDetails(page, detailKeysFor(t, state), false);
    return {
      html: `
      ${renderRestrictions(page)}
      ${renderCosts(page, t, state)}
      ${renderDates(page, t, state)}
      ${renderChecklist(page, t, state)}
      ${renderApply(page, t, state)}
      ${details.html}`,
      toc: [
        inventory,
        start,
        restrictions,
        { id: "costs", label: "Your costs" },
        { id: "dates", label: "Your dates" },
        { id: "checklist", label: "Your checklist" },
        { id: "apply", label: state.stage === "approved" ? "Pay and upload" : "Apply" },
        ...details.toc,
      ],
    };
  }

  function renderFoot(page, state) {
    const view =
      state.view === "all"
        ? `<a href="./" data-booths-view="">Back to the questions</a>`
        : `<a href="?view=all" data-booths-view="all">Show everything</a> for every booth type`;
    return `<p>${view} · ${prose(page.customZones ?? "")}</p>`;
  }

  function renderTocLinks(items) {
    return items
      .map(
        (item) =>
          `<a class="ls-doc-toc-link${item.sub ? " ls-doc-toc-link--sub" : ""}" href="#${escapeHtml(item.id)}" data-toc-target="${escapeHtml(item.id)}">${escapeHtml(item.label)}</a>`,
      )
      .join("");
  }

  /** Scroll-spy over whatever links the TOC holds right now (LSDS's binds to a fixed link set). */
  function initTocSpy(nav) {
    let pending = false;
    const update = () => {
      pending = false;
      const links = [...nav.querySelectorAll("[data-toc-target]")];
      if (!links.length) return;
      let current = links[0];
      for (const link of links) {
        const target = document.getElementById(link.getAttribute("data-toc-target"));
        if (target && target.getBoundingClientRect().top <= 120) current = link;
      }
      for (const link of links) {
        const active = link === current;
        link.classList.toggle("ls-is-active", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    };
    const schedule = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    nav.addEventListener("click", (e) => {
      const link = e.target.closest("[data-toc-target]");
      const target = link && document.getElementById(link.getAttribute("data-toc-target"));
      if (target?.tagName === "DETAILS") target.open = true;
    });
    return schedule;
  }

  function mount(root, page) {
    let state = pruneState(page, readState());

    root.innerHTML = `
      <section class="hero">
        <h1>${escapeHtml(page.headline ?? "Vendor booths")}</h1>
        ${page.lead ? `<p class="hero-lead">${escapeHtml(page.lead)}</p>` : ""}
      </section>
      <div class="ls-doc-layout" data-ls-toc-drawer>
        <nav class="ls-doc-toc booths-toc" aria-label="On this page">
          <p class="ls-doc-toc-label">On this page</p>
          <div class="booths-toc-links"></div>
        </nav>
        <div class="ls-doc-main booths-main">
          ${page.notice ? `<aside class="ls-infobox ls-infobox--warning booths-notice" role="note"><div class="ls-infobox-body"><p>${prose(page.notice)}</p></div></aside>` : ""}
          <div id="booths-overview"></div>
          <section class="booths-section booths-start" id="start">
            <h2>Find what applies to you</h2>
            <div id="booths-questions"></div>
          </section>
          <div id="booths-results" aria-live="polite"></div>
          <footer class="booths-foot" id="booths-foot"></footer>
        </div>
      </div>`;

    const nav = root.querySelector(".booths-toc");
    const spy = initTocSpy(nav);
    window.LSDS?.initTocDrawer?.(root);

    const render = (focusName) => {
      const view = buildView(page, state);
      root.querySelector("#booths-overview").innerHTML = renderOverview(page, {
        showAll: state.view === "all",
        complete: state.view !== "all" && Boolean(state.type) && isComplete(page, state),
      });
      root.querySelector("#booths-questions").innerHTML = renderQuestions(page, state);
      root.querySelector("#booths-foot").innerHTML = renderFoot(page, state);
      root.querySelector("#booths-results").innerHTML = view.html;
      nav.querySelector(".booths-toc-links").innerHTML = renderTocLinks(view.toc);
      spy();
      if (focusName) {
        const checked = root.querySelector(`input[name="${focusName}"]:checked`);
        (checked ?? root.querySelector(`input[name="${focusName}"]`))?.focus({ preventScroll: true });
      }
    };
    render();

    root.addEventListener("change", (e) => {
      const input = e.target;
      if (!(input instanceof HTMLInputElement) || !input.name) return;
      state = pruneState(page, { ...state, view: undefined, [input.name]: input.value });
      writeState(page, state);
      render(input.name);
    });

    root.addEventListener("click", (e) => {
      const brands = e.target.closest('a[href$="#canopy-brands"]');
      if (brands && openCanopyBrands(page)) {
        e.preventDefault();
        return;
      }
      const reset = e.target.closest("[data-booths-reset]");
      const viewLink = e.target.closest("[data-booths-view]");
      if (reset) {
        state = pruneState(page, {});
      } else if (viewLink) {
        e.preventDefault();
        const view = viewLink.getAttribute("data-booths-view");
        state = pruneState(page, view ? { view } : loadSaved());
      } else {
        return;
      }
      writeState(page, state);
      render();
      root.querySelector(state.view ? "#fees" : "#start")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    if (window.location.hash === "#canopy-brands") openCanopyBrands(page);
    openHashTarget(root, page, () => {
      state = pruneState(page, { view: "all" });
      writeState(page, state);
      render();
    });
  }

  const HASH_ALIASES = { waitlist: "start", fees: null };

  /** Old anchors (e.g. #cancellations from /weather/) open the matching section; fall back to "show everything". */
  function openHashTarget(root, page, showAll) {
    let id = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    if (!id) return;
    if (id in HASH_ALIASES) {
      id = HASH_ALIASES[id] ?? (root.querySelector("#costs") ? "costs" : "fees");
    }
    let target = root.querySelector(`#${CSS.escape(id)}`);
    if (!target) {
      showAll();
      target = root.querySelector(`#${CSS.escape(id)}`);
      if (target) window.history.replaceState({}, "", `${window.location.pathname}${window.location.search}#${id}`);
    }
    if (!target) return;
    const details = target.closest("details");
    if (details) details.open = true;
    const jump = () => target.scrollIntoView({ block: "start" });
    requestAnimationFrame(jump);
    window.addEventListener("load", () => setTimeout(jump, 50), { once: true });
  }

  window.EglnyVendorBooths = { mount };
})();
