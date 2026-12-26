/**
 * Vista completa de Economía de Sala, Tienda (8 bolsillos), Inventario,
 * Minijuegos (Ruleta CS:GO, Rasca y Gana, Gachapón), Misiones Autoverificadas,
 * Reto Diario (Clásico / Pixel / Pokédex / Silueta) e Intercambios Web.
 */

import {
  SHOP_POCKETS,
  SHOP_CATALOG,
  ROULETTE_RARITIES,
  ROULETTE_PRIZES,
  SCRATCH_PRIZES,
  GACHAPON_LETTERS,
  getEconomyItemSpriteUrl,
} from "../data/economyCatalog.js";
import {
  getUtcDayKey,
  getUtcResetCountdown,
  evaluateAutoMissions,
  compareClassicGuess,
  getAvailableTradeTokens,
  getPreviewPoolItems,
} from "../services/economyService.js";
import { NATURES, TYPE_META } from "../constants.js";

function _ecoUiEsc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function _ecoUiFormatTime(ts) {
  const n = Number(ts);
  if (!Number.isFinite(n) || n <= 0) return "";
  try {
    return new Date(n).toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function _ecoUiPocketIcon(pocketId) {
  return SHOP_POCKETS.find((p) => p.id === pocketId)?.icon || "📦";
}

function _ecoUiAttachTypeChip(t) {
  if (!t || t === "Ninguno") return `<span class="dd-sub">Ninguno</span>`;
  const m = TYPE_META[t];
  if (!m) return _ecoUiEsc(t);
  return `<span class="type-badge type-sm" style="background:${m.color};color:${m.text}">${_ecoUiEsc(m.es)}</span>`;
}

function _ecoUiRenderItemThumb(itemOrId, pocket, sizeClass = "") {
  const esc = _ecoUiEsc;
  if (
    itemOrId &&
    typeof itemOrId === "object" &&
    itemOrId.action === "open_egg" &&
    itemOrId.opened &&
    itemOrId.revealed?.id
  ) {
    return `<span class="eco-item-thumb ${sizeClass}"><img data-eco-sp="${esc(itemOrId.revealed.id)}" alt="" class="eco-item-img" /></span>`;
  }
  const url = getEconomyItemSpriteUrl(itemOrId);
  if (!url) {
    return `<span class="eco-item-thumb ${sizeClass}"><span class="eco-item-fallback">${_ecoUiPocketIcon(pocket)}</span></span>`;
  }
  return `<span class="eco-item-thumb ${sizeClass}"><img src="${esc(url)}" alt="" class="eco-item-img" loading="lazy" decoding="async" data-eco-item-img="1" /><span class="eco-item-fallback hidden">${_ecoUiPocketIcon(pocket)}</span></span>`;
}

function _ecoUiAttachSprites(root, byId, attachSprite) {
  root.querySelectorAll("img[data-eco-sp]").forEach((img) => {
    const sp = byId.get(img.dataset.ecoSp);
    if (sp && attachSprite) {
      attachSprite(img, sp, img.dataset.ecoShiny === "1", false);
    }
  });
  root.querySelectorAll("img[data-eco-item-img]").forEach((img) => {
    const markPixel = () => {
      if (img.naturalWidth > 0 && img.naturalWidth <= 40) {
        img.classList.add("is-pixel-art");
      }
    };
    const showFallback = () => {
      img.classList.add("hidden");
      const fb = img.parentElement?.querySelector(".eco-item-fallback");
      if (fb) fb.classList.remove("hidden");
    };
    if (img.complete) {
      if (img.naturalWidth > 0) markPixel();
      else showFallback();
    } else {
      img.addEventListener("load", markPixel, { once: true });
      img.addEventListener("error", showFallback, { once: true });
    }
  });
}

function _ecoUiRenderWalletAndTabs(ctx, missionsRows) {
  const eco = ctx.locke.economy;
  const unusedInv = eco.inventory.filter((x) => !x.used).length;
  const claimableMissions = missionsRows.filter((r) => r.claimable).length;
  const day = getUtcDayKey();
  const dcSolved =
    eco.dailyChallenge.day === day
      ? ["classic", "pixel", "pokedex", "silhouette"].filter((k) => eco.dailyChallenge.modes[k]?.solved).length
      : 0;
  const dailyReady = eco.dailyChallenge.day === day && dcSolved === 4 && !eco.dailyChallenge.claimed;
  const badgeCnt = Array.isArray(ctx.locke.tracker?.badges) ? ctx.locke.tracker.badges.filter(Boolean).length : 0;
  const leagueReady = badgeCnt >= 8 && !eco.leagueRewarded && (Number(eco.config?.coinsPerLeague) || 0) > 0;
  const missionsBadge = claimableMissions + (dailyReady ? 1 : 0) + (leagueReady ? 1 : 0);
  const freeMode = !eco.config.tradesUseTokens;

  let contextPill = "";
  if (ctx.subtab === "trades") {
    contextPill = freeMode
      ? `<span class="meta-pill guide-active-pill">🟢 Sin tokens (gratis)</span>`
      : `<span class="meta-pill" title="Tokens de intercambio (General · Directo/Donar · Misterioso)">🎟️ ${eco.tokens.general} Gen · ${eco.tokens.direct} Dir · ${eco.tokens.mystery} Mist</span>`;
  } else if (ctx.subtab === "minigames") {
    contextPill = `<span class="meta-pill">🎰 ${eco.bonusSpins} bonus · 🎫 ${eco.scratchTickets} rascas</span>`;
  } else if (ctx.subtab === "inventory") {
    contextPill = `<span class="meta-pill">🎒 ${unusedInv} sin usar</span>`;
  } else if (ctx.subtab === "missions" && missionsBadge > 0) {
    contextPill = `<span class="meta-pill eco-pill-ready">🎁 ${missionsBadge} lista(s) para canjear</span>`;
  } else if (ctx.subtab === "shop" && unusedInv > 0) {
    contextPill = `<span class="meta-pill">🎒 ${unusedInv} en inventario</span>`;
  }

  const showCountdown = ctx.subtab === "missions" || ctx.subtab === "minigames";

  return `
    <div class="eco-status-strip">
      <div class="eco-wallet-pills">
        <span class="eco-coin-pill">₽ <strong>${Number(eco.coins) || 0}</strong></span>
        ${contextPill}
      </div>
      <div class="eco-wallet-right">
        ${
          showCountdown
            ? `<span class="meta-pill" title="La tirada gratis diaria de la Ruleta y el Reto Diario se reinician a las 00:00 (hora local)">
                🕒 Reset 00:00: <span id="eco-utc-countdown">${getUtcResetCountdown()}</span>
              </span>`
            : ""
        }
        <span class="meta-pill ${ctx.isOnline ? "guide-active-pill" : ""}">
          ${ctx.isOnline ? "🟢 Sala online" : "💾 Local"}
        </span>
      </div>
    </div>
  `;
}

function _ecoUiRenderRedeemGuide(guide) {
  if (!guide || !guide.title) return "";
  const esc = _ecoUiEsc;
  const steps = Array.isArray(guide.steps) ? guide.steps : [];
  const actions = Array.isArray(guide.actions) ? guide.actions : [];
  return `
    <div class="eco-redeem-guide-card" role="status" aria-live="polite">
      <div class="eco-redeem-guide-head">
        <div>
          <strong>${esc(guide.title)}</strong>
          ${guide.subtitle ? `<div class="dd-sub">${esc(guide.subtitle)}</div>` : ""}
        </div>
        <button type="button" class="mini-btn" id="btn-eco-close-guide" aria-label="Cerrar guía de canje">✕ Entendido</button>
      </div>
      ${
        steps.length > 0
          ? `<ol class="eco-redeem-guide-steps">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`
          : ""
      }
      ${
        actions.length > 0
          ? `<div class="eco-redeem-guide-actions">${actions
              .map(
                (a, idx) =>
                  `<button type="button" class="btn ${idx === 0 ? "btn-primary" : "btn-ghost"} btn-sm" data-eco-guide-nav="${idx}">${esc(a.label)}</button>`
              )
              .join("")}</div>`
          : ""
      }
    </div>
  `;
}

function _ecoUiRenderShop(ctx) {
  const esc = _ecoUiEsc;
  const eco = ctx.locke.economy;
  const cfg = eco.config;
  const q = (ctx.shopQuery || "").trim().toLowerCase();
  const affordableOnly = Boolean(ctx.shopAffordableOnly);
  const filtered = SHOP_CATALOG.filter((it) => {
    if (it.hiddenInShop) return false;
    const matchPocket = ctx.shopPocket === "all" || it.pocket === ctx.shopPocket;
    const matchQ = !q || it.name.toLowerCase().includes(q) || (it.desc || "").toLowerCase().includes(q);
    const matchAffordable = !affordableOnly || it.price <= eco.coins;
    return matchPocket && matchQ && matchAffordable;
  });

  const pocketsHtml = SHOP_POCKETS.map(
    (p) => `
      <button type="button" class="mini-btn ${ctx.shopPocket === p.id ? "active" : ""}" data-eco-pocket="${p.id}">
        ${p.icon} ${esc(p.label)}
      </button>
    `
  ).join("");

  const cardsHtml =
    filtered.length === 0
      ? `<p class="card-desc">No hay objetos que coincidan con el filtro.</p>`
      : filtered
          .map((it) => {
            const canAfford = eco.coins >= it.price;
            const alreadyOwnedKey = it.pocket === "key" && eco.inventory.some((x) => !x.used && x.itemId === it.id);
            const tags = [];
            if (it.bb2ItemId) tags.push(`<span class="eco-tag is-bb2">Canjeable BB2</span>`);
            if (it.directEffect) tags.push(`<span class="eco-tag is-direct">Efecto directo</span>`);
            if (it.action === "instant") tags.push(`<span class="eco-tag is-instant">Instantáneo</span>`);
            if (it.webOnly) tags.push(`<span class="eco-tag is-web">Solo Web</span>`);
            const showEye = Boolean(it.previewPool) && it.id !== "random_egg";

            const isHi = Boolean(ctx.shopHighlightId && ctx.shopHighlightId === it.id);
            return `
              <article class="shop-card${isHi ? " is-shop-highlight" : ""}" data-shop-card="${esc(it.id)}">
                <div class="shop-card-head">
                  ${_ecoUiRenderItemThumb(it, it.pocket)}
                  <div class="shop-card-title-wrap">
                    <strong>${esc(it.name)}</strong>
                    <div class="shop-tags">${tags.join("")}</div>
                  </div>
                  ${
                    showEye
                      ? `<button type="button" class="mini-btn shop-eye-btn" data-eco-preview="${esc(it.id)}" title="Ver objetos posibles">👁</button>`
                      : ""
                  }
                </div>
                <p class="shop-card-desc">${esc(it.desc || "")}</p>
                <div class="shop-card-foot">
                  <span class="shop-price">${it.price === 0 ? "Gratis" : `₽ ${it.price}`}</span>
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    data-eco-buy="${esc(it.id)}"
                    ${canAfford && !alreadyOwnedKey ? "" : "disabled"}
                  >
                    ${alreadyOwnedKey ? "Ya obtenido" : canAfford ? "Comprar" : "Sin ₽"}
                  </button>
                </div>
              </article>
            `;
          })
          .join("");

  const historyHtml = ctx.showHistory
    ? `
      <div class="eco-history-panel">
        <span class="block-label">🕘 Historial de compras de la sala (${eco.purchaseHistory.length}/100)</span>
        ${
          eco.purchaseHistory.length === 0
            ? `<p class="card-desc">Todavía no se han registrado compras.</p>`
            : `<div class="eco-log-list">${eco.purchaseHistory
                .slice(0, 40)
                .map(
                  (h) => `
                    <div class="eco-log-row">
                      <span><strong>${esc(h.player)}</strong> compró <strong>${esc(h.itemName)}</strong></span>
                      <span class="dd-sub">₽ ${Number(h.price) || 0} · ${_ecoUiFormatTime(h.at)}</span>
                    </div>
                  `
                )
                .join("")}</div>`
        }
      </div>
    `
    : "";

  const configHtml = ctx.showConfig
    ? `
      <div class="eco-config-panel">
        <div class="eco-config-head">
          <span class="block-label" style="margin:0">⚙️ Configuración económica de la sala</span>
          <button type="button" class="mini-btn" id="btn-eco-reset-cfg">🔄 Restablecer valores por defecto</button>
        </div>
        <div class="eco-config-grid">
          <label class="ib-field"><span>Monedas iniciales</span><input type="number" class="text-input" data-eco-cfg="initialCoins" min="0" max="5000" value="${cfg.initialCoins}" /></label>
          <label class="ib-field"><span>₽ por medalla nueva</span><input type="number" class="text-input" data-eco-cfg="coinsPerBadge" min="0" max="500" value="${cfg.coinsPerBadge}" /></label>
          <label class="ib-field"><span>₽ al ganar la Liga</span><input type="number" class="text-input" data-eco-cfg="coinsPerLeague" min="0" max="5000" value="${cfg.coinsPerLeague}" /></label>
          <label class="ib-field"><span>₽ Reto Diario (4/4)</span><input type="number" class="text-input" data-eco-cfg="coinsPerDaily" min="0" max="500" value="${cfg.coinsPerDaily}" /></label>
          <label class="ib-field"><span>₽ por tirar carta</span><input type="number" class="text-input" data-eco-cfg="coinsPerCard" min="0" max="200" value="${cfg.coinsPerCard}" /></label>
          <label class="ib-field"><span>Tokens por medalla</span><input type="number" class="text-input" data-eco-cfg="tokensPerBadge" min="0" max="10" value="${cfg.tokensPerBadge}" /></label>
          <label class="ib-field"><span>Coste Rasca y Gana</span><input type="number" class="text-input" data-eco-cfg="scratchCost" min="0" max="500" value="${cfg.scratchCost}" /></label>
          <label class="ib-field"><span>Coste Gachapón</span><input type="number" class="text-input" data-eco-cfg="gachaCost" min="0" max="500" value="${cfg.gachaCost}" /></label>
          <label class="ib-field"><span>Letras para fusionar (N→1)</span><input type="number" class="text-input" data-eco-cfg="gachaFusionRatio" min="2" max="10" value="${cfg.gachaFusionRatio}" /></label>
          <label class="ib-field"><span>Pool Intercambio Misterioso</span>
            <select class="select-input" data-eco-cfg="mysteryPoolMode">
              <option value="any" ${cfg.mysteryPoolMode === "any" ? "selected" : ""}>Cualquiera (aleatorio)</option>
              <option value="similar_bst" ${cfg.mysteryPoolMode === "similar_bst" ? "selected" : ""}>Stats parecidas (BST)</option>
              <option value="base_only" ${cfg.mysteryPoolMode === "base_only" ? "selected" : ""}>Solo formas base</option>
            </select>
          </label>
          <label class="clause-toggle" style="align-self:end">
            <input type="checkbox" data-eco-cfg-chk="tradesUseTokens" ${cfg.tradesUseTokens ? "checked" : ""} />
            Los intercambios gastan tokens
          </label>
        </div>
      </div>
    `
    : "";

  return `
    <section class="card section-card">
      <div class="card-header">
        <div>
          <h2 class="card-title">🏪 Tienda de la Sala (${filtered.length} objetos)</h2>
          <p class="card-desc">Los objetos comprados se guardan en tu Inventario. Los de efecto directo y canjeables BB2 se aplican al instante.</p>
        </div>
        <div class="eco-toolbar-btns">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-toggle-history">🕘 Historial (${eco.purchaseHistory.length})</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-toggle-cfg">⚙️ Configurar</button>
        </div>
      </div>

      ${configHtml}
      ${historyHtml}

      <div class="shop-toolbar">
        <div class="shop-pockets-row">${pocketsHtml}</div>
        <div class="shop-search-row">
          <input type="text" id="eco-shop-search" class="text-input" placeholder="Buscar objeto o megapiedra…" value="${esc(ctx.shopQuery || "")}" />
          <label class="check-inline eco-affordable-chk">
            <input type="checkbox" id="chk-eco-shop-affordable" ${affordableOnly ? "checked" : ""} />
            Solo asequibles (≤ ₽${Number(eco.coins) || 0})
          </label>
        </div>
      </div>

      <div class="shop-grid">${cardsHtml}</div>
    </section>
  `;
}

function _ecoUiRenderInventory(ctx) {
  const esc = _ecoUiEsc;
  const eco = ctx.locke.economy;
  const baseList = ctx.showUsedInv ? eco.inventory : eco.inventory.filter((x) => !x.used);
  const invQ = String(ctx.invQuery || "").trim().toLowerCase();
  const list = invQ
    ? baseList.filter((x) => {
        const hay = `${x.name || ""} ${x.revealed?.name || ""} ${x.revealed?.desc || ""} ${x.usedNote || ""}`.toLowerCase();
        return hay.includes(invQ);
      })
    : baseList;
  const pendingBb2Items = eco.inventory.filter((x) => {
    if (x.used) return false;
    if (x.action === "open_egg" || x.action === "revive" || x.action === "extra_capture") return false;
    if ((x.action === "open_random" || x.action === "open_tm" || x.action === "choose") && !x.opened) return false;
    return Number(x.revealed?.bb2ItemId || x.bb2ItemId || 0) > 0;
  });

  const eggPanel = ctx.eggCrackState
    ? (() => {
        const st = ctx.eggCrackState;
        const hatched = st.taps >= 3 && st.species;
        return `
          <div class="eco-action-modal-box">
            <div class="eco-egg-stage">
              <div class="eco-egg-icon ${st.taps > 0 && !hatched ? "is-wobble" : ""}">
                ${hatched ? `<img data-eco-sp="${esc(st.species.id)}" alt="" class="eco-egg-sprite" />` : st.taps >= 2 ? "🐣" : "🥚"}
              </div>
              <div>
                <strong>${hatched ? `¡Ha nacido ${esc(st.species.name)}!` : `Huevo aleatorio (${st.taps}/3 toques)`}</strong>
                <div class="dd-sub">${hatched ? `Nv. 15 · Legendario / Singular sorpresa` : "Pulsa varias veces para romper el cascarón"}</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
              ${
                hatched
                  ? `<button type="button" class="btn btn-primary btn-sm" id="btn-eco-egg-claim">🎒 Añadir ${esc(st.species.name)} al PC/Equipo</button>`
                  : `<button type="button" class="btn btn-primary btn-sm" id="btn-eco-egg-tap">🥚 Dar toque (${st.taps}/3)</button>`
              }
              <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-cancel-action">Cerrar</button>
            </div>
          </div>
        `;
      })()
    : "";

  const pickerPanel = ctx.activeInvPicker
    ? (() => {
        const pk = ctx.activeInvPicker;
        const item = eco.inventory.find((x) => x.uid === pk.invUid);
        if (!item) return "";
        if (pk.kind === "choose_pool") {
          const opts = getPreviewPoolItems(item.previewPool, ctx.moves);
          return `
            <div class="eco-action-modal-box">
              <strong>🎁 Elige tu premio para: ${esc(item.name)}</strong>
              <div class="eco-choice-grid">
                ${opts
                  .map(
                    (o) => `
                      <button type="button" class="mini-btn" data-eco-choose-val="${esc(o.id)}" data-eco-choose-label="${esc(o.name)}">
                        ${_ecoUiRenderItemThumb(o, item.pocket, "is-sm")}
                        <span>${esc(o.name)}${o.desc ? ` <span class="dd-sub">(${esc(o.desc)})</span>` : ""}</span>
                      </button>
                    `
                  )
                  .join("")}
              </div>
              <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-cancel-action" style="margin-top:8px">Cancelar</button>
            </div>
          `;
        }
        const isAbilityAction = [
          "ability_capsule",
          "ability_capsule_blind",
          "ability_patch",
          "ability_patch_blind",
        ].includes(item.action);
        const isBlindAbility =
          item.action === "ability_capsule_blind" || item.action === "ability_patch_blind";
        const itemDisplayName = item.opened && item.revealed?.name ? item.revealed.name : item.name;
        const _normAb = (s) =>
          String(s || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]/g, "");
        const getAbInfo = (m) => {
          if (typeof ctx.getMonAbilityOptions === "function") return ctx.getMonAbilityOptions(m);
          const sp = ctx.byId.get(m.speciesId);
          const curName = m.ability || m.customAbility || sp?.abilities?.[0]?.name || "";
          return {
            source: "vanilla",
            current: { name: curName, nameEs: curName },
            normalSlots: [],
            otherNormals: [],
            hiddenSlot: null,
          };
        };
        const romBannerHtml = isAbilityAction
          ? ctx.hasRomMeta
            ? `<div class="eco-rom-banner is-rom"><span>🟢 ROM randomizada cargada — habilidades leídas directamente de tu ROM.</span></div>`
            : `<div class="eco-rom-banner"><span>🎲 Modo Randomlocke (sin ROM .nds cargada) — se muestra la habilidad actual de tu save; al elegir Pokémon podrás escoger o sortear la habilidad randomizada.</span><button type="button" class="mini-btn" id="btn-eco-goto-save-rom">📂 Cargar ROM en Save</button></div>`
          : "";

        if (pk.kind === "pick_mon") {
          const teamList = Array.isArray(ctx.locke.team) ? ctx.locke.team : [];
          const pcList = Array.isArray(ctx.locke.pc) ? ctx.locke.pc : [];
          const totalLiving = teamList.length + pcList.length;
          const rawQ = String(pk.monQuery || "").trim();
          const qNorm = rawQ.toLowerCase();
          const matchesMon = (m) => {
            if (!qNorm) return true;
            const sp = ctx.byId.get(m.speciesId);
            const hay = `${m.nickname || ""} ${sp?.name || ""} ${sp?.nameEs || ""} ${m.speciesId || ""}`.toLowerCase();
            return hay.includes(qNorm);
          };
          const filteredTeam = teamList.filter(matchesMon);
          const filteredPc = pcList.filter(matchesMon);
          const targetNatObj =
            item.action === "mint" && Number.isInteger(item.natureId) ? NATURES[item.natureId] : null;
          const mintStatHint = (() => {
            if (!targetNatObj || !targetNatObj.up || !targetNatObj.down || targetNatObj.up === targetNatObj.down) return "";
            const lbl = { atk: "Ataque", def: "Defensa", spa: "At. Esp.", spd: "Def. Esp.", spe: "Velocidad" };
            return `+${lbl[targetNatObj.up] || targetNatObj.up} / −${lbl[targetNatObj.down] || targetNatObj.down}`;
          })();

          const renderMonCard = (m) => {
            const sp = ctx.byId.get(m.speciesId);
            const nm = m.nickname ? `${m.nickname} (${sp?.name || m.speciesId})` : sp?.name || m.speciesId;
            let alreadyHas = false;
            let transitionHtml = "";
            if (item.action === "mint" && targetNatObj) {
              const curNatEs = NATURES[Number(m.nature) || 0]?.es || "Fuerte";
              alreadyHas = Number(m.nature) === Number(item.natureId);
              transitionHtml = `${esc(curNatEs)} → <strong>${esc(targetNatObj.es)}</strong>`;
            } else if (isAbilityAction) {
              const abInfo = getAbInfo(m);
              const curLabel = abInfo.current.nameEs || abInfo.current.name || "—";
              if (item.action === "ability_capsule") {
                const nextLbl =
                  abInfo.source === "rom" && abInfo.otherNormals[0]
                    ? abInfo.otherNormals[0].nameEs || abInfo.otherNormals[0].name
                    : "Elegir habilidad";
                transitionHtml = `${esc(curLabel)} → <strong>${esc(nextLbl)}</strong>`;
              } else if (item.action === "ability_capsule_blind") {
                transitionHtml = `${esc(curLabel)} → <strong>❓ Sorpresa</strong>`;
              } else if (item.action === "ability_patch") {
                const nextLbl =
                  abInfo.source === "rom" && abInfo.hiddenSlot
                    ? abInfo.hiddenSlot.nameEs || abInfo.hiddenSlot.name
                    : "Elegir oculta";
                transitionHtml = `${esc(curLabel)} → <strong>${esc(nextLbl)}</strong>`;
              } else if (item.action === "ability_patch_blind") {
                transitionHtml = `${esc(curLabel)} → <strong>❓ Oculta sorpresa</strong>`;
              }
            } else {
              transitionHtml = `Nv.${m.level || 5}`;
            }

            return `
              <button type="button" class="eco-mon-pick-card ${alreadyHas ? "is-disabled" : ""}" data-eco-pick-mon="${esc(m.uid)}" ${alreadyHas ? "disabled" : ""}>
                <img data-eco-sp="${esc(m.speciesId)}" data-eco-shiny="${m.isShiny ? "1" : "0"}" alt="${esc(sp?.name || m.speciesId)}" class="eco-pick-mon-sprite" />
                <div class="eco-pick-mon-meta">
                  <div class="eco-pick-mon-top">
                    <span class="eco-pick-mon-name" title="${esc(nm)}">${esc(nm)}</span>
                    <span class="eco-pick-lvl">Nv.${m.level || 5}</span>
                  </div>
                  <div class="eco-pick-transition">${transitionHtml}</div>
                  ${alreadyHas ? `<span class="eco-pick-badge-done">Ya la tiene</span>` : ""}
                </div>
              </button>
            `;
          };

          const searchHtml =
            totalLiving > 6
              ? `<div class="eco-pick-search-wrap"><input type="text" id="eco-pick-mon-search" class="text-input" value="${esc(pk.monQuery || "")}" placeholder="🔍 Buscar Pokémon por nombre o mote…" autocomplete="off" /></div>`
              : "";

          const groupsHtml =
            totalLiving === 0
              ? `<p class="card-desc">No tienes Pokémon en Equipo ni PC.</p>`
              : filteredTeam.length === 0 && filteredPc.length === 0
              ? `<p class="card-desc">No hay Pokémon que coincidan con «${esc(rawQ)}».</p>`
              : `<div class="eco-mon-picker-scroll">
                  ${
                    filteredTeam.length > 0
                      ? `<div class="eco-mon-section-title">⚔️ Equipo Activo (${filteredTeam.length})</div><div class="eco-mon-picker-grid">${filteredTeam.map(renderMonCard).join("")}</div>`
                      : ""
                  }
                  ${
                    filteredPc.length > 0
                      ? `<div class="eco-mon-section-title">📦 Cajas del PC (${filteredPc.length})</div><div class="eco-mon-picker-grid">${filteredPc.map(renderMonCard).join("")}</div>`
                      : ""
                  }
                </div>`;

          return `
            <div class="eco-action-modal-box">
              <div class="eco-picker-head">
                ${_ecoUiRenderItemThumb(item, item.pocket, "is-sm")}
                <div>
                  <strong>✨ Elige el Pokémon para ${esc(itemDisplayName)}</strong>
                  <div class="dd-sub">${
                    targetNatObj
                      ? `Naturaleza objetivo: ${esc(targetNatObj.es)}${mintStatHint ? ` (${esc(mintStatHint)})` : ""}`
                      : isAbilityAction
                      ? "Selecciona el Pokémon y después confirmarás la habilidad antes de gastar el objeto."
                      : "Selecciona el Pokémon al que quieres aplicar este objeto."
                  }</div>
                </div>
              </div>
              ${romBannerHtml}
              ${searchHtml}
              ${groupsHtml}
              <div class="eco-confirm-actions" style="margin-top:10px">
                <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-cancel-action">Cancelar</button>
              </div>
            </div>
          `;
        }

        if (pk.kind === "confirm_mon") {
          const teamList = Array.isArray(ctx.locke.team) ? ctx.locke.team : [];
          const pcList = Array.isArray(ctx.locke.pc) ? ctx.locke.pc : [];
          const inTeam = teamList.some((m) => m.uid === pk.monUid);
          const mon = [...teamList, ...pcList].find((m) => m.uid === pk.monUid);
          if (!mon) return "";
          const sp = ctx.byId.get(mon.speciesId);
          const nm = mon.nickname ? `${mon.nickname} (${sp?.name || mon.speciesId})` : sp?.name || mon.speciesId;
          const abInfo = getAbInfo(mon);
          const curAbNorm = _normAb(abInfo.current.name);
          const selectedAb = String(pk.selectedAbility || "").trim();
          const selectedAbObj = selectedAb
            ? (ctx.abilities || []).find((a) => _normAb(a.name) === _normAb(selectedAb)) || {
                name: selectedAb,
                nameEs: selectedAb,
              }
            : null;

          let beforeLabel = "";
          let afterLabel = "";
          let abilityPickerHtml = "";
          let canConfirm = true;
          let confirmBtnText = "✅ Confirmar y aplicar";

          if (item.action === "mint" && Number.isInteger(item.natureId)) {
            const curNat = NATURES[Number(mon.nature) || 0] || NATURES[0];
            const tgtNat = NATURES[item.natureId] || NATURES[0];
            const lbl = { atk: "Ataque", def: "Defensa", spa: "At. Esp.", spd: "Def. Esp.", spe: "Velocidad" };
            const diffTxt =
              !tgtNat.up || !tgtNat.down || tgtNat.up === tgtNat.down
                ? "Neutra"
                : `+${lbl[tgtNat.up] || tgtNat.up} / −${lbl[tgtNat.down] || tgtNat.down}`;
            beforeLabel = `Naturaleza: ${curNat.es}`;
            afterLabel = `Naturaleza: ${tgtNat.es} (${diffTxt})`;
            canConfirm = Number(mon.nature) !== Number(item.natureId);
          } else if (isBlindAbility) {
            beforeLabel = `Actual: ${abInfo.current.nameEs || abInfo.current.name || "—"}`;
            afterLabel =
              item.action === "ability_patch_blind"
                ? "❓ Oculta sorpresa (se sorteará al confirmar)"
                : "❓ Sorpresa (se sorteará al confirmar)";
            confirmBtnText = "🎲 Confirmar y aplicar a ciegas";
            canConfirm = true;
          } else if (isAbilityAction) {
            beforeLabel = `Actual: ${abInfo.current.nameEs || abInfo.current.name || "—"}`;
            afterLabel = selectedAbObj
              ? `Nueva: ${selectedAbObj.nameEs || selectedAbObj.name}`
              : "Elige una habilidad abajo";
            canConfirm = Boolean(selectedAbObj && _normAb(selectedAbObj.name) !== curAbNorm);

            const renderSearchableAbPicker = () => {
              const qRaw = String(pk.abQuery || "").trim();
              const qNorm = qRaw
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");
              const vanillaSet = new Set(
                [...(abInfo.normalSlots || []), abInfo.hiddenSlot]
                  .filter(Boolean)
                  .map((a) => _normAb(a.name))
              );
              const allAbs = Array.isArray(ctx.abilities) ? ctx.abilities : [];
              const filtered = allAbs
                .filter((ab) => {
                  if (!ab?.name) return false;
                  const ck = _normAb(ab.name);
                  if (ck === curAbNorm || ck === "noability") return false;
                  if (!qNorm) return true;
                  const hay = `${ab.nameEs || ""} ${ab.name || ""}`
                    .toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "");
                  return hay.includes(qNorm);
                })
                .slice(0, 24);
              const chipsHtml =
                filtered.length === 0
                  ? `<p class="card-desc">No se encontraron habilidades para «${esc(qRaw)}».</p>`
                  : `<div class="eco-ab-options-grid">${filtered
                      .map((ab) => {
                        const isSel = _normAb(ab.name) === _normAb(selectedAb);
                        const isBase = abInfo.source !== "rom" && vanillaSet.has(_normAb(ab.name));
                        return `<button type="button" class="eco-ab-option-chip ${isSel ? "is-selected" : ""}" data-eco-pick-ab="${esc(ab.name)}"><strong>${esc(ab.nameEs || ab.name)}${isBase ? " (Base)" : ""}</strong><small>${esc(ab.name)}</small></button>`;
                      })
                      .join("")}</div>`;
              return `
                <div class="eco-ab-picker-box">
                  <div class="eco-ab-search-row">
                    <input type="text" id="eco-pick-ab-search" class="text-input" value="${esc(pk.abQuery || "")}" placeholder="🔍 Buscar habilidad (ej. Intimidación, Levitación, Sequía…)" autocomplete="off" />
                    <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-roll-ab">🎲 Sortear habilidad</button>
                  </div>
                  ${chipsHtml}
                </div>
              `;
            };

            if (abInfo.source === "rom") {
              const romCandidates =
                item.action === "ability_patch"
                  ? abInfo.hiddenSlot && _normAb(abInfo.hiddenSlot.name) !== curAbNorm
                    ? [abInfo.hiddenSlot]
                    : []
                  : abInfo.otherNormals || [];
              const romChipsHtml =
                romCandidates.length > 0
                  ? `<div class="eco-ab-options-grid" style="margin-bottom:8px">${romCandidates
                      .map((ab) => {
                        const isSel = _normAb(ab.name) === _normAb(selectedAb);
                        return `<button type="button" class="eco-ab-option-chip ${isSel ? "is-selected" : ""}" data-eco-pick-ab="${esc(ab.name)}"><strong>${esc(ab.nameEs || ab.name)}</strong><small>${esc(ab.name)} · ROM</small></button>`;
                      })
                      .join("")}</div>`
                  : `<p class="card-desc" style="margin-bottom:8px">No hay otra habilidad distinta en este slot de la ROM; puedes elegir una manualmente abajo.</p>`;
              abilityPickerHtml = `
                <div class="eco-ab-picker-box">
                  <div class="dd-sub" style="margin-bottom:6px"><strong>Habilidad${romCandidates.length > 1 ? "es" : ""} de tu ROM randomizada:</strong></div>
                  ${romChipsHtml}
                  <details class="fb-guide" ${romCandidates.length === 0 ? "open" : ""}>
                    <summary>O elegir otra habilidad manual (Randomlocke)</summary>
                    <div style="margin-top:8px">${renderSearchableAbPicker()}</div>
                  </details>
                </div>
              `;
            } else {
              abilityPickerHtml = renderSearchableAbPicker();
            }
          }

          const saveNote = ctx.hasBb2Save
            ? "💾 Se actualizará también en tu Save BB2 cargado."
            : "💾 Se guardará pendiente para aplicar en un clic al cargar tu .sav en Save.";

          return `
            <div class="eco-action-modal-box">
              <div class="eco-picker-head">
                ${_ecoUiRenderItemThumb(item, item.pocket, "is-sm")}
                <div>
                  <strong>✅ Confirmar: ${esc(itemDisplayName)}</strong>
                  <div class="dd-sub">Revisa el cambio antes de consumir el objeto.</div>
                </div>
              </div>
              ${romBannerHtml}
              <div class="eco-confirm-card">
                <img data-eco-sp="${esc(mon.speciesId)}" data-eco-shiny="${mon.isShiny ? "1" : "0"}" alt="${esc(sp?.name || mon.speciesId)}" class="eco-confirm-sprite" />
                <div class="eco-confirm-meta">
                  <div class="eco-confirm-title-row">
                    <strong>${esc(nm)}</strong>
                    <span class="eco-pick-lvl">Nv.${mon.level || 5}</span>
                    <span class="meta-pill">${inTeam ? "⚔️ Equipo" : "📦 PC"}</span>
                  </div>
                  <div class="eco-before-after-row">
                    <span class="eco-ba-pill">${esc(beforeLabel)}</span>
                    <span aria-hidden="true">→</span>
                    <span class="eco-ba-pill is-new">${esc(afterLabel)}</span>
                  </div>
                </div>
              </div>
              ${abilityPickerHtml}
              <div class="eco-confirm-save-note">${saveNote}</div>
              <div class="eco-confirm-actions">
                <button type="button" class="btn btn-primary btn-sm" id="btn-eco-confirm-apply" ${canConfirm ? "" : "disabled"}>${confirmBtnText}</button>
                <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-back-pick-mon">← Elegir otro Pokémon</button>
                <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-cancel-action">Cancelar</button>
              </div>
            </div>
          `;
        }
        return "";
      })()
    : "";

  const cardsHtml =
    list.length === 0
      ? `<p class="card-desc">No tienes objetos${ctx.showUsedInv ? "" : " sin usar"} en el inventario. Compra en la Tienda o juega a los Minijuegos.</p>`
      : list
          .slice()
          .reverse()
          .map((item) => {
            const buttons = [];
            if (!item.used) {
              if (item.action === "open_egg") {
                buttons.push(`<button type="button" class="btn btn-primary btn-sm" data-inv-act="egg" data-inv-uid="${esc(item.uid)}">🥚 Abrir huevo</button>`);
              } else if ((item.action === "open_random" || item.action === "open_tm") && !item.opened) {
                buttons.push(`<button type="button" class="btn btn-primary btn-sm" data-inv-act="open" data-inv-uid="${esc(item.uid)}">🎁 Abrir</button>`);
              } else if (item.action === "choose" && !item.opened) {
                buttons.push(`<button type="button" class="btn btn-primary btn-sm" data-inv-act="choose" data-inv-uid="${esc(item.uid)}">🎯 Elegir objeto</button>`);
              } else if (item.action === "revive") {
                buttons.push(`<span class="meta-pill">🚫 Revivir desactivado</span>`);
              } else if (item.action === "extra_capture") {
                buttons.push(`<button type="button" class="btn btn-primary btn-sm" data-inv-act="mark_used" data-inv-uid="${esc(item.uid)}">✅ Marcar como usada</button>`);
              } else {
                const effBb2 = Number(item.revealed?.bb2ItemId || item.bb2ItemId || 0);
                if (effBb2 > 0) {
                  if (ctx.hasBb2Save) {
                    buttons.push(`<button type="button" class="btn btn-primary btn-sm" data-inv-act="inject_bb2" data-inv-uid="${esc(item.uid)}">💾 Enviar a Save BB2</button>`);
                  } else {
                    buttons.push(`<button type="button" class="btn btn-primary btn-sm" data-inv-act="goto_save" data-inv-uid="${esc(item.uid)}">💾 Cargar Save para enviar</button>`);
                  }
                }
                buttons.push(`<button type="button" class="btn btn-ghost btn-sm" data-inv-act="mark_used" data-inv-uid="${esc(item.uid)}">✅ Marcar canjeado</button>`);
              }
            }

            const baseTitle = item.opened && item.revealed?.name ? item.revealed.name : item.name;
            const qtySuffix = item.qty > 1 && !/[×x]\s*\d+\s*$/i.test(String(baseTitle)) ? ` ×${item.qty}` : "";
            const effBb2Sub = Number(item.revealed?.bb2ItemId || item.bb2ItemId || 0);
            const subLine = item.used
              ? `Usado · ${esc(item.usedNote || "")}`
              : effBb2Sub > 0 && !ctx.hasBb2Save
              ? `Listo para canjear en Launcher o Save BB2`
              : item.opened && item.revealed?.name
              ? esc(item.revealed.desc || item.name)
              : _ecoUiFormatTime(item.acquiredAt);

            return `
              <article class="inv-card ${item.used ? "is-used" : ""}">
                <div class="shop-card-head">
                  ${_ecoUiRenderItemThumb(item, item.pocket)}
                  <div class="shop-card-title-wrap">
                    <strong>${esc(baseTitle)}${qtySuffix}</strong>
                    <div class="dd-sub">${subLine}</div>
                  </div>
                </div>
                <div class="inv-actions">${buttons.join("")}</div>
              </article>
            `;
          })
          .join("");

  return `
    <section class="card section-card">
      <div class="card-header">
        <div>
          <h2 class="card-title">🎒 Inventario y Canje</h2>
          <p class="card-desc">Abre huevos y cajas sorpresa, o envía tus objetos, mentas y cápsulas directamente a la mochila de tu save BB2 (vía Launcher o desde Save).</p>
        </div>
        <div class="eco-inv-toolbar">
          <input type="text" id="eco-inv-search" class="text-input eco-inline-search" placeholder="Buscar en inventario…" value="${esc(ctx.invQuery || "")}" autocomplete="off" />
          ${
            ctx.hasBb2Save && pendingBb2Items.length >= 2
              ? `<button type="button" class="btn btn-primary btn-sm" id="btn-eco-inject-all-bb2">💾 Enviar todos al Save BB2 (${pendingBb2Items.length})</button>`
              : ""
          }
          <label class="check-inline">
            <input type="checkbox" id="chk-eco-show-used" ${ctx.showUsedInv ? "checked" : ""} />
            Mostrar usados/canjeados
          </label>
        </div>
      </div>
      ${eggPanel}
      ${pickerPanel}
      <div class="inv-grid">${cardsHtml}</div>
      ${
        eco.inventoryHistory.length > 0
          ? `<hr class="divider" />
             <span class="block-label">🕘 Historial personal (${eco.inventoryHistory.length})</span>
             <div class="eco-log-list">${eco.inventoryHistory
               .slice(0, 20)
               .map((h) => `<div class="eco-log-row"><span>${esc(h.text || [h.name, h.note].filter(Boolean).join(" — "))}</span><span class="dd-sub">${_ecoUiFormatTime(h.at)}</span></div>`)
               .join("")}</div>`
          : ""
      }
    </section>
  `;
}

function _ecoUiRenderMinigames(ctx) {
  const esc = _ecoUiEsc;
  const eco = ctx.locke.economy;
  const cfg = eco.config;
  const day = getUtcDayKey();

  const hasFreeSpin = eco.daily.lastFreeSpinDay !== day;
  const canSpin = eco.bonusSpins > 0 || hasFreeSpin;
  const spinStatus =
    eco.bonusSpins > 0
      ? { cls: "is-bonus", text: `🟡 ${eco.bonusSpins} tirada(s) bonus${hasFreeSpin ? " + 1 gratis hoy" : ""}` }
      : hasFreeSpin
      ? { cls: "is-free", text: "🟢 1 tirada gratis hoy (reset 00:00)" }
      : { cls: "is-empty", text: "⏳ Sin tiradas hoy · Reset a las 00:00" };

  const reelItems = ctx.rouletteReel || ROULETTE_PRIZES;
  const reelHtml = reelItems
    .map((p) => {
      const rMeta = ROULETTE_RARITIES[p.rarity] || ROULETTE_RARITIES.common;
      return `
        <div class="roulette-card" style="border-top-color:${rMeta.color}">
          <span class="roulette-rarity" style="color:${rMeta.color}">${rMeta.label}</span>
          ${_ecoUiRenderItemThumb(p.shopId, "nuzlocke", "is-roulette")}
          <strong>${esc(p.name)}</strong>
        </div>
      `;
    })
    .join("");

  const scratch = ctx.scratchActive;
  const scratchHtml = scratch
    ? `
      <div class="scratch-grid">
        ${scratch.slots
          .map((spId, idx) => {
            const rev = scratch.revealed[idx];
            return `
              <button type="button" class="scratch-card ${rev ? "is-revealed" : ""}" data-eco-scratch-idx="${idx}">
                ${
                  rev
                    ? `<img data-eco-sp="${esc(spId)}" alt="" /><span>${esc(spId)}</span>`
                    : `<span class="scratch-cover">❓<small>Rascar</small></span>`
                }
              </button>
            `;
          })
          .join("")}
      </div>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-scratch-all">✨ Revelar todo</button>
        ${scratch.allDone ? `<div class="eco-result-banner ${scratch.won ? "is-win" : ""}">${esc(scratch.resultText)}</div>` : ""}
      </div>
    `
    : `<p class="card-desc" style="text-align:center">Compra tickets y pulsa <strong>Rascar ticket</strong> para descubrir 3 Pokémon iguales.</p>`;

  const g = ctx.lastGacha;
  const lettersHtml = GACHAPON_LETTERS.map((gl) => {
    const count = Number(eco.gachaLetters[gl.letter]) || 0;
    const idx = GACHAPON_LETTERS.findIndex((x) => x.letter === gl.letter);
    const nextTier = idx < GACHAPON_LETTERS.length - 1 ? GACHAPON_LETTERS[idx + 1] : null;
    const canFuse = nextTier && count >= cfg.gachaFusionRatio;
    return `
      <div class="gacha-letter-card" style="border-color:${gl.color}">
        <span class="gacha-letter-badge" style="color:${gl.color}">${gl.letter}</span>
        <strong>${count}×</strong>
        <small class="dd-sub">+₽ ${gl.coins}</small>
        <div class="gacha-letter-btns">
          <button type="button" class="mini-btn" data-gacha-exchange="${gl.letter}" ${count > 0 ? "" : "disabled"}>Cambiar</button>
          ${
            nextTier
              ? `<button type="button" class="mini-btn" data-gacha-fuse="${gl.letter}" ${canFuse ? "" : "disabled"}>${cfg.gachaFusionRatio}→1 ${nextTier.letter}</button>`
              : ""
          }
        </div>
      </div>
    `;
  }).join("");

  return `
    <div class="eco-minigames-stack">
      <!-- 1. Ruleta CS:GO -->
      <section class="card section-card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🎰 Ruleta Diaria (Estilo CS:GO)</h2>
            <p class="card-desc">1 tirada gratis cada día (reset a las 00:00) + tiradas bonus de Misiones. No se pueden comprar tiradas.</p>
          </div>
          <span class="meta-pill eco-spin-dot ${spinStatus.cls}">${spinStatus.text}</span>
        </div>
        <div class="roulette-stage">
          <div class="roulette-marker" aria-hidden="true"></div>
          <div class="roulette-track ${ctx.rouletteSpinning ? "is-spinning" : ""}" id="eco-roulette-track" style="transform:translateX(${ctx.rouletteOffsetPx || 0}px)">
            ${reelHtml}
          </div>
        </div>
        <div class="eco-mg-actions">
          <button type="button" class="btn btn-primary" id="btn-eco-spin-roulette" ${ctx.rouletteSpinning || !canSpin ? "disabled" : ""}>
            ${ctx.rouletteSpinning ? "Girando…" : canSpin ? "🎰 Girar Ruleta" : "⏳ Sin tiradas hoy (00:00)"}
          </button>
          ${
            !canSpin && !ctx.rouletteSpinning
              ? `<button type="button" class="btn btn-ghost btn-sm" id="btn-eco-goto-missions">🎯 Ganar tiradas en Misiones</button>`
              : ""
          }
          ${ctx.lastRouletteResult ? `<span class="eco-result-banner is-win">🎉 Premio: <strong>${esc(ctx.lastRouletteResult)}</strong></span>` : ""}
        </div>
        <details class="fb-guide" style="margin-top:10px">
          <summary>📊 Tabla de probabilidades (4 rarezas · ${ROULETTE_PRIZES.length} premios)</summary>
          <div class="eco-prob-grid">
            ${ROULETTE_PRIZES.map((p) => {
              const r = ROULETTE_RARITIES[p.rarity];
              return `<div class="eco-prob-row"><span style="color:${r.color};font-weight:700">${r.label}</span><span>${esc(p.name)}</span><code>${p.weight}%</code></div>`;
            }).join("")}
          </div>
        </details>
      </section>

      <div class="two-col-grid">
        <!-- 2. Rasca y Gana -->
        <section class="card section-card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🎫 Rasca y Gana</h2>
              <p class="card-desc">Consigue 3 Pokémon iguales · Tickets guardados entre días</p>
            </div>
            <span class="meta-pill">Tienes: ${eco.scratchTickets}</span>
          </div>
          <div class="eco-scratch-buy-row">
            <input type="number" id="eco-scratch-qty" class="text-input" value="1" min="1" max="99" style="width:74px" />
            <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-buy-scratch">Comprar (₽ ${cfg.scratchCost}/u)</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-eco-use-scratch" ${eco.scratchTickets > 0 ? "" : "disabled"}>🎫 Rascar ticket</button>
          </div>
          ${scratchHtml}
          <details class="fb-guide" style="margin-top:10px">
            <summary>📊 Símbolos y premios (3.9% sin premio)</summary>
            <div class="eco-prob-grid">
              ${SCRATCH_PRIZES.map(
                (s) =>
                  `<div class="eco-prob-row"><strong>${esc(s.label)}</strong><span>${s.kind === "coins" ? `₽ ${s.amount}` : `${s.amount} ítem(s) sorpresa`}</span><code>${s.pct}%</code></div>`
              ).join("")}
            </div>
          </details>
        </section>

        <!-- 3. Gachapón -->
        <section class="card section-card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔮 Gachapón (200 Cápsulas)</h2>
              <p class="card-desc">Colecciona letras Z/C/B/A/S, cámbialas por ₽ o fusiónalas hacia arriba</p>
            </div>
            <span class="meta-pill">Cápsulas: ${eco.gachaPool.remaining}/${eco.gachaPool.total}</span>
          </div>
          <div class="gacha-stage">
            <div class="gacha-ball ${g?.isMasterBall ? "is-master" : ""}">${g ? g.letter : "?"}</div>
            <div>
              <strong>${g ? `¡Cápsula rango ${g.letter} (${g.label})!` : "Listo para girar"}</strong>
              <div class="dd-sub">${g?.isMasterBall ? "¡Salió una Master Ball morada!" : `Coste por tirada: ₽ ${cfg.gachaCost}`}</div>
            </div>
          </div>
          <div class="eco-mg-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btn-eco-spin-gacha" ${eco.gachaPool.remaining > 0 ? "" : "disabled"}>
              🔮 Tirar Gachapón (₽ ${cfg.gachaCost})
            </button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-eco-refill-gacha">🔄 Reponer cápsulas</button>
          </div>
          <div class="gacha-letters-grid">${lettersHtml}</div>
        </section>
      </div>
    </div>
  `;
}

function _ecoUiRenderMissionsAndDaily(ctx, missionsRows) {
  const esc = _ecoUiEsc;
  const eco = ctx.locke.economy;
  const dc = eco.dailyChallenge;
  const day = getUtcDayKey();
  const mode = ctx.dailyMode || "classic";
  const targetSp = ctx.dailyTargets?.[mode];
  const modeState = dc.modes[mode] || { guesses: [], solved: false };
  const solvedTotal = ["classic", "pixel", "pokedex", "silhouette"].filter((k) => dc.modes[k]?.solved).length;
  const canClaimDaily = solvedTotal === 4 && !dc.claimed;

  const modeDefs = [
    { id: "classic", label: "🧩 Clásico" },
    { id: "pixel", label: "👾 Pixel" },
    { id: "pokedex", label: "📖 Pokédex" },
    { id: "silhouette", label: "👤 Silueta" },
  ];

  const wrongCount = modeState.solved ? Math.max(0, modeState.guesses.length - 1) : modeState.guesses.length;
  let clueHtml = "";
  if (mode === "pixel" && targetSp) {
    const pxLevel = modeState.solved ? 1 : Math.max(1, 20 - wrongCount * 3);
    const scaleDown = Math.max(0.14, Math.min(1, 1 / pxLevel));
    clueHtml = `
      <div class="pixel-stage">
        <div class="pixel-sprite-wrap ${ctx.pixelColor ? "" : "is-bw"}">
          <img
            data-eco-sp="${esc(targetSp.id)}"
            alt="Reto Pixel"
            class="pixel-target-img"
            style="filter:${modeState.solved ? "none" : `blur(${Math.max(0, 12 - wrongCount * 2)}px) contrast(1.4)`};transform:scale(${modeState.solved ? 1 : (1 / Math.max(0.7, scaleDown * 4)).toFixed(2)});"
          />
        </div>
        <label class="check-inline">
          <input type="checkbox" id="chk-eco-pixel-color" ${ctx.pixelColor ? "checked" : ""} />
          Mostrar colores (desmarca para modo difícil B/N)
        </label>
      </div>
    `;
  } else if (mode === "pokedex" && targetSp) {
    clueHtml = `
      <div class="pokedex-clue-box">
        <p>${esc(ctx.dailyPokedexClue || "Cargando entrada de la Pokédex…")}</p>
      </div>
    `;
  } else if (mode === "silhouette" && targetSp) {
    const zoom = modeState.solved ? 1 : Math.max(1, 3.2 - wrongCount * 0.45);
    clueHtml = `
      <div class="silhouette-stage">
        <img
          data-eco-sp="${esc(targetSp.id)}"
          alt="Reto Silueta"
          class="silhouette-img ${modeState.solved ? "is-revealed" : ""}"
          style="transform:scale(${zoom.toFixed(2)})"
        />
      </div>
    `;
  }

  // Pistas progresivas en modos Pixel/Pokédex/Silueta
  const hintsHtml =
    mode !== "classic" && targetSp
      ? `<div class="daily-hints-row">
          ${wrongCount >= 1 || modeState.solved ? `<span class="meta-pill">Gen ${targetSp.gen}</span>` : `<span class="meta-pill dash-muted">Pista 1 tras 1 fallo</span>`}
          ${wrongCount >= 2 || modeState.solved ? `<span class="meta-pill">${esc(targetSp.types.join(" / "))}</span>` : `<span class="meta-pill dash-muted">Pista 2 tras 2 fallos</span>`}
          ${wrongCount >= 3 || modeState.solved ? `<span class="meta-pill">BST ${targetSp.bst} · ${targetSp.heightm} m</span>` : `<span class="meta-pill dash-muted">Pista 3 tras 3 fallos</span>`}
        </div>`
      : "";

  let guessesHtml = "";
  if (mode === "classic") {
    if (modeState.guesses.length > 0 && targetSp) {
      guessesHtml = `
        <div class="pokedle-wrap">
          <table class="pokedle-table">
            <thead>
              <tr><th>Pokémon</th><th>Gen</th><th>Tipo 1</th><th>Tipo 2</th><th>Etapa</th><th>BST</th><th>Altura</th><th>Peso</th></tr>
            </thead>
            <tbody>
              ${modeState.guesses
                .slice()
                .reverse()
                .map((gid) => {
                  const gs = ctx.byId.get(gid);
                  if (!gs) return "";
                  const cmp = compareClassicGuess(gs, targetSp, ctx.byId);
                  const arrow = (d) => (d === "up" ? " ▲" : d === "down" ? " ▼" : "");
                  return `
                    <tr>
                      <td class="pokedle-cell is-poke"><img data-eco-sp="${esc(gs.id)}" alt="" /><span>${esc(gs.name)}</span></td>
                      <td class="pokedle-cell is-${cmp.gen.state}">${cmp.gen.val}${arrow(cmp.gen.dir)}</td>
                      <td class="pokedle-cell is-${cmp.type1.state}">${_ecoUiAttachTypeChip(cmp.type1.val)}</td>
                      <td class="pokedle-cell is-${cmp.type2.state}">${_ecoUiAttachTypeChip(cmp.type2.val)}</td>
                      <td class="pokedle-cell is-${cmp.stage.state}">${cmp.stage.val}${arrow(cmp.stage.dir)}</td>
                      <td class="pokedle-cell is-${cmp.bst.state}">${cmp.bst.val}${arrow(cmp.bst.dir)}</td>
                      <td class="pokedle-cell is-${cmp.heightm.state}">${cmp.heightm.val}m${arrow(cmp.heightm.dir)}</td>
                      <td class="pokedle-cell is-${cmp.weightkg.state}">${cmp.weightkg.val}kg${arrow(cmp.weightkg.dir)}</td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }
  } else if (modeState.guesses.length > 0) {
    guessesHtml = `
      <div class="wheel-tags" style="margin-top:8px">
        ${modeState.guesses
          .slice()
          .reverse()
          .map((gid) => {
            const gs = ctx.byId.get(gid);
            const ok = targetSp && gid === targetSp.id;
            return `<span class="wheel-tag ${ok ? "is-win-tag" : ""}">${ok ? "✅" : "✕"} ${esc(gs ? gs.name : gid)}</span>`;
          })
          .join("")}
      </div>
    `;
  }

  const missionsView = ctx.missionsView || "missions";
  const missionsFilter = ctx.missionsFilter || (ctx.showCompletedMissions ? "all" : "pending");
  const badgeCount = Array.isArray(ctx.locke.tracker?.badges) ? ctx.locke.tracker.badges.filter(Boolean).length : 0;
  const leagueCoins = Number(eco.config.coinsPerLeague) || 0;
  const leaguePct = Math.min(100, Math.round((Math.min(badgeCount, 8) / 8) * 100));
  const leagueClaimable = badgeCount >= 8 && !eco.leagueRewarded && leagueCoins > 0;
  const claimableMissionsCount = missionsRows.filter((r) => r.claimable).length;
  const missionsTabBadge = claimableMissionsCount + (leagueClaimable ? 1 : 0);

  const sortedRows = [...missionsRows].sort((a, b) => {
    const rank = (r) => (r.claimable ? 0 : !r.claimed ? 1 : 2);
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    const pa = Math.min(a.current, a.target) / Math.max(1, a.target);
    const pb = Math.min(b.current, b.target) / Math.max(1, b.target);
    return pb - pa;
  });

  const repeatableCount = missionsRows.filter((r) => Boolean(r.mission.repeatable)).length;
  const missionsQ = String(ctx.missionsQuery || "").trim().toLowerCase();
  const visibleMissions = sortedRows.filter((r) => {
    if (missionsFilter === "ready" && !r.claimable) return false;
    else if (missionsFilter === "repeatable" && !r.mission.repeatable) return false;
    else if (missionsFilter === "pending" && r.claimed && !r.claimable) return false;
    if (missionsQ) {
      const m = r.mission;
      const hay = `${m.title || ""} ${m.desc || ""} ${m.typeTag || ""} ${m.reward?.label || ""}`.toLowerCase();
      if (!hay.includes(missionsQ)) return false;
    }
    return true;
  });

  const missionsHtml =
    visibleMissions.length === 0
      ? `<p class="card-desc eco-empty-note">${
          missionsFilter === "ready"
            ? "Aún no tienes misiones listas para canjear. Sigue avanzando y guarda tu partida."
            : "¡Todas las misiones están completadas y canjeadas!"
        }</p>`
      : `<div class="auto-missions-grid">${visibleMissions
          .map((r) => {
            const m = r.mission;
            const pct = Math.min(100, Math.round((Math.min(r.current, r.target) / Math.max(1, r.target)) * 100));
            const progLabel =
              m.repeatable && Number(m.repeatStep) > 0
                ? `${Math.min(r.current, r.target)} / ${r.target} · Canjeadas: ${r.claimedCount}${r.cyclesReady > 1 ? ` (×${r.cyclesReady} listas)` : ""}`
                : m.repeatable
                ? `Disp.: ${r.current} · Canj.: ${r.claimedCount}`
                : `${Math.min(r.current, r.target)} / ${r.target}`;
            return `
              <article class="auto-mission-card ${r.claimable ? "is-claimable" : r.claimed ? "is-claimed" : ""}">
                <div class="auto-mission-card-top">
                  <div class="auto-mission-title-wrap">
                    <strong>${esc(m.title)}</strong>
                    ${m.typeTag ? _ecoUiAttachTypeChip(m.typeTag) : ""}
                    ${m.repeatable ? `<span class="eco-tag">Repetible</span>` : ""}
                  </div>
                  ${
                    m.reward.shopId
                      ? `<button type="button" class="mission-pts-pill is-clickable" data-eco-mission-shop="${esc(m.reward.shopId)}" title="Ver este objeto en la Tienda">🎁 ${esc(m.reward.label)} ↗</button>`
                      : `<span class="mission-pts-pill">🎁 ${esc(m.reward.label)}</span>`
                  }
                </div>
                <p class="auto-mission-desc">${esc(m.desc)}</p>
                <div class="auto-mission-foot">
                  <div class="auto-mission-prog">
                    <div class="dash-bar-track">
                      <div class="dash-bar-fill ${r.met ? "is-ok" : "is-accent"}" style="width:${pct}%"></div>
                    </div>
                    <small class="dd-sub">${progLabel}</small>
                  </div>
                  <div class="auto-mission-action">
                    ${
                      r.claimable
                        ? `<button type="button" class="btn btn-primary btn-sm" data-eco-claim-mission="${esc(m.id)}">🎁 Canjear</button>`
                        : r.claimed
                        ? `<span class="meta-pill guide-active-pill">✓ Hecha</span>`
                        : m.ctaAction
                        ? `<button type="button" class="mini-btn" data-eco-mission-cta="${esc(m.id)}">${esc(m.ctaAction.label)}</button>`
                        : ""
                    }
                  </div>
                </div>
              </article>
            `;
          })
          .join("")}</div>`;

  const showLeagueBanner =
    (missionsFilter === "all" || (!eco.leagueRewarded && (missionsFilter !== "ready" || leagueClaimable)));
  const leagueHtml = showLeagueBanner
    ? `
    <div class="mission-league-banner ${leagueClaimable ? "is-claimable" : eco.leagueRewarded ? "is-claimed" : ""}">
      <div class="auto-mission-body">
        <div class="auto-mission-head">
          <strong>🏆 Liga Pokémon</strong>
          <span class="dd-sub">· ${badgeCount}/8 medallas</span>
          <span class="mission-pts-pill">🎁 +₽ ${leagueCoins}</span>
        </div>
        <div class="dash-bar-track" style="margin-top:6px;max-width:340px">
          <div class="dash-bar-fill ${badgeCount >= 8 ? "is-ok" : "is-accent"}" style="width:${leaguePct}%"></div>
        </div>
      </div>
      <div>
        ${
          eco.leagueRewarded
            ? `<span class="meta-pill guide-active-pill">✓ Hecha</span>`
            : leagueClaimable
            ? `<button type="button" class="btn btn-primary btn-sm" id="btn-eco-claim-league">🏆 Reclamar +₽ ${leagueCoins}</button>`
            : `<span class="dd-sub">Faltan ${Math.max(0, 8 - badgeCount)} medalla(s)</span>`
        }
      </div>
    </div>
  `
    : "";

  const segTabsHtml = `
    <div class="eco-seg-tabs" role="tablist" aria-label="Vista de Misiones y Reto Diario">
      <button
        type="button"
        class="eco-seg-btn ${missionsView === "missions" ? "active" : ""}"
        data-eco-missions-view="missions"
        role="tab"
      >
        🎯 Misiones
        ${missionsTabBadge > 0 ? `<span class="tab-pill eco-pill-hot">${missionsTabBadge}</span>` : ""}
      </button>
      <button
        type="button"
        class="eco-seg-btn ${missionsView === "daily" ? "active" : ""}"
        data-eco-missions-view="daily"
        role="tab"
      >
        🧩 Reto Diario (${solvedTotal}/4)
        ${canClaimDaily ? `<span class="tab-pill eco-pill-hot">🎁</span>` : solvedTotal < 4 ? `<span class="eco-notify-dot" title="Reto pendiente hoy"></span>` : ""}
      </button>
    </div>
  `;

  if (missionsView === "daily") {
    return `
      <div class="eco-minigames-stack">
        ${segTabsHtml}
        <section class="card section-card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🧩 Reto Diario (${solvedTotal}/4 · ${esc(day)})</h2>
              <p class="card-desc">Adivina los 4 Pokémon del día para reclamar ₽ ${eco.config.coinsPerDaily}.</p>
            </div>
            ${
              canClaimDaily
                ? `<button type="button" class="btn btn-primary btn-sm" id="btn-eco-claim-daily">🎁 Reclamar ₽ ${eco.config.coinsPerDaily}</button>`
                : dc.claimed
                ? `<span class="meta-pill guide-active-pill">✓ Premio reclamado hoy</span>`
                : `<span class="meta-pill">Premio: ₽ ${eco.config.coinsPerDaily}</span>`
            }
          </div>

          <div class="daily-modes-bar">
            ${modeDefs
              .map(
                (md) =>
                  `<button type="button" class="mini-btn ${mode === md.id ? "active" : ""}" data-eco-daily-mode="${md.id}">${md.label} ${dc.modes[md.id]?.solved ? "✅" : ""}</button>`
              )
              .join("")}
          </div>

          ${clueHtml}
          ${hintsHtml}

          ${
            modeState.solved && targetSp
              ? `<div class="eco-result-banner is-win" style="margin-top:10px">🎉 ¡Acertaste! Era <strong>${esc(targetSp.name)}</strong> (${modeState.guesses.length} intento(s)).</div>`
              : `<div class="qa-search-wrap eco-daily-search">
                  <input type="text" id="eco-daily-input" class="text-input" placeholder="Escribe un Pokémon para probar…" autocomplete="off" />
                  <div id="eco-daily-dd" class="search-dropdown hidden"></div>
                </div>`
          }

          ${guessesHtml}
        </section>
      </div>
    `;
  }

  return `
    <div class="eco-minigames-stack">
      ${segTabsHtml}
      <section class="card section-card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🎯 Misiones del Locke</h2>
            <p class="card-desc">Se completan automáticamente al guardar tu partida.</p>
          </div>
          <div class="eco-missions-controls">
            <input type="text" id="eco-missions-search" class="text-input eco-inline-search" placeholder="Buscar misión, tipo o premio…" value="${esc(ctx.missionsQuery || "")}" autocomplete="off" />
            ${
              claimableMissionsCount >= 2 || (claimableMissionsCount >= 1 && leagueClaimable)
                ? `<button type="button" class="btn btn-primary btn-sm" id="btn-eco-claim-all-missions">🎁 Canjear todas (${missionsTabBadge})</button>`
                : ""
            }
            <div class="mission-filter-pills" role="group" aria-label="Filtrar misiones">
              <button type="button" class="mini-btn ${missionsFilter === "pending" ? "active" : ""}" data-eco-missions-filter="pending">Pendientes</button>
              <button type="button" class="mini-btn ${missionsFilter === "ready" ? "active" : ""}" data-eco-missions-filter="ready">Listas (${missionsTabBadge})</button>
              <button type="button" class="mini-btn ${missionsFilter === "repeatable" ? "active" : ""}" data-eco-missions-filter="repeatable">🔁 Repetibles (${repeatableCount})</button>
              <button type="button" class="mini-btn ${missionsFilter === "all" ? "active" : ""}" data-eco-missions-filter="all">Todas (${missionsRows.length})</button>
            </div>
          </div>
        </div>
        ${leagueHtml}
        ${missionsHtml}
      </section>
    </div>
  `;
}

function _ecoUiRenderSelectedMonPreview(mon, byId, previewId) {
  const esc = _ecoUiEsc;
  if (!mon) {
    return `<div class="trade-mon-preview is-empty" data-trade-preview="${esc(previewId)}"><span class="dd-sub">Sin Pokémon seleccionado</span></div>`;
  }
  const sp = byId.get(mon.speciesId);
  const name = mon.nickname ? `${mon.nickname} (${sp?.name || mon.speciesId})` : sp?.name || mon.speciesId;
  const sub = [`Nv.${mon.level || 5}`, mon.ability || ""].filter(Boolean).join(" · ");
  return `
    <div class="trade-mon-preview" data-trade-preview="${esc(previewId)}">
      <img data-eco-sp="${esc(mon.speciesId)}" alt="${esc(sp?.name || mon.speciesId)}" class="dash-gy-sprite" />
      <div class="trade-mon-preview-meta">
        <strong>${esc(name)}</strong>
        <span class="dd-sub">${esc(sub)}</span>
      </div>
    </div>
  `;
}

function _ecoUiRenderTrades(ctx) {
  const esc = _ecoUiEsc;
  const eco = ctx.locke.economy;
  const living = [...ctx.locke.team, ...ctx.locke.pc];
  const tradeMode = ctx.tradeMode || "direct";
  const poolLabel =
    eco.config.mysteryPoolMode === "similar_bst"
      ? "Stats parecidas (BST)"
      : eco.config.mysteryPoolMode === "base_only"
      ? "Solo formas base"
      : "Cualquiera (aleatorio)";

  const monOpts = living
    .map((m) => {
      const sp = ctx.byId.get(m.speciesId);
      const nm = m.nickname ? `${m.nickname} (${sp?.name || m.speciesId})` : sp?.name || m.speciesId;
      return `<option value="${esc(m.uid)}">${esc(nm)} · Nv.${m.level || 5}</option>`;
    })
    .join("");

  const firstMon = living[0] || null;
  const dirTok = getAvailableTradeTokens(eco, "direct");
  const mysTok = getAvailableTradeTokens(eco, "mystery");
  const freeMode = !eco.config.tradesUseTokens;

  // Incoming & active Firebase trades
  const mySlug = ctx.mySlug || "";
  const now = Date.now();
  const isExpired = (t) => Boolean(t.expiresAt && Number(t.expiresAt) < now && !(t.fromConfirmed && t.toConfirmed));
  const allOnlineTrades = Object.values(ctx.roomTrades || {});
  const pendingDirect = allOnlineTrades.filter(
    (t) => t && t.kind === "direct" && t.status === "open" && !isExpired(t) && (t.fromSlug === mySlug || t.toSlug === mySlug)
  );
  const peers = Object.values(ctx.roomPlayers || {}).filter((p) => p && p.slug !== mySlug);

  const onlineBanners = pendingDirect
    .map((t) => {
      const isFromMe = t.fromSlug === mySlug;
      const myOffer = isFromMe ? t.fromMon : t.toMon;
      const otherOffer = isFromMe ? t.toMon : t.fromMon;
      const myConf = isFromMe ? t.fromConfirmed : t.toConfirmed;
      const otherConf = isFromMe ? t.toConfirmed : t.fromConfirmed;
      const otherName = isFromMe ? t.toName : t.fromName;
      const warnOneSided = Boolean(myOffer) !== Boolean(otherOffer) && (myOffer || otherOffer);
      const minsLeft = t.expiresAt ? Math.max(1, Math.ceil((Number(t.expiresAt) - now) / 60000)) : 15;
      const myOfferObj = myOffer?.uid ? living.find((m) => m.uid === myOffer.uid) || myOffer : null;
      return `
        <div class="trade-active-box">
          <div class="trade-active-head">
            <strong>🤝 Con ${esc(otherName)} <span class="dd-sub" style="font-weight:400">· Expira en ${minsLeft} min</span></strong>
            <button type="button" class="mini-btn" data-trade-cancel="${esc(t.id)}">✕ Cancelar</button>
          </div>
          <div class="trade-neg-grid">
            <div class="trade-side-card">
              <div class="trade-side-head">
                <span class="block-label" style="margin:0">Tu oferta</span>
                <span class="meta-pill ${myConf ? "guide-active-pill" : ""}">${myConf ? "✅ Listo" : "⏳ Pendiente"}</span>
              </div>
              <select class="select-input" data-trade-pick-offer="${esc(t.id)}">
                <option value="">(Sin Pokémon / Donar)</option>
                ${living
                  .map((m) => {
                    const sp = ctx.byId.get(m.speciesId);
                    const nm = m.nickname ? `${m.nickname} (${sp?.name || m.speciesId})` : sp?.name || m.speciesId;
                    return `<option value="${esc(m.uid)}" ${myOffer?.uid === m.uid ? "selected" : ""}>${esc(nm)} Nv.${m.level || 5}</option>`;
                  })
                  .join("")}
              </select>
              ${_ecoUiRenderSelectedMonPreview(myOfferObj, ctx.byId, `online-${t.id}`)}
            </div>
            <div class="trade-side-card">
              <div class="trade-side-head">
                <span class="block-label" style="margin:0">Oferta de ${esc(otherName)}</span>
                <span class="meta-pill ${otherConf ? "guide-active-pill" : ""}">${otherConf ? "✅ Listo" : "⏳ Pendiente"}</span>
              </div>
              <div class="trade-peer-offer">
                ${
                  otherOffer
                    ? _ecoUiRenderSelectedMonPreview(otherOffer, ctx.byId, `peer-${t.id}`)
                    : `<div class="trade-mon-preview is-empty"><span class="dd-sub">Aún sin elegir Pokémon</span></div>`
                }
              </div>
            </div>
          </div>
          ${
            warnOneSided
              ? `<div class="trade-warning-box">⚠️ Oferta unilateral: uno de los dos no ha puesto Pokémon (se comportará como donación).</div>`
              : ""
          }
          <div class="trade-confirm-row">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              data-trade-confirm="${esc(t.id)}"
              ${(!myOffer && !otherOffer) || myConf || dirTok <= 0 ? "disabled" : ""}
            >
              ${myConf ? "Esperando confirmación rival…" : dirTok <= 0 ? "Sin tokens" : "✅ Confirmar intercambio"}
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  let panelHtml = "";
  if (tradeMode === "direct") {
    panelHtml = `
      <div class="trade-panel">
        ${onlineBanners}
        ${
          ctx.isOnline && peers.length > 0
            ? `<div class="trade-offline-box">
                <span class="block-label">Nuevo intercambio 1 a 1 en sala</span>
                <div class="trade-form-row">
                  <select id="trade-direct-peer" class="select-input">
                    ${peers.map((p) => `<option value="${esc(p.slug)}">${esc(p.name || p.slug)}</option>`).join("")}
                  </select>
                  <button type="button" class="btn btn-primary btn-sm" id="btn-trade-propose-online" ${dirTok <= 0 ? "disabled" : ""}>
                    🤝 Proponer intercambio ${freeMode ? "(Gratis)" : "(1 token)"}
                  </button>
                </div>
              </div>`
            : `<div class="trade-offline-box">
                <div class="trade-local-grid">
                  <div class="trade-side-card">
                    <span class="block-label" style="margin:0">Entregas</span>
                    <select id="trade-local-give" class="select-input">
                      ${monOpts || `<option value="">Sin Pokémon disponibles</option>`}
                    </select>
                    ${_ecoUiRenderSelectedMonPreview(firstMon, ctx.byId, "local-give")}
                  </div>
                  <div class="trade-vs-arrow" aria-hidden="true">⇄</div>
                  <div class="trade-side-card">
                    <span class="block-label" style="margin:0">Recibes</span>
                    <div class="trade-recv-row">
                      <div class="qa-search-wrap" style="flex:1;min-width:140px">
                        <input type="text" id="trade-local-receive" class="text-input" placeholder="Pokémon recibido…" autocomplete="off" />
                        <div id="trade-local-dd" class="search-dropdown hidden"></div>
                      </div>
                      <input type="number" id="trade-local-level" class="text-input" value="25" min="1" max="100" style="width:74px" title="Nivel recibido" aria-label="Nivel recibido" />
                    </div>
                    <span class="dd-sub">Simulador local offline</span>
                  </div>
                </div>
                <div class="trade-confirm-row">
                  <button type="button" class="btn btn-primary btn-sm" id="btn-trade-direct-local" ${living.length === 0 || dirTok <= 0 ? "disabled" : ""}>
                    🤝 Completar intercambio ${freeMode ? "(Gratis)" : "(1 token)"}
                  </button>
                </div>
              </div>`
        }
      </div>
    `;
  } else if (tradeMode === "mystery") {
    const lm = ctx.lastMysteryResult;
    panelHtml = `
      <div class="trade-panel">
        <div class="trade-meta-row">
          <span class="meta-pill">Pool: <strong>${poolLabel}</strong></span>
          <span class="meta-pill">Sin legendarios</span>
          <span class="meta-pill">Mismo nivel y mote</span>
        </div>
        <div class="trade-offline-box">
          <div class="trade-simple-grid">
            <div class="ib-field">
              <label for="trade-mystery-mon">Pokémon que entregas</label>
              <select id="trade-mystery-mon" class="select-input">
                ${monOpts || `<option value="">Sin Pokémon disponibles</option>`}
              </select>
            </div>
            ${_ecoUiRenderSelectedMonPreview(firstMon, ctx.byId, "mystery")}
          </div>
          <div class="trade-confirm-row">
            <button type="button" class="btn btn-primary btn-sm" id="btn-trade-mystery-go" ${living.length === 0 || mysTok <= 0 ? "disabled" : ""}>
              🎲 Intercambiar ahora ${freeMode ? "(Gratis)" : "(1 token)"}
            </button>
          </div>
        </div>
        ${
          lm
            ? `<div class="eco-result-banner is-win" style="margin-top:4px;display:flex;align-items:center;gap:10px">
                <img data-eco-sp="${esc(lm.got.speciesId)}" alt="" class="dash-gy-sprite" />
                <span>Entregaste <strong>${esc(lm.gaveName)}</strong> y recibiste <strong>${esc(lm.gotName)} Nv.${lm.got.level}</strong>${lm.got.nickname ? ` ("${esc(lm.got.nickname)}")` : ""} · Hab.: <em>${esc(lm.got.ability)}</em></span>
              </div>`
            : ""
        }
      </div>
    `;
  } else {
    panelHtml = `
      <div class="trade-panel">
        <p class="card-desc">Envía un Pokémon como regalo unilateral. Con la carta <strong>Generoso / Altruista</strong> no gasta tokens.</p>
        <div class="trade-offline-box">
          <div class="trade-simple-grid">
            <div class="ib-field">
              <label for="trade-donate-mon">Pokémon a donar</label>
              <select id="trade-donate-mon" class="select-input">
                ${monOpts || `<option value="">Sin Pokémon disponibles</option>`}
              </select>
            </div>
            <div class="ib-field">
              <label for="trade-donate-target">Destinatario</label>
              <select id="trade-donate-target" class="select-input">
                ${
                  ctx.isOnline && peers.length > 0
                    ? peers.map((p) => `<option value="${esc(p.slug)}">${esc(p.name || p.slug)}</option>`).join("")
                    : `<option value="local_peer">Colega (registro local)</option>`
                }
              </select>
            </div>
          </div>
          <div style="margin-top:10px">
            ${_ecoUiRenderSelectedMonPreview(firstMon, ctx.byId, "donate")}
          </div>
          <label class="check-inline" style="margin-top:10px">
            <input type="checkbox" id="chk-trade-donate-card" />
            Cumple carta Generoso / Altruista (Gratis · 0 tokens)
          </label>
          <div class="trade-confirm-row">
            <button type="button" class="btn btn-primary btn-sm" id="btn-trade-donate-go" ${living.length === 0 ? "disabled" : ""}>
              🎁 Donar Pokémon
            </button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="eco-minigames-stack">
      <div class="eco-seg-tabs" role="tablist" aria-label="Tipo de intercambio">
        <button type="button" class="eco-seg-btn ${tradeMode === "direct" ? "active" : ""}" data-eco-trade-mode="direct" role="tab">🤝 Directo</button>
        <button type="button" class="eco-seg-btn ${tradeMode === "mystery" ? "active" : ""}" data-eco-trade-mode="mystery" role="tab">🎲 Misterioso</button>
        <button type="button" class="eco-seg-btn ${tradeMode === "donate" ? "active" : ""}" data-eco-trade-mode="donate" role="tab">🎁 Donar</button>
      </div>

      <section class="card section-card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🔄 Intercambios</h2>
            <p class="card-desc">Intercambio directo, misterioso o donación. Prioridad: token específico → general.</p>
          </div>
          <span class="meta-pill">${freeMode ? "Gratis" : "1 token / intercambio"}</span>
        </div>

        ${panelHtml}

        ${
          eco.tradeHistory.length > 0
            ? `<details class="eco-clean-details" style="margin-top:14px">
                <summary>🕘 Historial de intercambios (${eco.tradeHistory.length})</summary>
                <div class="eco-log-list" style="margin-top:8px">${eco.tradeHistory
                  .slice(0, 20)
                  .map((h) => `<div class="eco-log-row"><span>${esc(h.text || [h.name, h.note].filter(Boolean).join(" — "))}</span><span class="dd-sub">${_ecoUiFormatTime(h.at)}</span></div>`)
                  .join("")}</div>
              </details>`
            : ""
        }
      </section>
    </div>
  `;
}

export function renderEconomyHub(container, ctx) {
  if (!container || !ctx) return;
  const missionsRows = evaluateAutoMissions(ctx.locke, ctx.byId);

  let bodyHtml = "";
  if (ctx.subtab === "shop") bodyHtml = _ecoUiRenderShop(ctx);
  else if (ctx.subtab === "inventory") bodyHtml = _ecoUiRenderInventory(ctx);
  else if (ctx.subtab === "minigames") bodyHtml = _ecoUiRenderMinigames(ctx);
  else if (ctx.subtab === "missions") bodyHtml = _ecoUiRenderMissionsAndDaily(ctx, missionsRows);
  else if (ctx.subtab === "trades") bodyHtml = _ecoUiRenderTrades(ctx);

  container.innerHTML =
    _ecoUiRenderWalletAndTabs(ctx, missionsRows) +
    _ecoUiRenderRedeemGuide(ctx.redeemGuide) +
    bodyHtml;
  _ecoUiAttachSprites(container, ctx.byId, ctx.attachSprite);

  // Redeem guide handlers
  container.querySelector("#btn-eco-close-guide")?.addEventListener("click", () => ctx.onCloseRedeemGuide?.());
  container.querySelectorAll("[data-eco-guide-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.ecoGuideNav);
      const act = ctx.redeemGuide?.actions?.[idx];
      if (act?.nav) ctx.onGuideNavigate?.(act.nav);
    });
  });

  // Shop handlers
  container.querySelectorAll("[data-eco-pocket]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onShopPocket?.(btn.dataset.ecoPocket));
  });
  container.querySelector("#eco-shop-search")?.addEventListener("input", (e) => {
    ctx.onShopQuery?.(e.target.value);
  });
  container.querySelector("#chk-eco-shop-affordable")?.addEventListener("change", (e) => {
    ctx.onShopAffordableToggle?.(e.target.checked);
  });
  container.querySelector("#btn-eco-toggle-history")?.addEventListener("click", () => ctx.onToggleHistory?.());
  container.querySelector("#btn-eco-toggle-cfg")?.addEventListener("click", () => ctx.onToggleConfig?.());
  container.querySelector("#btn-eco-reset-cfg")?.addEventListener("click", () => ctx.onResetConfig?.());
  container.querySelectorAll("[data-eco-cfg]").forEach((inp) => {
    inp.addEventListener("change", () => ctx.onConfigChange?.(inp.dataset.ecoCfg, inp.type === "number" ? Number(inp.value) : inp.value));
  });
  container.querySelectorAll("[data-eco-cfg-chk]").forEach((chk) => {
    chk.addEventListener("change", () => ctx.onConfigChange?.(chk.dataset.ecoCfgChk, chk.checked));
  });
  container.querySelectorAll("[data-eco-preview]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onPreviewItem?.(btn.dataset.ecoPreview));
  });
  container.querySelectorAll("[data-eco-buy]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onBuyItem?.(btn.dataset.ecoBuy));
  });

  // Inventory handlers
  container.querySelector("#eco-inv-search")?.addEventListener("input", (e) => ctx.onInvQuery?.(e.target.value));
  container.querySelector("#btn-eco-inject-all-bb2")?.addEventListener("click", () => ctx.onInjectAllBb2?.());
  container.querySelector("#chk-eco-show-used")?.addEventListener("change", (e) => ctx.onToggleShowUsed?.(e.target.checked));
  container.querySelectorAll("[data-inv-act]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onInventoryAction?.(btn.dataset.invAct, btn.dataset.invUid));
  });
  container.querySelector("#btn-eco-egg-tap")?.addEventListener("click", () => ctx.onEggTap?.());
  container.querySelector("#btn-eco-egg-claim")?.addEventListener("click", () => ctx.onEggClaim?.());
  container.querySelector("#btn-eco-cancel-action")?.addEventListener("click", () => ctx.onCancelInvModal?.());
  container.querySelectorAll("[data-eco-choose-val]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onPickPoolChoice?.(btn.dataset.ecoChooseVal, btn.dataset.ecoChooseLabel));
  });
  container.querySelector("#btn-eco-goto-save-rom")?.addEventListener("click", () => {
    ctx.onGuideNavigate?.({ tab: "save" });
  });
  container.querySelector("#eco-pick-mon-search")?.addEventListener("input", (e) => {
    ctx.onPickMonFilter?.(e.target.value);
  });
  container.querySelectorAll("[data-eco-pick-mon]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onSelectInvMon?.(btn.dataset.ecoPickMon));
  });
  container.querySelector("#eco-pick-ab-search")?.addEventListener("input", (e) => {
    ctx.onSearchInvAbility?.(e.target.value);
  });
  container.querySelectorAll("[data-eco-pick-ab]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onSelectInvAbility?.(btn.dataset.ecoPickAb));
  });
  container.querySelector("#btn-eco-roll-ab")?.addEventListener("click", () => ctx.onRollInvAbility?.());
  container.querySelector("#btn-eco-back-pick-mon")?.addEventListener("click", () => ctx.onBackToPickMon?.());
  container.querySelector("#btn-eco-confirm-apply")?.addEventListener("click", () => ctx.onConfirmInvApply?.());

  // Minigames handlers
  container.querySelector("#btn-eco-spin-roulette")?.addEventListener("click", () => ctx.onSpinRoulette?.());
  container.querySelector("#btn-eco-goto-missions")?.addEventListener("click", () => {
    ctx.onGuideNavigate?.({ subtab: "missions", missionsView: "missions", missionsFilter: "pending" });
  });
  container.querySelector("#btn-eco-buy-scratch")?.addEventListener("click", () => {
    const qty = Math.max(1, Math.min(99, Number(container.querySelector("#eco-scratch-qty")?.value) || 1));
    ctx.onBuyScratch?.(qty);
  });
  container.querySelector("#btn-eco-use-scratch")?.addEventListener("click", () => ctx.onUseScratch?.());
  container.querySelectorAll("[data-eco-scratch-idx]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onScratchReveal?.(Number(btn.dataset.ecoScratchIdx)));
  });
  container.querySelector("#btn-eco-scratch-all")?.addEventListener("click", () => ctx.onScratchRevealAll?.());
  container.querySelector("#btn-eco-spin-gacha")?.addEventListener("click", () => ctx.onSpinGacha?.());
  container.querySelector("#btn-eco-refill-gacha")?.addEventListener("click", () => ctx.onRefillGacha?.());
  container.querySelectorAll("[data-gacha-exchange]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onGachaExchange?.(btn.dataset.gachaExchange));
  });
  container.querySelectorAll("[data-gacha-fuse]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onGachaFuse?.(btn.dataset.gachaFuse));
  });

  // Missions & Daily Challenge handlers
  container.querySelector("#eco-missions-search")?.addEventListener("input", (e) => ctx.onMissionsQuery?.(e.target.value));
  container.querySelector("#btn-eco-claim-all-missions")?.addEventListener("click", () => ctx.onClaimAllMissions?.());
  container.querySelectorAll("[data-eco-missions-view]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onMissionsView?.(btn.dataset.ecoMissionsView));
  });
  container.querySelectorAll("[data-eco-missions-filter]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onMissionsFilter?.(btn.dataset.ecoMissionsFilter));
  });
  container.querySelector("#chk-eco-show-completed")?.addEventListener("change", (e) => ctx.onToggleCompletedMissions?.(e.target.checked));
  container.querySelectorAll("[data-eco-claim-mission]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onClaimMission?.(btn.dataset.ecoClaimMission));
  });
  container.querySelectorAll("[data-eco-mission-cta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = missionsRows.find((r) => r.mission.id === btn.dataset.ecoMissionCta);
      if (row?.mission?.ctaAction) ctx.onGuideNavigate?.(row.mission.ctaAction);
    });
  });
  container.querySelectorAll("[data-eco-mission-shop]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onJumpToShopItem?.(btn.dataset.ecoMissionShop));
  });
  container.querySelectorAll("[data-eco-daily-mode]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onDailyMode?.(btn.dataset.ecoDailyMode));
  });
  container.querySelector("#chk-eco-pixel-color")?.addEventListener("change", (e) => ctx.onPixelColorToggle?.(e.target.checked));
  container.querySelector("#btn-eco-claim-daily")?.addEventListener("click", () => ctx.onClaimDaily?.());
  container.querySelector("#btn-eco-claim-league")?.addEventListener("click", () => ctx.onClaimLeague?.());

  const dailyInput = container.querySelector("#eco-daily-input");
  const dailyDd = container.querySelector("#eco-daily-dd");
  if (dailyInput && dailyDd && ctx.attachSpeciesPicker) {
    const usedIds = new Set(ctx.locke.economy.dailyChallenge.modes[ctx.dailyMode || "classic"]?.guesses || []);
    ctx.attachSpeciesPicker(dailyInput, dailyDd, usedIds, (sp) => {
      ctx.onDailyGuess?.(sp);
    });
  }

  // Trades handlers
  const livingByUid = new Map([...ctx.locke.team, ...ctx.locke.pc].map((m) => [m.uid, m]));
  const bindTradePreview = (selectSelector, previewId) => {
    const sel = container.querySelector(selectSelector);
    if (!sel) return;
    sel.addEventListener("change", () => {
      const box = container.querySelector(`[data-trade-preview="${previewId}"]`);
      if (!box) return;
      const mon = livingByUid.get(sel.value) || null;
      const temp = document.createElement("div");
      temp.innerHTML = _ecoUiRenderSelectedMonPreview(mon, ctx.byId, previewId);
      const next = temp.firstElementChild;
      if (next) {
        box.replaceWith(next);
        _ecoUiAttachSprites(next, ctx.byId, ctx.attachSprite);
      }
    });
  };
  bindTradePreview("#trade-local-give", "local-give");
  bindTradePreview("#trade-mystery-mon", "mystery");
  bindTradePreview("#trade-donate-mon", "donate");

  container.querySelectorAll("[data-eco-trade-mode]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onTradeMode?.(btn.dataset.ecoTradeMode));
  });
  container.querySelector("#btn-trade-propose-online")?.addEventListener("click", () => {
    const peerSlug = container.querySelector("#trade-direct-peer")?.value;
    if (peerSlug) ctx.onProposeDirectOnline?.(peerSlug);
  });
  container.querySelectorAll("[data-trade-cancel]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onCancelTrade?.(btn.dataset.tradeCancel));
  });
  container.querySelectorAll("[data-trade-pick-offer]").forEach((sel) => {
    sel.addEventListener("change", () => ctx.onUpdateTradeOffer?.(sel.dataset.tradePickOffer, sel.value));
  });
  container.querySelectorAll("[data-trade-confirm]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.onConfirmTrade?.(btn.dataset.tradeConfirm));
  });

  const recInput = container.querySelector("#trade-local-receive");
  const recDd = container.querySelector("#trade-local-dd");
  if (recInput && recDd && ctx.attachSpeciesPicker) {
    ctx.attachSpeciesPicker(recInput, recDd, new Set(), (sp) => {
      ctx.onPickLocalTradeReceive?.(sp);
      recInput.value = sp.name;
    });
  }
  container.querySelector("#btn-trade-direct-local")?.addEventListener("click", () => {
    const giveUid = container.querySelector("#trade-local-give")?.value;
    const recvText = recInput?.value.trim() || "";
    const recvLv = Math.max(1, Math.min(100, Number(container.querySelector("#trade-local-level")?.value) || 25));
    ctx.onCompleteLocalDirectTrade?.(giveUid, recvText, recvLv);
  });
  container.querySelector("#btn-trade-mystery-go")?.addEventListener("click", () => {
    const monUid = container.querySelector("#trade-mystery-mon")?.value;
    if (monUid) ctx.onMysteryTrade?.(monUid);
  });
  container.querySelector("#btn-trade-donate-go")?.addEventListener("click", () => {
    const monUid = container.querySelector("#trade-donate-mon")?.value;
    const targetSlug = container.querySelector("#trade-donate-target")?.value;
    const isCardFree = Boolean(container.querySelector("#chk-trade-donate-card")?.checked);
    if (monUid) ctx.onDonateMon?.(monUid, targetSlug, isCardFree);
  });
}
