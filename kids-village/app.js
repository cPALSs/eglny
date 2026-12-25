import { initHomeRulePets } from "/cube-pets.js";

const { initPageShell, loadSiteData, setPageTitle, revealPage, escapeHtml, mountFooter, loadJsonData, renderHomeTiles, initHomePreviewTrains, initHomeHighlights, initHomeReveal, initHomeFaceFit } = window.EglnySite;

async function init() {
  initPageShell("kids-village");
  try {
    const site = await loadSiteData();
    setPageTitle(site, "Kids Village");
    mountFooter(site);
    const page = await loadJsonData("data/kids-village.json");
    const lineup = await loadJsonData("data/lineup-2027.json");
    // Kids Show slides are the homepage's own acts, so the two pages stay in step.
    page.tiles.forEach((tile) => {
      if (tile.acts) tile.slides = tile.acts.map((name) => lineup.acts.find((act) => act.name === name)).filter(Boolean);
    });
    // The food strip shows only the menu items this page names as kid-friendly.
    const dishes = new Set(page.tiles.flatMap((tile) => tile.dishes ?? []));
    const menu = await loadJsonData("data/food-menu-2027.json").catch(() => null);
    const foodMenu = { vendors: (menu?.vendors ?? []).map((vendor) => ({ ...vendor, items: (vendor.items ?? []).filter((item) => dishes.has(item.name)) })) };
    const tiles = document.getElementById("kvTiles");
    tiles.innerHTML = renderHomeTiles({ site: { homeTiles: page.tiles }, foodMenu });
    page.tiles.filter((tile) => tile.logo).forEach(({ id, logo }) => {
      tiles.querySelector(`#${id} .home-tile-copy`)?.insertAdjacentHTML(
        "beforeend",
        `<a class="kv-presenter" href="${escapeHtml(logo.href)}" target="_blank" rel="noopener"><img class="kv-on-dark" src="${escapeHtml(logo.src)}" alt="${escapeHtml(logo.alt)}" /><img class="kv-on-light" src="${escapeHtml(logo.lightSrc)}" alt="${escapeHtml(logo.alt)}" /></a>`,
      );
    });
    // The Kids Show presenter section heads its slideshow, inside the stage that sticks on scroll.
    const showHeader = tiles.querySelector("#kids-show");
    if (showHeader) {
      tiles.querySelector("#kids-show-acts .home-pinned-stage")?.prepend(showHeader);
      // The slideshow is locked to dark, so the header keeps the page theme of its own.
      const syncShowHeaderTheme = () => {
        showHeader.setAttribute("data-ls-theme", "vermillion");
        showHeader.setAttribute("data-ls-scheme", document.documentElement.getAttribute("data-ls-scheme") || "auto");
      };
      syncShowHeaderTheme();
      new MutationObserver(syncShowHeaderTheme).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-ls-scheme"],
      });
    }
    // The Take home cards are bigger than the strip's default circles; ask for sharper images.
    tiles.querySelectorAll("#treasures .home-preview-train-crop img").forEach((img) => {
      if (img.srcset) img.sizes = "15rem";
      else img.src = img.dataset.fullSrc;
    });
    initHomePreviewTrains(tiles);
    initHomeHighlights(tiles);
    initHomeReveal(tiles);
    initHomeFaceFit?.(tiles);
    // Cube pets walk the rules between sections and above the footer, as on the homepage,
    // except the rule right under the Kids Show slideshow.
    initHomeRulePets("#kvTiles > .home-tile:not(#see-and-do)").catch((err) => console.warn("Cube pets could not start", err));
  } catch (err) {
    console.warn(err);
    document.title = "Kids Village — Elk Grove Lunar New Year Tết";
  }
  if (typeof revealPage === "function") revealPage();
}

init().catch((err) => {
  document.getElementById("main").innerHTML = `<p class="error-panel">${escapeHtml?.(err.message) ?? err.message}</p>`;
  if (typeof revealPage === "function") revealPage();
});
