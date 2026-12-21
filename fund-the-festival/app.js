/** Fund The Festival — multi-festival interactive model */

const fmt = (n) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Public labels for Age-Band C0–C4 — show age ranges only, never the C-codes. */
const COHORT_LABELS = {
  C0: { label: "0–2", title: "Ages ~0–2 — stroller & carrier" },
  C1: { label: "2–4", title: "Ages ~2–4 — walking toddler" },
  C2: { label: "4–6", title: "Ages ~4–6 — preschool" },
  C3: { label: "6–12", title: "Ages ~6–12 — school-age & tween" },
  C4: { label: "13–17", title: "Ages ~13–17 — teen" },
};

/** Subset of markdown used in gift copy — **bold**, *italic*, [links](url) */
function formatMarkdownInline(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function formatMarkdown(text) {
  if (!text) return "";
  const src = String(text);
  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gi;
  let html = "";
  let last = 0;
  let match;
  while ((match = linkRe.exec(src))) {
    html += formatMarkdownInline(src.slice(last, match.index));
    html += `<a href="${escapeHtml(match[2])}" target="_blank" rel="noopener noreferrer">${escapeHtml(match[1])}</a>`;
    last = match.index + match[0].length;
  }
  html += formatMarkdownInline(src.slice(last));
  return html;
}

function giftCohortsHtml(gift) {
  const codes = Array.isArray(gift?.cohorts) ? gift.cohorts : [];
  const tags = codes
    .map((code) => COHORT_LABELS[code])
    .filter(Boolean)
    .map(
      (c) =>
        `<span class="gift-cohort-tag" title="${escapeHtml(c.title)}">${escapeHtml(c.label)}</span>`,
    );
  if (!tags.length) return "";
  return `<div class="gift-cohort-tags" aria-label="Best for">${tags.join("")}</div>`;
}

const COHORT_FILTER_ORDER = ["C0", "C1", "C2", "C3", "C4"];

function giftMatchesCohortFilters(gift) {
  if (!state.cohortFilters.size) return true;
  const codes = Array.isArray(gift?.cohorts) ? gift.cohorts : [];
  return codes.some((code) => state.cohortFilters.has(code));
}

function toggleCohortFilter(code) {
  if (!COHORT_LABELS[code]) return;
  if (state.cohortFilters.has(code)) state.cohortFilters.delete(code);
  else state.cohortFilters.add(code);
  renderCohortFilters();
  bindRegistryGrids();
}

function renderCohortFilters() {
  const pills = document.getElementById("cohort-filter-pills");
  if (!pills) return;
  const hasFilters = state.cohortFilters.size > 0;
  pills.innerHTML =
    COHORT_FILTER_ORDER.map((code) => {
      const meta = COHORT_LABELS[code];
      const on = state.cohortFilters.has(code);
      return `<button
      type="button"
      class="cohort-filter-pill${on ? " is-active" : ""}"
      data-cohort-filter="${code}"
      aria-pressed="${on ? "true" : "false"}"
      title="${escapeHtml(meta.title)}"
    >${escapeHtml(meta.label)}</button>`;
    }).join("") +
    `<button
      type="button"
      class="cohort-filter-clear"
      data-cohort-clear
      ${hasFilters ? "" : "disabled"}
    >Clear</button>`;

  pills.querySelectorAll("[data-cohort-filter]").forEach((btn) => {
    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleCohortFilter(btn.dataset.cohortFilter);
    };
  });
  pills.querySelector("[data-cohort-clear]")?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    state.cohortFilters.clear();
    renderCohortFilters();
    bindRegistryGrids();
  });
}

/** Most important → most optional within each section */
const GIFT_SORT = {
  festival_foundation: 0,
  festival_stage: 1,
  safe_festival: 2,
  festival_amenities: 3,
  lantern_procession: 1,
  saturday_children: 2,
  honor_elders: 3,
  light_up_derr_okamoto: 4,
  spread_the_word: 5,
  festival_stage_plus: 6,
  safe_festival_plus: 7,
  festival_amenities_plus: 8,
  lucky_wav: 8,
  asian_cajun_show: 9,
  children_show: 11,
  tet_relay_cup: 12,
  children_village: 13,
  maker_spot: 13.5,
  stage_production_plus: 10,
  sponsor_booth: 1,
  tent_rental: 2,
  premium_sponsor_booth: 3,
  additional_amount: 0,
};

function giftBenefits(gift) {
  const b = gift.benefits;
  if (!b) return [];
  return Array.isArray(b) ? b : [b];
}

const DEFAULT_SPONSOR_TIERS = [
  { label: "Community", min: 1500 },
  { label: "Bronze", min: 3000 },
  { label: "Silver", min: 5000 },
  { label: "Gold", min: 7500 },
  { label: "Diamond", min: 10000 },
  { label: "Platinum", min: 15000 },
];

function getSponsorTiers() {
  return state.data?.sponsorTiers ?? DEFAULT_SPONSOR_TIERS;
}

function sponsorTierForTotal(total) {
  const tiers = getSponsorTiers();
  let current = tiers[0];
  for (const tier of tiers) {
    if (total >= tier.min) current = tier;
  }
  return current;
}

function currentSponsorTier() {
  return sponsorTierForTotal(sponsorTotal());
}

function resolveBenefitText(text, total = sponsorTotal()) {
  const tier = sponsorTierForTotal(total);
  return text.replace(/\{tier\}/g, tier.label);
}

const DEFAULT_GLOBAL_PERKS = [
  { id: "stage_mentions", label: "Stage recognition", template: "{tier}-tier stage mentions" },
];

function getGlobalPerks() {
  return state.data?.globalPerks ?? DEFAULT_GLOBAL_PERKS;
}

function globalPerkLines(total = sponsorTotal()) {
  if (total <= 0) return [];
  return getGlobalPerks().map((p) => ({
    label: p.label,
    text: resolveBenefitText(p.template, total),
  }));
}

/** Core/options: sortOrder. Registry: impactOrder (higher = flagship). Default desc for registry. */
function registrySortMultiplier(category) {
  if (category !== "registry") return 1;
  const mode = currentFestivalEntry()?.registryImpactSort;
  if (mode === "asc") return 1;
  return -1;
}

function giftSortKey(gift, category) {
  if (category === "registry" && gift.impactOrder != null) return gift.impactOrder;
  return gift.sortOrder ?? GIFT_SORT[gift.id] ?? 99;
}

function giftCohortCount(gift) {
  return Array.isArray(gift?.cohorts) ? gift.cohorts.length : 0;
}

function compareGifts(a, b, category) {
  // Electives: more age cohorts first. High Priority skips that so impactOrder wins.
  if (category === "registry" && !(a.priority && b.priority)) {
    const ca = giftCohortCount(a);
    const cb = giftCohortCount(b);
    if (ca !== cb) return cb - ca;
  }
  const ka = giftSortKey(a, category);
  const kb = giftSortKey(b, category);
  if (ka !== kb) return registrySortMultiplier(category) * (ka - kb);
  return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
}

function giftsInCategory(gifts, category) {
  return gifts
    .filter((g) => g.category === category && !g.draft)
    .sort((a, b) => compareGifts(a, b, category));
}

const FESTIVAL_ID_KEY = "build-festival-id";
const THEME_STORAGE_KEY = "build-theme";
const EGLNY_THEME_KEY = "eglny-theme";
const LEGACY_THEME_KEY = "maf2026-theme";

/** eglny.com embed — site nav owns theme UI + eglny-theme storage */
function isSiteEmbed() {
  return !!document.querySelector(".site-nav, .build-shell");
}

function activeThemeStorageKey() {
  return isSiteEmbed() ? EGLNY_THEME_KEY : THEME_STORAGE_KEY;
}

function estimatedSponsorsStorageKey(festivalId) {
  return `build-estimated-sponsors:${festivalId}`;
}

function enabledStorageKey(festivalId) {
  return `build-enabled:${festivalId}`;
}

function extraCashStorageKey(festivalId) {
  return `build-extra-cash:${festivalId}`;
}

function selectedTierStorageKey(festivalId) {
  return `build-selected-tier:${festivalId}`;
}

const VALID_THEMES = new Set(["auto", "light", "dark"]);
const STORED_THEMES = new Set(["light", "dark"]);

const THEME_ICON_SVG = {
  light: `<svg class="theme-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`,
  dark: `<svg class="theme-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
};

function renderThemeIcon(theme) {
  const el = document.getElementById("theme-icon");
  if (!el) return;
  const appearance =
    theme === "light" || theme === "dark"
      ? theme
      : window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  el.innerHTML = THEME_ICON_SVG[appearance];
}

function loadThemeFromStorage() {
  try {
    const theme = sessionStorage.getItem(activeThemeStorageKey());
    return STORED_THEMES.has(theme) ? theme : "auto";
  } catch {
    return "auto";
  }
}

function applyTheme(theme) {
  const next = VALID_THEMES.has(theme) ? theme : "auto";
  document.documentElement.setAttribute("data-theme", next);
  if (isSiteEmbed()) return;
  renderThemeIcon(next);
  const select = document.getElementById("btf-theme-select");
  if (select && select.value !== next) select.value = next;
}

function setTheme(theme) {
  const next = STORED_THEMES.has(theme) ? theme : "auto";
  applyTheme(next);
  try {
    if (STORED_THEMES.has(next)) sessionStorage.setItem(activeThemeStorageKey(), next);
    else sessionStorage.removeItem(activeThemeStorageKey());
  } catch {
    /* ignore */
  }
}

function initTheme() {
  applyTheme(loadThemeFromStorage());

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (loadThemeFromStorage() === "auto") applyTheme("auto");
  });

  if (isSiteEmbed()) return;

  const select = document.getElementById("btf-theme-select") || document.getElementById("theme-select");
  if (!select) return;
  select.onchange = () => setTheme(select.value);
}

const state = {
  manifest: null,
  festivalId: null,
  data: null,
  enabled: {},
  extraCash: 0,
  selectedTierMin: null,
  modalGiftId: null,
  modalTierMin: null,
  modalTab: "guest",
  cartTab: "selection",
  estimatedSponsors: null,
  estimatedSponsorMap: {},
  /** Sponsor dollars actually drawn per gift (may be below face amount when earned cash already covers part of a core card). */
  estimatedSponsorDollars: {},
  /** Estimate pool dollars applied to close Core gap (no Core card assignment). */
  estimatedCoreGapFill: 0,
  showEstimatedSponsors: false,
  cohortFilters: new Set(),
};

function currentFestivalEntry() {
  return state.manifest?.festivals?.find((f) => f.id === state.festivalId) ?? null;
}

function variableAmountGift() {
  return state.data?.gifts.find((g) => isVariableAmountGift(g)) ?? null;
}

function sumEnabled(categories) {
  if (!state.data) return 0;
  return state.data.gifts
    .filter((g) => categories.includes(g.category) && state.enabled[g.id])
    .reduce((s, g) => s + g.amount, 0);
}

/**
 * Sponsor dollars drawn onto these gifts (estimated-sponsors view only).
 * Liquid pool — no per-sponsor attribution.
 */
function sumEstimatedAssigned(categories) {
  if (!state.showEstimatedSponsors || !state.data) return null;
  const dollars = state.estimatedSponsorDollars ?? {};
  return state.data.gifts
    .filter((g) => categories.includes(g.category) && (dollars[g.id] || 0) > 0)
    .reduce((s, g) => s + (dollars[g.id] ?? 0), 0);
}

function registryFundedAmount({ priorityOnly = null } = {}) {
  if (!state.data) return 0;
  const gifts = state.data.gifts.filter((g) => {
    if (g.category !== "registry" && g.category !== "secondary") return false;
    if (g.draft || isVariableAmountGift(g)) return false;
    if (priorityOnly == null) return true;
    if (g.category !== "registry") return !priorityOnly; // secondary counts as non-HP
    return priorityOnly ? !!g.priority : !g.priority;
  });
  if (state.showEstimatedSponsors) {
    const dollars = state.estimatedSponsorDollars ?? {};
    return gifts
      .filter((g) => (dollars[g.id] || 0) > 0)
      .reduce((s, g) => s + (dollars[g.id] ?? 0), 0);
  }
  return gifts.filter((g) => state.enabled[g.id]).reduce((s, g) => s + (g.amount || 0), 0);
}

/** Catalog $ still open for registry gifts (skips variable/extra-cash and already-funded gifts). */
function registryCatalogAmount({ priorityOnly = null } = {}) {
  if (!state.data) return 0;
  return state.data.gifts
    .filter((g) => g.category === "registry" && !g.draft && !isVariableAmountGift(g) && !giftFundedByConfirmed(g))
    .filter((g) => (priorityOnly == null ? true : priorityOnly ? !!g.priority : !g.priority))
    .reduce((s, g) => s + (g.amount || 0), 0);
}

/** Core gifts + optional registry variable amount (extra cash). */
function coreContribAmount() {
  if (state.showEstimatedSponsors) return state.estimatedCoreGapFill || 0;
  return sumEnabled(["core"]) + (state.extraCash || 0);
}

/**
 * Remaining Core gap after vendors + confirmed cash (live).
 * Prefer this over the pinned planning figure so confirmed cash is not asked twice on Festival Vision.
 */
function coreSponsorGapAmount(core) {
  if (core && Number.isFinite(Number(core.sponsorGap))) return Math.max(0, Number(core.sponsorGap));
  const pinned =
    state.data?.event?.coreSponsorGap ?? state.data?.scenario?.headroomOrGap ?? null;
  if (pinned != null && Number.isFinite(Number(pinned))) return Number(pinned);
  return 0;
}

/**
 * Festival vision caps + waterfall funding (sponsor lead ask).
 * Target = remaining Core gap + High Priority · Stretch = that + electives.
 * Vendors + confirmed cash already reduce the Core gap (see Core ops / Est. revenue).
 */
function festivalVisionState() {
  const core = coreFundingState();
  if (!core) return null;

  const coreGap = coreSponsorGapAmount(core);
  const hpCatalog = registryCatalogAmount({ priorityOnly: true });
  const electiveCatalog = registryCatalogAmount({ priorityOnly: false });
  const target = coreGap + hpCatalog;
  const stretch = target + electiveCatalog;

  const intoCoreGap = Math.min(coreGap, core.sponsorFill);
  const intoHp = Math.min(hpCatalog, registryFundedAmount({ priorityOnly: true }));
  const intoElective = Math.min(electiveCatalog, registryFundedAmount({ priorityOnly: false }));
  const financed = intoCoreGap + intoHp + intoElective;

  const toGo = Math.max(0, target - (intoCoreGap + intoHp));
  const toStretch = Math.max(0, stretch - financed);

  return {
    core,
    mvpCap: core.mvpCap,
    coreGap,
    target,
    stretch,
    financed,
    toGo,
    toStretch,
    intoCore: intoCoreGap,
    intoHp,
    intoElective,
  };
}

function getSponsorRules() {
  return (
    state.data?.sponsorRules ?? {
      boothUnlockThreshold: 2500,
      boothTierLabel: "Gold",
      premiumBoothUnlockThreshold: 7500,
      premiumBoothTierLabel: "Gold",
    }
  );
}

function selectedTierAmount() {
  return state.selectedTierMin || 0;
}

function selectedTier() {
  return state.selectedTierMin != null ? findSponsorTier(state.selectedTierMin) : null;
}

function sponsorTotal() {
  return sumEnabled(["registry", "core"]) + (state.extraCash || 0) + selectedTierAmount();
}

function giftsSubtotal() {
  return selectedGifts().reduce((s, g) => s + g.amount, 0);
}

function cartTotal() {
  return giftsSubtotal() + (state.extraCash || 0) + selectedTierAmount();
}

function coreGiftName(giftId) {
  const gift = state.data?.gifts.find((g) => g.id === giftId);
  return gift ? gift.name : "base core gift";
}

function giftSponsorThreshold(gift) {
  const rules = getSponsorRules();
  if (gift?.id === "premium_sponsor_booth") {
    return gift.sponsorThresholdMin ?? rules.premiumBoothUnlockThreshold ?? 7500;
  }
  return gift?.sponsorThresholdMin ?? rules.boothUnlockThreshold;
}

function giftSponsorTierLabel(gift) {
  const rules = getSponsorRules();
  if (gift?.id === "premium_sponsor_booth") {
    return gift.sponsorTierLabel ?? rules.premiumBoothTierLabel ?? "Gold";
  }
  return gift?.sponsorTierLabel ?? rules.boothTierLabel;
}

function premiumBoothIncludedByTier() {
  const { premiumBoothUnlockThreshold } = getSponsorRules();
  const threshold = premiumBoothUnlockThreshold ?? 7500;
  return state.selectedTierMin != null && state.selectedTierMin >= threshold;
}

function boothIncludedByTier() {
  const { boothUnlockThreshold } = getSponsorRules();
  if (premiumBoothIncludedByTier()) return false;
  return state.selectedTierMin != null && state.selectedTierMin >= boothUnlockThreshold;
}

function hasBoothSpot() {
  return !!(state.enabled.sponsor_booth || state.enabled.premium_sponsor_booth);
}

function isOptionUnlocked(gift) {
  if (gift.requiresSponsorThreshold && sponsorTotal() < giftSponsorThreshold(gift)) return false;
  if (gift.requiresBoothSpot && !hasBoothSpot()) return false;
  if (gift.requiresCoreGift && !state.enabled[gift.requiresCoreGift]) return false;
  return true;
}

function unlockNotice(gift) {
  const parts = [];
  if (gift.id === "sponsor_booth" && boothIncludedByTier()) {
    const tier = selectedTier();
    const { boothTierLabel } = getSponsorRules();
    return `Included with your selected ${tier?.label ?? boothTierLabel} tier.`;
  }
  if (gift.id === "premium_sponsor_booth" && premiumBoothIncludedByTier()) {
    const tier = selectedTier();
    const { premiumBoothTierLabel } = getSponsorRules();
    return `Included with your selected ${tier?.label ?? premiumBoothTierLabel} tier.`;
  }
  if (gift.requiresSponsorThreshold && sponsorTotal() < giftSponsorThreshold(gift)) {
    const label = giftSponsorTierLabel(gift);
    const threshold = giftSponsorThreshold(gift);
    parts.push(
      `Requires ${label} sponsorship (${fmt(threshold)} minimum). Your build: ${fmt(sponsorTotal())}.`,
    );
  }
  if (gift.requiresBoothSpot && !hasBoothSpot()) {
    parts.push("Requires sponsor booth spot — add sponsor booth first.");
  }
  if (gift.requiresCoreGift && !state.enabled[gift.requiresCoreGift]) {
    parts.push(`Requires ${coreGiftName(gift.requiresCoreGift)} — select it first.`);
  }
  return parts.join(" ");
}

function isVariableAmountGift(gift) {
  return !!gift.variableAmount;
}

function isSelectableGift(gift) {
  if (gift.draft) return false;
  if (gift.selectable === false) return false;
  if (giftFundedByConfirmed(gift)) return false;
  return gift.category !== "secondary" && !isVariableAmountGift(gift);
}

function choicesLockedForEstimate() {
  return !!state.showEstimatedSponsors;
}

const WEATHER_CANCEL_FUND_ID = "weather_cancel_fund";

function isAllocatableEstimateGift(g) {
  return (
    g.amount > 0 &&
    !g.draft &&
    !g.variableAmount &&
    !g.requiresBoothSpot &&
    !g.requiresSponsorThreshold &&
    g.category === "registry" &&
    !giftFundedByConfirmed(g)
  );
}

/**
 * Liquid estimated-sponsor pool:
 * 1. Confirmed sponsors stay in the revenue baseline (not in this pool).
 * 2. Close the remaining Core ops gap from the pool without painting Core cards.
 * 3. Fund High Priority gifts all-or-nothing (impact order).
 * 4. Fill Weather / Cancel Fund to face when possible; leftover → Electives; else Weather partial.
 */
function confirmedSponsors(sponsorPayload = state.estimatedSponsors) {
  return (sponsorPayload?.sponsors ?? []).filter(
    (sp) => String(sp?.status || "").toLowerCase() === "confirmed" && (Number(sp.amount) || 0) > 0,
  );
}

/** Confirmed sponsors whose cash is for one registry gift (e.g. Kids Show), not Core ops. */
function confirmedGiftSponsors(giftId, sponsorPayload = state.estimatedSponsors) {
  const gift = state.data?.gifts.find((g) => g.id === giftId);
  if (!gift || gift.category !== "registry") return [];
  return confirmedSponsors(sponsorPayload).filter((sp) => sp.giftId === giftId);
}

function giftFundedByConfirmed(gift) {
  const total = confirmedGiftSponsors(gift.id).reduce((s, sp) => s + (Number(sp.amount) || 0), 0);
  return total > 0 && total >= (gift.amount || 0);
}

function confirmedCoreSponsors(sponsorPayload = state.estimatedSponsors) {
  return confirmedSponsors(sponsorPayload).filter(
    (sp) => !confirmedGiftSponsors(sp.giftId, sponsorPayload).includes(sp),
  );
}

/** Confirmed cash that counts toward Core ops. */
function confirmedSponsorTotal(sponsorPayload = state.estimatedSponsors) {
  return confirmedCoreSponsors(sponsorPayload).reduce((s, sp) => s + (Number(sp.amount) || 0), 0);
}

/** Remaining Core gap after vendors + confirmed cash (not the pinned planning figure alone). */
function remainingCoreGapAfterCash() {
  const mvpCap = coreCardTarget();
  if (!mvpCap) return 0;
  const rawCash = (state.data?.scenario?.vendorRevenue ?? 0) + confirmedSponsorTotal();
  return Math.max(0, mvpCap - Math.min(mvpCap, rawCash));
}

function computeEstimatedSponsorMap(gifts, sponsorPayload, _rawCash = 0) {
  if (!sponsorPayload?.sponsors?.length) {
    return { names: {}, dollars: {}, coreGapFill: 0 };
  }

  const dollars = {};
  const giftById = (id) => gifts.find((g) => g.id === id);
  // Confirmed cash is already in the revenue baseline — keep the estimate pool projected-only.
  let pool = sponsorPayload.sponsors
    .filter((sp) => String(sp?.status || "").toLowerCase() !== "confirmed")
    .reduce((s, sp) => s + (Number(sp.amount) || 0), 0);

  const gapLeft = remainingCoreGapAfterCash();
  const coreGapFill = Math.min(pool, gapLeft);
  pool -= coreGapFill;

  const priority = gifts
    .filter((g) => g.category === "registry" && g.priority && isAllocatableEstimateGift(g))
    .sort(comparePriorityGifts)
    .filter((g) => g.id !== WEATHER_CANCEL_FUND_ID);

  for (const gift of priority) {
    if (pool < gift.amount) continue;
    dollars[gift.id] = gift.amount;
    pool -= gift.amount;
  }

  const weather = giftById(WEATHER_CANCEL_FUND_ID);
  if (weather && isAllocatableEstimateGift(weather) && pool > 0) {
    if (pool >= weather.amount) {
      dollars[weather.id] = weather.amount;
      pool -= weather.amount;
      const elective = gifts
        .filter((g) => g.category === "registry" && !g.priority && isAllocatableEstimateGift(g))
        .sort(compareElectiveGifts);
      for (const gift of elective) {
        if (pool < gift.amount) continue;
        dollars[gift.id] = gift.amount;
        pool -= gift.amount;
      }
    } else {
      dollars[weather.id] = pool;
      pool = 0;
    }
  }

  return { names: {}, dollars, coreGapFill };
}

function estimatedSponsorDollars(giftId) {
  return state.estimatedSponsorDollars?.[giftId] || 0;
}

function estimatedSponsorFullyCovered(giftId) {
  const gift = state.data?.gifts.find((g) => g.id === giftId);
  if (!gift || gift.category === "core") return false;
  const d = estimatedSponsorDollars(giftId);
  return d > 0 && d >= gift.amount;
}

function estimatedSponsorPartial(giftId) {
  const gift = state.data?.gifts.find((g) => g.id === giftId);
  if (!gift) return false;
  const d = estimatedSponsorDollars(giftId);
  return d > 0 && d < gift.amount;
}

/** No per-sponsor name tags — liquid pool only. */
function estimatedSponsorTagsHtml(giftId) {
  if (!state.showEstimatedSponsors) return "";
  if (giftId !== WEATHER_CANCEL_FUND_ID || !estimatedSponsorPartial(giftId)) return "";
  const gift = state.data?.gifts.find((g) => g.id === giftId);
  if (!gift) return "";
  const d = estimatedSponsorDollars(giftId);
  const pct = Math.max(0, Math.min(100, (d / gift.amount) * 100));
  return `<div class="gift-estimate-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${gift.amount}" aria-valuenow="${d}" aria-label="Estimated funding toward Weather / Cancel Fund">
    <div class="gift-estimate-progress__track">
      <div class="gift-estimate-progress__bar" style="width:${pct.toFixed(1)}%"></div>
    </div>
    <div class="gift-estimate-progress__label">${fmt(d)} of ${fmt(gift.amount)}</div>
  </div>`;
}

function estimatedSponsorCardClass(giftId) {
  if (!state.showEstimatedSponsors) return "";
  if (giftFundedByConfirmed({ id: giftId, amount: state.data?.gifts.find((g) => g.id === giftId)?.amount })) {
    return " gift-card--sponsor-covered";
  }
  if (estimatedSponsorFullyCovered(giftId)) return " gift-card--sponsor-covered";
  if (estimatedSponsorPartial(giftId)) return " gift-card--sponsor-partial";
  return " gift-card--sponsor-open";
}

function loadEstimatedSponsorsToggle(festivalId) {
  try {
    return localStorage.getItem(estimatedSponsorsStorageKey(festivalId)) === "1";
  } catch {
    return false;
  }
}

function persistEstimatedSponsorsToggle() {
  if (!state.festivalId) return;
  try {
    localStorage.setItem(
      estimatedSponsorsStorageKey(state.festivalId),
      state.showEstimatedSponsors ? "1" : "0",
    );
  } catch {
    /* ignore */
  }
}

function syncEstimatedSponsorsFooter() {
  const entry = currentFestivalEntry();
  const footer = document.getElementById("page-footer");
  const toggle = document.getElementById("estimated-sponsors-toggle");
  const page = document.querySelector(".page");
  const available = !!entry?.estimatedSponsorsFile && !!state.estimatedSponsors;

  if (footer) footer.hidden = !available;
  if (toggle) {
    toggle.checked = !!state.showEstimatedSponsors;
    toggle.disabled = !available;
  }
  if (page) {
    page.classList.toggle("estimated-sponsors-on", !!state.showEstimatedSponsors);
  }
}

function setShowEstimatedSponsors(on) {
  state.showEstimatedSponsors = !!on;
  persistEstimatedSponsorsToggle();
  syncEstimatedSponsorsFooter();
  renderAll();
}

function purgeNonSelectable() {
  if (!state.data) return;
  for (const id of Object.keys(state.enabled)) {
    const gift = state.data.gifts.find((g) => g.id === id);
    if (gift && !isSelectableGift(gift)) delete state.enabled[id];
  }
}

function enforceOptionLocks() {
  purgeNonSelectable();
  if (state.data) {
    for (const gift of state.data.gifts) {
      if (gift.requiresCoreGift && !state.enabled[gift.requiresCoreGift]) {
        delete state.enabled[gift.id];
      }
    }
  }
  for (const gift of state.data?.gifts ?? []) {
    if (gift.requiresSponsorThreshold && sponsorTotal() < giftSponsorThreshold(gift)) {
      delete state.enabled[gift.id];
    }
  }
  if (premiumBoothIncludedByTier()) {
    state.enabled.premium_sponsor_booth = true;
    delete state.enabled.sponsor_booth;
  } else if (boothIncludedByTier()) {
    state.enabled.sponsor_booth = true;
    delete state.enabled.premium_sponsor_booth;
  } else {
    delete state.enabled.premium_sponsor_booth;
  }
  for (const gift of state.data?.gifts ?? []) {
    if (gift.requiresBoothSpot && !hasBoothSpot()) {
      delete state.enabled[gift.id];
    }
  }
}

function loadEnabledFromStorage(festivalId, validIds) {
  const valid = new Set(validIds);
  try {
    const raw = localStorage.getItem(enabledStorageKey(festivalId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const enabled = {};
    for (const id of Object.keys(parsed)) {
      if (valid.has(id) && parsed[id]) enabled[id] = true;
    }
    return enabled;
  } catch {
    return {};
  }
}

function persistExtraCash() {
  if (!state.festivalId) return;
  try {
    localStorage.setItem(
      extraCashStorageKey(state.festivalId),
      String(Math.max(0, state.extraCash || 0)),
    );
  } catch {
    /* ignore */
  }
}

function loadExtraCashFromStorage(festivalId) {
  try {
    const raw = localStorage.getItem(extraCashStorageKey(festivalId));
    if (raw == null) return 0;
    const n = Math.round(Number(raw));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function boothGapHint() {
  const giftOnly = sumEnabled(["registry", "core"]);
  const { boothUnlockThreshold, boothTierLabel } = getSponsorRules();
  const hasBoothGift = state.data?.gifts.some(
    (g) => g.requiresSponsorThreshold && state.enabled[g.id],
  );
  if (giftOnly > 0 && giftOnly < boothUnlockThreshold && !hasBoothGift) {
    const needed = boothUnlockThreshold - sponsorTotal();
    if (needed > 0) return `Add ${fmt(needed)} more to unlock sponsor booth spot.`;
  }
  return "";
}

function setExtraCash(amount) {
  if (choicesLockedForEstimate()) return;
  const n = Math.max(0, Math.round(Number(amount) || 0));
  state.extraCash = n;
  enforceOptionLocks();
  persistExtraCash();
  renderAll();
  const varGift = variableAmountGift();
  if (varGift && state.modalGiftId === varGift.id && document.getElementById("gift-modal").open) {
    const gift = varGift;
    if (gift) {
      document.getElementById("modal-amount").textContent = giftAmountLabel(gift);
    }
    const modalInput = document.getElementById("modal-variable-amount-input");
    if (modalInput && document.activeElement !== modalInput) {
      modalInput.value = state.extraCash ? String(state.extraCash) : "";
    }
  }
}

function persistEnabled() {
  if (!state.festivalId) return;
  try {
    const compact = {};
    for (const [id, on] of Object.entries(state.enabled)) {
      if (!on) continue;
      const gift = state.data?.gifts.find((g) => g.id === id);
      if (gift && !isSelectableGift(gift)) continue;
      compact[id] = true;
    }
    localStorage.setItem(enabledStorageKey(state.festivalId), JSON.stringify(compact));
  } catch {
    /* ignore quota / private mode */
  }
}

function setGiftEnabled(id, checked) {
  if (choicesLockedForEstimate()) return;
  const gift = state.data.gifts.find((g) => g.id === id);
  if (gift && !isSelectableGift(gift)) return;
  if (gift && !isOptionUnlocked(gift) && checked) return;
  if (id === "sponsor_booth" && !checked && boothIncludedByTier()) return;
  if (id === "premium_sponsor_booth" && !checked && premiumBoothIncludedByTier()) return;
  if (checked) state.enabled[id] = true;
  else delete state.enabled[id];
  enforceOptionLocks();
  persistEnabled();
  renderAll();
}

function persistSelectedTier() {
  if (!state.festivalId) return;
  try {
    if (state.selectedTierMin != null) {
      localStorage.setItem(selectedTierStorageKey(state.festivalId), String(state.selectedTierMin));
    } else {
      localStorage.removeItem(selectedTierStorageKey(state.festivalId));
    }
  } catch {
    /* ignore */
  }
}

function loadSelectedTierFromStorage(festivalId) {
  try {
    const raw = localStorage.getItem(selectedTierStorageKey(festivalId));
    if (raw == null) return null;
    const n = Math.round(Number(raw));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function setSelectedTier(tierMin, checked) {
  if (choicesLockedForEstimate()) return;
  if (checked) state.selectedTierMin = tierMin;
  else if (state.selectedTierMin === tierMin) state.selectedTierMin = null;
  enforceOptionLocks();
  persistSelectedTier();
  persistEnabled();
  renderAll();
}

function clearSelections() {
  if (choicesLockedForEstimate()) return;
  state.enabled = {};
  state.extraCash = 0;
  state.selectedTierMin = null;
  persistEnabled();
  persistExtraCash();
  persistSelectedTier();
  renderAll();
}

function giftAmountLabel(gift) {
  if (isVariableAmountGift(gift)) {
    return state.extraCash > 0 ? fmt(state.extraCash) : "Variable";
  }
  if (gift.requiresSponsorThreshold) {
    const threshold = giftSponsorThreshold(gift);
    const label = giftSponsorTierLabel(gift);
    const suffix = gift.amount > 0 ? ` · ${fmt(gift.amount)}` : "";
    return `${label} · ${fmt(threshold)}+${suffix}`;
  }
  if (gift.amount === 0) return "Included";
  return fmt(gift.amount);
}

function selectedGifts() {
  if (!state.data) return [];
  return state.data.gifts.filter((g) => state.enabled[g.id] && isSelectableGift(g));
}

function renderCartBadge() {
  const n =
    selectedGifts().length + (state.extraCash > 0 ? 1 : 0) + (state.selectedTierMin ? 1 : 0);
  const badge = document.getElementById("cart-count");
  badge.textContent = String(n);
  badge.hidden = n === 0;
}

function renderCartModal() {
  const selected = selectedGifts();
  const tier = selectedTier();
  document.getElementById("cart-total").textContent = fmt(cartTotal());
  document.getElementById("cart-clear").disabled =
    selected.length === 0 && !state.extraCash && !tier;

  const listEl = document.getElementById("cart-selection-list");
  const extraGift = variableAmountGift();
  if (!selected.length && !state.extraCash && !tier) {
    listEl.innerHTML =
      `<p class="hint">No features selected yet. Toggle cards to build your sponsorship package.</p>`;
  } else {
    const tierRow = tier
      ? `<li><span>${escapeHtml(tier.label)}</span><span>${tierAmountLabel(tier)}</span></li>`
      : "";
    const rows = selected
      .map(
        (g) =>
          `<li><span>${giftLabel(g)}</span><span>${giftAmountLabel(g)}</span></li>`,
      )
      .join("");
    const extraRow =
      state.extraCash > 0 && extraGift
        ? `<li><span>${giftLabel(extraGift)}</span><span>${fmt(state.extraCash)}</span></li>`
        : "";
    listEl.innerHTML = `<ul class="cart-list">${tierRow}${rows}${extraRow}</ul>`;
  }

  const withBenefits = selected.filter((g) => giftBenefits(g).length);
  const tierBenefitsList = tier ? tierBenefits(tier) : [];
  const global = globalPerkLines();
  const perksEl = document.getElementById("cart-perks");

  if (!global.length && !withBenefits.length && !tierBenefitsList.length) {
    perksEl.innerHTML = `<p class="hint">Select features to see sponsor perks.</p>`;
    return;
  }

  const reached = currentSponsorTier();
  const globalHtml = global.length
    ? `<div class="cart-global-perks">
        <h4>Global perks</h4>
        <p class="cart-tier-note">Recognition tier for your build: <strong>${reached.label}</strong> (${fmt(sponsorTotal())})</p>
        <ul>${global.map((p) => `<li><span class="cart-global-perk-label">${p.label}</span> — ${p.text}</li>`).join("")}</ul>
      </div>`
    : "";

  const tierHtml = tierBenefitsList.length
    ? `<div class="cart-perk-group">
        <h4>${escapeHtml(tier.label)}</h4>
        <ul>${tierBenefitsList.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>
      </div>`
    : "";

  const giftHtml = withBenefits.length
    ? `<div class="cart-perk-groups">
        ${(withBenefits.length || tierHtml) && global.length ? "<h4 class=\"cart-perk-groups-title\">Feature perks</h4>" : ""}
        ${tierHtml}
        ${withBenefits
          .map(
            (g) => `
        <div class="cart-perk-group">
          <h4>${giftLabel(g)}</h4>
          <ul>${giftBenefits(g)
            .map((b) => `<li>${b}</li>`)
            .join("")}</ul>
        </div>`,
          )
          .join("")}
      </div>`
    : tierHtml
      ? `<div class="cart-perk-groups">${global.length ? "<h4 class=\"cart-perk-groups-title\">Feature perks</h4>" : ""}${tierHtml}</div>`
      : "";

  perksEl.innerHTML = globalHtml + giftHtml;
}

function openCartModal() {
  renderCartModal();
  setCartTab("selection");
  document.getElementById("cart-modal").showModal();
}

function setCartTab(tab) {
  state.cartTab = tab;
  document.querySelectorAll(".cart-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.cartTab === tab);
  });
  document.getElementById("cart-selection").classList.toggle("hidden", tab !== "selection");
  document.getElementById("cart-perks").classList.toggle("hidden", tab !== "perks");
}

function renderMeta() {
  const e = state.data.event;
  const attendance = e.attendance != null ? `~${e.attendance.toLocaleString()} attendees` : null;
  const summaryEl = document.getElementById("event-summary");

  if (summaryEl) {
    summaryEl.textContent = [e.venue, e.dates, attendance].filter(Boolean).join(" · ");
  }
  document.title = `Fund The Festival — ${e.name ?? currentFestivalEntry()?.label ?? "Elk Grove Lunar New Year Tết"}`;
}

function renderSectionHints() {
  const entry = currentFestivalEntry();
  const sections = entry?.sections ?? {};
  const { boothUnlockThreshold, boothTierLabel } = getSponsorRules();
  const replaceTokens = (text) =>
    (text ?? "")
      .replace(/\{boothTierLabel\}/g, boothTierLabel)
      .replace(/\{boothThreshold\}/g, fmt(boothUnlockThreshold))
      .replace(/\{preSponsor\}/g, fmt(state.data?.scenario?.vendorRevenue ?? 0))
      .replace(/\{coreTarget\}/g, fmt(coreCardTarget()));

  const coreEl = document.getElementById("core-desc");
  const registryEl = document.getElementById("registry-desc");
  const registryPriorityEl = document.getElementById("registry-priority-desc");
  const registryElectiveEl = document.getElementById("registry-elective-desc");
  const tiersEl = document.getElementById("tiers-desc");
  const optionsEl = document.getElementById("options-desc");
  if (coreEl) coreEl.innerHTML = formatMarkdown(replaceTokens(sections.core) || "");
  if (registryEl) registryEl.innerHTML = formatMarkdown(replaceTokens(sections.registry) || "");
  if (registryPriorityEl) {
    registryPriorityEl.innerHTML = formatMarkdown(
      replaceTokens(sections.registryPriority) ||
        "Family linger and Saturday stage stories — sponsor-funded experiences for the weekend. An item runs when it is funded.",
    );
  }
  if (registryElectiveEl) {
    registryElectiveEl.innerHTML = formatMarkdown(
      replaceTokens(sections.registryElective) ||
        "Other registry stories — funded items run; unfunded ones wait.",
    );
  }
  if (tiersEl) {
    tiersEl.innerHTML = formatMarkdown(
      replaceTokens(sections.tiers) ||
        "Recognition levels based on your total sponsorship. Tier benefits stack with any registry stories you fund.",
    );
  }
  if (optionsEl) optionsEl.innerHTML = formatMarkdown(replaceTokens(sections.options) || "");
}

function displaySponsorTiers() {
  return getSponsorTiers().filter((tier) => tier.min > 0);
}

function tierAmountLabel(tier) {
  return fmt(tier.min);
}

function tierBenefits(tier) {
  const b = tier?.benefits;
  if (!b) return [];
  return Array.isArray(b) ? b : [b];
}

function findSponsorTier(tierMin) {
  return getSponsorTiers().find((tier) => tier.min === tierMin) ?? null;
}

function renderTierModalContent(tierMin) {
  const tier = findSponsorTier(tierMin);
  if (!tier) return;

  const on = state.selectedTierMin === tier.min;
  const benefits = tierBenefits(tier);
  const lockChoices = choicesLockedForEstimate();

  document.getElementById("modal-title").textContent = tier.label;
  document.getElementById("modal-amount").textContent = tierAmountLabel(tier);
  document.getElementById("modal-tabs").hidden = true;
  document.getElementById("modal-funds").classList.add("hidden");
  document.getElementById("modal-guest").classList.remove("hidden");

  const toggleWrap = document.getElementById("modal-toggle-wrap");
  toggleWrap.hidden = false;
  const toggle = document.getElementById("modal-toggle");
  toggle.checked = on;
  toggle.disabled = lockChoices;
  toggle.onchange = () => {
    if (choicesLockedForEstimate()) {
      toggle.checked = state.selectedTierMin === tier.min;
      return;
    }
    setSelectedTier(tier.min, toggle.checked);
    toggle.checked = state.selectedTierMin === tier.min;
  };

  document.getElementById("modal-guest").innerHTML = `
    ${tier.tagline ? `<p class="modal-tagline">${formatMarkdown(tier.tagline)}</p>` : ""}
    ${
      benefits.length
        ? `<p class="modal-benefits-label">Benefits</p><ul class="modal-benefits">${benefits
            .map((b) => `<li>${formatMarkdown(b)}</li>`)
            .join("")}</ul>`
        : ""
    }
  `;
}

function openTierModal(tierMin) {
  const tier = findSponsorTier(tierMin);
  if (!tier) return;

  state.modalGiftId = null;
  state.modalTierMin = tierMin;
  state.modalTab = "guest";
  renderTierModalContent(tierMin);
  document.getElementById("gift-modal").showModal();
}

function bindTierGrid() {
  const el = document.getElementById("tiers-grid");
  if (!el) return;

  el.querySelectorAll("[data-tier-toggle]").forEach((input) => {
    input.onchange = () => setSelectedTier(Number(input.dataset.tierToggle), input.checked);
  });

  el.querySelectorAll(".gift-card").forEach((card) => {
    const tierMin = Number(card.dataset.tierMin);
    const open = () => openTierModal(tierMin);
    card.onclick = (e) => {
      if (e.target.closest("[data-tier-toggle]")) return;
      open();
    };
    card.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    };
  });
}

function renderSponsorTiers() {
  const grid = document.getElementById("tiers-grid");
  if (!grid) return;

  const tiers = displaySponsorTiers();
  if (!tiers.length) {
    grid.innerHTML = "";
    return;
  }

  const lockChoices = choicesLockedForEstimate();

  grid.innerHTML = tiers
    .map((tier) => {
      const on = state.selectedTierMin === tier.min;
      return `<article class="gift-card gift-card--tier${on ? " enabled" : ""}" data-tier-min="${tier.min}" tabindex="0">
      <div class="gift-card-head">
        <div>
          <h3>${escapeHtml(tier.label)}</h3>
          <div class="gift-amount">${tierAmountLabel(tier)}</div>
        </div>
        <label class="toggle-wrap${lockChoices ? " toggle-wrap--disabled" : ""}" onclick="event.stopPropagation()">
          <input type="checkbox" data-tier-toggle="${tier.min}"${on ? " checked" : ""}${lockChoices ? " disabled" : ""} aria-label="Select ${escapeHtml(tier.label)} tier" />
        </label>
      </div>
      ${tier.tagline ? `<p class="gift-tagline">${formatMarkdown(tier.tagline)}</p>` : ""}
    </article>`;
    })
    .join("");

  bindTierGrid();
}

function cashOffsetLabel() {
  return currentFestivalEntry()?.cashOffsetLabel ?? "Cash ops";
}

/** Core ops target = sum of core cards on the grid. Overrides legacy scenario.mvpCap. */
function coreCardTarget() {
  if (!state.data?.gifts) return 0;
  return giftsInCategory(state.data.gifts, "core")
    .filter((g) => (g.amount || 0) > 0)
    .reduce((s, g) => s + g.amount, 0);
}

function coreFundingState() {
  if (!state.data?.scenario) return null;
  const mvpCap = coreCardTarget();
  if (!mvpCap) return null;

  const rawCash = (state.data.scenario.vendorRevenue ?? 0) + confirmedSponsorTotal();
  const cashOffset = Math.min(mvpCap, rawCash);
  /** Earned cash above MVP — still real dollars; credit toward full-vision bar. */
  const cashOverage = Math.max(0, rawCash - mvpCap);
  const sponsorGap = Math.max(0, mvpCap - cashOffset);
  const coreContrib = state.showEstimatedSponsors
    ? state.estimatedCoreGapFill || 0
    : sumEnabled(["core"]) + (state.extraCash || 0);
  const sponsorFill = Math.min(coreContrib, sponsorGap);
  const coreSurplus = coreContrib - sponsorFill;
  const remainingGap = Math.max(0, sponsorGap - sponsorFill);
  /** Toward MVP only (cash clamped) — bar / vision core segment. */
  const fundedTotal = cashOffset + sponsorFill;
  /** Core panel running total — earnéd cash uncapped + sponsor fill into the gap. */
  const runningTotal = rawCash + sponsorFill;

  return {
    mvpCap,
    rawCash,
    cashOffset,
    cashOverage,
    sponsorGap,
    sponsorFill,
    coreSurplus,
    remainingGap,
    fundedTotal,
    runningTotal,
    cashPct: (cashOffset / mvpCap) * 100,
    sponsorPct: (sponsorFill / mvpCap) * 100,
    fundedPct: Math.min(100, (fundedTotal / mvpCap) * 100),
    cashOpsOnly: sponsorGap === 0,
  };
}

function estimatedRevenueData() {
  const er = state.data?.scenario?.estimatedRevenue;
  const confirmed = confirmedCoreSponsors();
  const confirmedTotal = confirmedSponsorTotal();
  const confirmedLines =
    confirmed.length > 0
      ? [
          {
            label: "Confirmed sponsors (core ops)",
            amount: confirmedTotal,
            note: confirmed
              .map((sp) => sp.name || "")
              .filter(Boolean)
              .join(" · "),
          },
        ]
      : [];

  if (er?.lines?.length) {
    const baseLines = er.lines.map((line) => ({ ...line }));
    const lines = [...baseLines, ...confirmedLines];
    const baseTotal = er.total ?? baseLines.reduce((s, l) => s + (Number(l.amount) || 0), 0);
    return {
      ...er,
      title: er.title || "Estimated revenue",
      totalLabel: er.totalLabel || "Total estimated revenue",
      lines,
      total: baseTotal + confirmedTotal,
    };
  }
  const total = (state.data?.scenario?.vendorRevenue ?? 0) + confirmedTotal;
  return {
    total,
    title: "Estimated revenue",
    totalLabel: "Total estimated revenue",
    summary: state.data?.scenario?.label ?? "",
    lines: [{ label: cashOffsetLabel(), amount: state.data?.scenario?.vendorRevenue ?? 0 }, ...confirmedLines],
  };
}

function renderRevenueModal() {
  const er = estimatedRevenueData();
  const body = document.getElementById("revenue-modal-body");
  if (!body) return;

  const rows = er.lines
    .map(
      (line) => `
    <tr>
      <td>${escapeHtml(line.label)}${line.note ? `<span class="revenue-modal-note">${escapeHtml(line.note)}</span>` : ""}</td>
      <td>${fmt(line.amount)}</td>
    </tr>`,
    )
    .join("");

  const totalLabel = er.totalLabel || "Total estimated revenue";
  body.innerHTML = `
    ${er.summary ? `<p class="revenue-modal-summary">${escapeHtml(er.summary)}</p>` : ""}
    <table>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr>
          <th>${escapeHtml(totalLabel)}</th>
          <td>${fmt(er.total ?? er.lines.reduce((s, l) => s + l.amount, 0))}</td>
        </tr>
      </tfoot>
    </table>
  `;

  const titleEl = document.querySelector("#revenue-modal .modal-header h3");
  if (titleEl) {
    titleEl.textContent = er.title || "Estimated revenue";
  }
}

function openRevenueModal() {
  renderRevenueModal();
  document.getElementById("revenue-modal")?.showModal();
}

function renderEstimatedSponsorsModal() {
  const body = document.getElementById("estimated-sponsors-modal-body");
  if (!body) return;
  const sponsors = state.estimatedSponsors?.sponsors ?? [];
  if (!sponsors.length) {
    body.innerHTML = `<p class="hint">No estimated sponsors loaded.</p>`;
    return;
  }

  const tiers = [...getSponsorTiers()].sort((a, b) => (b.min || 0) - (a.min || 0));
  const byTier = new Map(tiers.map((t) => [t.label, []]));
  const below = [];

  const displayName = (sp) => {
    const name = sp?.name;
    if (!name) return "";
    const confirmed = String(sp?.status || "").toLowerCase() === "confirmed";
    return confirmed ? `${name} 🏆` : name;
  };

  for (const sp of sponsors) {
    const name = displayName(sp);
    if (!name) continue;
    const amount = Number(sp.amount) || 0;
    // Optional `tier` override (e.g. SMUD Silver recognition at $2,500 cash).
    const overrideLabel =
      typeof sp.tier === "string" && sp.tier.trim() ? sp.tier.trim() : null;
    if (overrideLabel && byTier.has(overrideLabel)) {
      byTier.get(overrideLabel).push(name);
      continue;
    }
    if (amount < (tiers[tiers.length - 1]?.min || 0)) {
      below.push(name);
      continue;
    }
    const tier = sponsorTierForTotal(amount);
    byTier.get(tier.label)?.push(name);
  }

  const sections = [];
  for (const tier of tiers) {
    const names = [...new Set(byTier.get(tier.label) || [])].sort((a, b) => a.localeCompare(b));
    if (!names.length) continue;
    sections.push(`<section class="estimated-sponsors-tier">
      <h4 class="estimated-sponsors-tier__label">${escapeHtml(tier.label)}</h4>
      <p class="estimated-sponsors-tier__names">${names.map((n) => escapeHtml(n)).join(" • ")}</p>
    </section>`);
  }
  if (below.length) {
    const names = [...new Set(below)].sort((a, b) => a.localeCompare(b));
    sections.push(`<section class="estimated-sponsors-tier">
      <h4 class="estimated-sponsors-tier__label">Other</h4>
      <p class="estimated-sponsors-tier__names">${names.map((n) => escapeHtml(n)).join(" • ")}</p>
    </section>`);
  }

  body.innerHTML = sections.join("") || `<p class="hint">No estimated sponsors loaded.</p>`;
}

function openEstimatedSponsorsModal() {
  renderEstimatedSponsorsModal();
  document.getElementById("estimated-sponsors-modal")?.showModal();
}

function renderCoreProgress() {
  const core = coreFundingState();
  const labelEl = document.getElementById("core-label");
  const neededLabelEl = document.getElementById("core-needed-label");
  const barEl = document.getElementById("core-progress-bar");
  const fundedEl = document.getElementById("core-funded-value");
  const targetEl = document.getElementById("core-target-value");
  if (!core || !labelEl || !neededLabelEl || !barEl || !fundedEl || !targetEl) return;

  const pct = Math.min(100, Math.round(core.fundedPct));

  labelEl.textContent = `Est. revenue ${fmt(core.rawCash)}`;
  neededLabelEl.textContent =
    core.remainingGap === 0 ? "✓ Target met" : `${fmt(core.remainingGap)} to go`;
  neededLabelEl.classList.toggle("progress-metric-value--closed", core.remainingGap === 0);

  barEl.setAttribute("aria-valuenow", String(pct));
  barEl.setAttribute("aria-valuemin", "0");
  barEl.setAttribute("aria-valuemax", "100");
  barEl.innerHTML = `
    <div class="progress-seg funded" style="width:${core.fundedPct}%" title="Core funded"></div>
  `;

  fundedEl.textContent = fmt(core.runningTotal);
  targetEl.textContent = fmt(core.mvpCap);
}

function renderProgress() {
  const vision = festivalVisionState();
  if (!vision) return;

  const { mvpCap, target, stretch, financed, toGo, toStretch } = vision;

  document.getElementById("vision-label").textContent = `Core ops ${fmt(mvpCap)}`;

  const toGoEl = document.getElementById("vision-to-go-label");
  toGoEl.textContent = toGo === 0 ? "✓ Target met" : `${fmt(toGo)} to go`;
  toGoEl.classList.toggle("progress-metric-value--closed", toGo === 0);

  const toStretchEl = document.getElementById("vision-to-stretch-label");
  toStretchEl.textContent = toStretch === 0 ? "✓ Stretch met" : `${fmt(toStretch)} to stretch`;
  toStretchEl.classList.toggle("progress-metric-value--closed", toStretch === 0);

  const fundedPct = stretch > 0 ? (financed / stretch) * 100 : 0;
  const toGoPct = stretch > 0 ? (toGo / stretch) * 100 : 0;
  const stretchGapPct = stretch > 0 ? Math.max(0, 100 - fundedPct - toGoPct) : 0;

  document.getElementById("progress-bar").innerHTML = `
    <div class="progress-seg funded" style="width:${fundedPct}%" title="Funded toward lead ask"></div>
    <div class="progress-seg core-unfunded" style="width:${toGoPct}%" title="To Target"></div>
    <div class="progress-seg vision-unfunded" style="width:${stretchGapPct}%" title="To Stretch (electives)"></div>
  `;

  document.getElementById("vision-total-value").textContent = fmt(financed);
  document.getElementById("vision-target-value").textContent = fmt(target);
  document.getElementById("vision-stretch-value").textContent = fmt(stretch);
}

function giftLabel(gift) {
  return gift.emoji ? `${gift.emoji} ${gift.name}` : gift.name;
}

function variableAmountCardHtml(gift) {
  const on = state.extraCash > 0;
  const gapHint = boothGapHint();
  return `
    <article class="gift-card gift-card--variable${on ? " enabled" : ""}${estimatedSponsorCardClass(gift.id)}" data-id="${gift.id}" tabindex="0">
      <div class="gift-card-head">
        <div>
          <h3>${gift.name}</h3>
          <div class="gift-amount">${giftAmountLabel(gift)}</div>
        </div>
        <div class="gift-card-variable" onclick="event.stopPropagation()">
          <label class="gift-variable-label" for="variable-amount-${gift.id}">$</label>
          <input
            type="number"
            id="variable-amount-${gift.id}"
            class="gift-variable-input"
            data-variable-amount
            min="0"
            step="1"
            placeholder="0"
            value="${state.extraCash ? state.extraCash : ""}"
            inputmode="numeric"
            aria-label="Additional amount"
          />
        </div>
      </div>
      ${gift.tagline ? `<p class="gift-tagline">${formatMarkdown(gift.tagline)}</p>` : ""}
      ${giftCohortsHtml(gift)}
      ${gapHint ? `<p class="gift-gap-hint">${gapHint}</p>` : ""}
      ${estimatedSponsorTagsHtml(gift.id)}
    </article>
  `;
}

function giftCardHtml(gift) {
  if (isVariableAmountGift(gift)) return variableAmountCardHtml(gift);
  const selectable = isSelectableGift(gift);
  const on = selectable && !!state.enabled[gift.id];
  const unlocked = isOptionUnlocked(gift);
  const lockChoices = choicesLockedForEstimate();
  const includedByTier =
    (gift.id === "sponsor_booth" && boothIncludedByTier()) ||
    (gift.id === "premium_sponsor_booth" && premiumBoothIncludedByTier());
  const toggleLocked = !unlocked || lockChoices || includedByTier;
  return `
    <article class="gift-card${on ? " enabled" : ""}${selectable && !unlocked ? " locked" : ""}${selectable ? "" : " gift-card--readonly"}${estimatedSponsorCardClass(gift.id)}" data-id="${gift.id}" tabindex="0">
      <div class="gift-card-head">
        <div>
          <h3>${gift.emoji ? `<span class="gift-emoji">${gift.emoji}</span>` : ""}${escapeHtml(gift.name)}</h3>
          <div class="gift-amount">${giftAmountLabel(gift)}</div>
        </div>
        ${
          selectable
            ? `<label class="toggle-wrap${toggleLocked ? " toggle-wrap--disabled" : ""}" onclick="event.stopPropagation()">
          <input type="checkbox" data-toggle="${gift.id}"${on ? " checked" : ""}${toggleLocked ? " disabled" : ""} aria-label="Fund ${escapeHtml(gift.name)}" />
        </label>`
            : ""
        }
      </div>
      ${gift.tagline ? `<p class="gift-tagline">${formatMarkdown(gift.tagline)}</p>` : ""}
      ${giftCohortsHtml(gift)}
      ${
        giftFundedByConfirmed(gift)
          ? `<p class="gift-gap-hint">Funded by ${escapeHtml(confirmedGiftSponsors(gift.id).map((sp) => sp.name).join(" · "))}</p>`
          : ""
      }
      ${includedByTier ? `<p class="gift-gap-hint">Included with your selected tier</p>` : ""}
      ${estimatedSponsorTagsHtml(gift.id)}
    </article>
  `;
}

function bindGiftGridEl(el, gifts, { category = null, preserveVariableFocus = false } = {}) {
  if (!el) return;

  const activeVar =
    preserveVariableFocus && document.activeElement?.matches?.("[data-variable-amount]")
      ? document.activeElement
      : null;
  const selStart = activeVar?.selectionStart ?? null;
  const selEnd = activeVar?.selectionEnd ?? null;

  el.innerHTML = gifts.map(giftCardHtml).join("");

  el.querySelectorAll("[data-variable-amount]").forEach((input) => {
    input.oninput = () => setExtraCash(input.value);
    input.onclick = (e) => e.stopPropagation();
  });

  if (activeVar) {
    const next = el.querySelector("[data-variable-amount]");
    if (next) {
      next.focus();
      if (selStart != null && selEnd != null) {
        try {
          next.setSelectionRange(selStart, selEnd);
        } catch {
          /* ignore */
        }
      }
    }
  }

  el.querySelectorAll(".gift-card").forEach((card) => {
    const id = card.dataset.id;
    const open = () => openModal(id);
    card.onclick = (e) => {
      if (e.target.closest("[data-toggle]")) return;
      open();
    };
    card.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    };
  });

  el.querySelectorAll("[data-toggle]").forEach((input) => {
    input.onchange = () => setGiftEnabled(input.dataset.toggle, input.checked);
  });

  if (category === "secondary") {
    const panel = document.getElementById("secondary-panel");
    if (panel) panel.hidden = gifts.length === 0;
  }
}

function bindGiftGrid(containerId, category) {
  const gifts = giftsInCategory(state.data.gifts, category);
  const el = document.getElementById(containerId);
  bindGiftGridEl(el, gifts, {
    category,
    preserveVariableFocus: category === "options",
  });
}

/** High Priority grid: impact order (higher impactOrder = more flagship). */
function comparePriorityGifts(a, b) {
  return compareGifts(a, b, "registry");
}

/** Electives: keep stage performances consecutive, then other electives by impact/cohort. */
function compareElectiveGifts(a, b) {
  const stageA = a.electiveGroup === "stage" ? 0 : 1;
  const stageB = b.electiveGroup === "stage" ? 0 : 1;
  if (stageA !== stageB) return stageA - stageB;
  if (stageA === 0) {
    const sa = a.sortOrder ?? 0;
    const sb = b.sortOrder ?? 0;
    if (sa !== sb) return sa - sb;
    return (a.name || "").localeCompare(b.name || "");
  }
  return compareGifts(a, b, "registry");
}

/** Registry = one financial bucket, two UI lanes (High Priority vs Elective). */
function bindRegistryGrids() {
  const all = giftsInCategory(state.data.gifts, "registry").filter(giftMatchesCohortFilters);
  const priority = all.filter((g) => g.priority).sort(comparePriorityGifts);
  const elective = all.filter((g) => !g.priority).sort(compareElectiveGifts);
  bindGiftGridEl(document.getElementById("registry-priority-grid"), priority);
  bindGiftGridEl(document.getElementById("registry-elective-grid"), elective);

  const priTitle = document.getElementById("registry-priority-title");
  const priDesc = document.getElementById("registry-priority-desc");
  const priGrid = document.getElementById("registry-priority-grid");
  const eleTitle = document.getElementById("registry-elective-title");
  const eleDesc = document.getElementById("registry-elective-desc");
  const eleGrid = document.getElementById("registry-elective-grid");
  const emptyEl = document.getElementById("registry-filter-empty");
  if (priTitle) priTitle.hidden = priority.length === 0;
  if (priDesc) priDesc.hidden = priority.length === 0;
  if (priGrid) priGrid.hidden = priority.length === 0;
  if (eleTitle) eleTitle.hidden = elective.length === 0;
  if (eleDesc) eleDesc.hidden = elective.length === 0;
  if (eleGrid) eleGrid.hidden = elective.length === 0;
  if (emptyEl) emptyEl.hidden = !(state.cohortFilters.size && priority.length === 0 && elective.length === 0);
}

function renderModalContent(giftId) {
  const gift = state.data.gifts.find((g) => g.id === giftId);
  if (!gift) return;

  const unlocked = isOptionUnlocked(gift);
  const selectable = isSelectableGift(gift);
  const variable = isVariableAmountGift(gift);
  const includedByTier =
    (gift.id === "sponsor_booth" && boothIncludedByTier()) ||
    (gift.id === "premium_sponsor_booth" && premiumBoothIncludedByTier());

  document.getElementById("modal-title").textContent = giftLabel(gift);
  document.getElementById("modal-amount").textContent = giftAmountLabel(gift);
  const toggleWrap = document.getElementById("modal-toggle-wrap");
  toggleWrap.hidden = !selectable || variable;
  const toggle = document.getElementById("modal-toggle");
  toggle.checked = !!state.enabled[giftId];
  toggle.disabled = !selectable || !unlocked || choicesLockedForEstimate() || includedByTier;
  toggle.onchange = () => {
    if (choicesLockedForEstimate() || includedByTier) {
      toggle.checked = !!state.enabled[giftId];
      return;
    }
    if (!unlocked) {
      toggle.checked = false;
      return;
    }
    setGiftEnabled(giftId, toggle.checked);
    toggle.checked = !!state.enabled[giftId];
  };

  const benefits = giftBenefits(gift);
  const gapHint = variable ? boothGapHint() : "";
  const notice = includedByTier
    ? unlockNotice(gift)
    : !unlocked && !variable
      ? unlockNotice(gift)
      : "";
  document.getElementById("modal-guest").innerHTML = `
    ${
      variable
        ? `<div class="modal-variable-amount" onclick="event.stopPropagation()">
      <label for="modal-variable-amount-input">Your amount</label>
      <div class="gift-variable-input-row">
        <span class="gift-variable-prefix">$</span>
        <input
          type="number"
          id="modal-variable-amount-input"
          min="0"
          step="1"
          placeholder="0"
          value="${state.extraCash ? state.extraCash : ""}"
          inputmode="numeric"
        />
      </div>
      ${gapHint ? `<p class="gift-gap-hint">${gapHint}</p>` : ""}
    </div>`
        : ""
    }
    ${gift.tagline ? `<p class="modal-tagline">${formatMarkdown(gift.tagline)}</p>` : ""}
    ${giftCohortsHtml(gift)}
    ${estimatedSponsorTagsHtml(gift.id)}
    ${notice ? `<p class="modal-unlock-notice">${notice}</p>` : ""}
    ${
      benefits.length
        ? `<p class="modal-benefits-label">Benefits</p><ul class="modal-benefits">${benefits.map((b) => `<li>${formatMarkdown(b)}</li>`).join("")}</ul>`
        : ""
    }
  `;

  if (variable) {
    document.getElementById("modal-variable-amount-input").oninput = (e) => {
      setExtraCash(e.target.value);
    };
  }

  const rows = gift.lineItems
    .map((li) => `<tr><td>${formatMarkdown(li.label)}</td><td>${li.amount ? fmt(li.amount) : "Included"}</td></tr>`)
    .join("");
  document.getElementById("modal-funds").innerHTML = `
    <table>
      <thead><tr><th>Line item</th><th>Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function openModal(giftId) {
  state.modalGiftId = giftId;
  state.modalTierMin = null;
  state.modalTab = "guest";
  const gift = state.data.gifts.find((g) => g.id === giftId);
  if (!gift) return;

  document.getElementById("modal-tabs").hidden = false;
  renderModalContent(giftId);
  setModalTab("guest");
  document.getElementById("gift-modal").showModal();
}

function setModalTab(tab) {
  if (state.modalTierMin != null) return;
  state.modalTab = tab;
  document.querySelectorAll(".gift-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.giftTab === tab);
  });
  document.getElementById("modal-guest").classList.toggle("hidden", tab !== "guest");
  document.getElementById("modal-funds").classList.toggle("hidden", tab !== "funds");
}

function renderAll() {
  enforceOptionLocks();
  renderSectionHints();
  renderCoreProgress();
  renderProgress();
  renderSponsorTiers();
  renderCartBadge();
  if (document.getElementById("cart-modal").open) {
    renderCartModal();
  }
  bindGiftGrid("core-grid", "core");
  renderCohortFilters();
  bindRegistryGrids();
  bindGiftGrid("options-grid", "options");
  bindGiftGrid("secondary-grid", "secondary");
  if (document.getElementById("gift-modal").open) {
    if (state.modalTierMin != null) {
      renderTierModalContent(state.modalTierMin);
    } else if (state.modalGiftId) {
      const typingVariable = document.activeElement?.id === "modal-variable-amount-input";
      if (!typingVariable) {
        document.getElementById("modal-tabs").hidden = false;
        renderModalContent(state.modalGiftId);
        setModalTab(state.modalTab);
      }
    }
  }
}

function resolveInitialFestivalId(manifest) {
  const ids = new Set(manifest.festivals.map((f) => f.id));
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("festival");
    if (fromUrl && ids.has(fromUrl)) return fromUrl;
  } catch {
    /* ignore */
  }
  try {
    const stored = localStorage.getItem(FESTIVAL_ID_KEY);
    if (stored && ids.has(stored)) return stored;
  } catch {
    /* ignore */
  }
  if (manifest.default && ids.has(manifest.default)) return manifest.default;
  return manifest.festivals[0]?.id ?? null;
}

function persistFestivalId() {
  if (!state.festivalId) return;
  try {
    localStorage.setItem(FESTIVAL_ID_KEY, state.festivalId);
  } catch {
    /* ignore */
  }
}

function syncFestivalSelect() {
  const select = document.getElementById("festival-select");
  if (!select || !state.manifest) return;
  const festivals = state.manifest.festivals ?? [];
  if (festivals.length <= 1) {
    select.hidden = true;
    select.setAttribute("aria-hidden", "true");
    return;
  }
  select.hidden = false;
  select.removeAttribute("aria-hidden");
  select.innerHTML = festivals
    .map((f) => `<option value="${f.id}">${f.label}</option>`)
    .join("");
  select.value = state.festivalId;
}

async function loadEstimatedSponsorsData(entry) {
  state.estimatedSponsors = null;
  state.estimatedSponsorMap = {};
  state.estimatedSponsorDollars = {};
  state.estimatedCoreGapFill = 0;
  if (!entry?.estimatedSponsorsFile) return;

  try {
    const res = await fetch(entry.estimatedSponsorsFile, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.estimatedSponsors = await res.json();
    const allocated = computeEstimatedSponsorMap(
      state.data.gifts,
      state.estimatedSponsors,
      state.data?.scenario?.vendorRevenue ?? 0,
    );
    state.estimatedSponsorMap = allocated.names;
    state.estimatedSponsorDollars = allocated.dollars;
    state.estimatedCoreGapFill = allocated.coreGapFill || 0;
  } catch {
    state.estimatedSponsors = null;
    state.estimatedSponsorMap = {};
    state.estimatedSponsorDollars = {};
    state.estimatedCoreGapFill = 0;
  }
}

async function loadFestivalData(festivalId) {
  const entry = state.manifest.festivals.find((f) => f.id === festivalId);
  if (!entry) throw new Error(`Unknown festival: ${festivalId}`);

  const res = await fetch(entry.file, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status} loading ${entry.file}`);

  state.festivalId = festivalId;
  state.data = await res.json();
  state.enabled = loadEnabledFromStorage(festivalId, state.data.gifts.map((g) => g.id));
  state.extraCash = loadExtraCashFromStorage(festivalId);
  state.modalGiftId = null;
  state.modalTierMin = null;
  state.selectedTierMin = loadSelectedTierFromStorage(festivalId);
  if (state.selectedTierMin != null && !findSponsorTier(state.selectedTierMin)) {
    state.selectedTierMin = null;
  }
  state.showEstimatedSponsors = loadEstimatedSponsorsToggle(festivalId);
  enforceOptionLocks();
  persistEnabled();
  persistExtraCash();
  persistFestivalId();
  await loadEstimatedSponsorsData(entry);
  if (!entry.estimatedSponsorsFile) state.showEstimatedSponsors = false;
  syncFestivalSelect();
  syncEstimatedSponsorsFooter();
  renderMeta();
  renderAll();
}

async function switchFestival(festivalId) {
  if (!state.manifest || festivalId === state.festivalId) return;
  persistEnabled();
  persistExtraCash();
  await loadFestivalData(festivalId);
}

async function init() {
  initTheme();
  document.querySelectorAll(".gift-tab").forEach((t) => {
    t.onclick = () => setModalTab(t.dataset.giftTab);
  });
  document.querySelectorAll(".cart-tab").forEach((t) => {
    t.onclick = () => setCartTab(t.dataset.cartTab);
  });
  document.getElementById("cart-btn").onclick = openCartModal;
  document.getElementById("cart-clear").onclick = clearSelections;
  document.getElementById("revenue-info-btn").onclick = openRevenueModal;
  const estimatedToggle = document.getElementById("estimated-sponsors-toggle");
  if (estimatedToggle) {
    estimatedToggle.onchange = () => setShowEstimatedSponsors(estimatedToggle.checked);
  }
  const estimatedInfoBtn = document.getElementById("estimated-sponsors-info-btn");
  if (estimatedInfoBtn) {
    estimatedInfoBtn.onclick = openEstimatedSponsorsModal;
  }

  try {
    const manifestRes = await fetch("../data/festivals.json", { cache: "no-store" });
    if (!manifestRes.ok) throw new Error(`HTTP ${manifestRes.status} loading festivals.json`);
    state.manifest = await manifestRes.json();

    const festivalId = resolveInitialFestivalId(state.manifest);
    if (!festivalId) throw new Error("No festivals configured");

    syncFestivalSelect();
    const select = document.getElementById("festival-select");
    select.onchange = () => switchFestival(select.value);

    await loadFestivalData(festivalId);
  } catch (err) {
    document.querySelector(".page").innerHTML = `
      <p class="error">Could not load festival data. Run from a local server:<br>
      <code>cd "Sites/eglny" && python3 -m http.server 8766</code><br>
      Then open http://localhost:8766/fund-the-festival/<br><br>${err.message}</p>`;
  }
}

init();
