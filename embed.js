/**
 * LotReel 1-Line VDP Website Embed (v1.1)
 *
 * Preferred per-dealer install (remotely configurable without re-editing dealer site):
 *   <script src="https://lotreel.co/embeds/the-trading-post/embed.js" async></script>
 *
 * Direct universal install:
 *   <script src="https://lotreel.co/embed.js" data-dealer="the-trading-post" async></script>
 *
 * Optional attributes / window.__LOTREEL_EMBED_CONFIG__ keys:
 *   position / data-position = "bottom-right" | "bottom-left"
 *   offset   / data-offset   = bottom offset in px (e.g. "88" to float above a chat bubble)
 *   label    / data-label    = pill button text (default "Watch Video")
 *   vin      / data-vin      = explicit VIN override
 *   api      / data-api      = API origin override (default "https://api.lotreel.co")
 */
(function () {
  "use strict";

  var cfg = window.__LOTREEL_EMBED_CONFIG__ || {};
  var scriptEl =
    document.currentScript ||
    document.querySelector('script[src*="lotreel.co/embed.js"],script[data-dealer]');

  function readOpt(attr, key, fallback) {
    if (scriptEl && scriptEl.getAttribute(attr)) return scriptEl.getAttribute(attr);
    if (cfg[key] !== undefined && cfg[key] !== null && cfg[key] !== "") return String(cfg[key]);
    return fallback;
  }

  var DEALER = readOpt("data-dealer", "dealer", "").trim().toLowerCase();
  if (!DEALER) return;

  var API_BASE = readOpt("data-api", "api", "https://api.lotreel.co").replace(/\/$/, "");
  var POSITION = readOpt("data-position", "position", "bottom-right").toLowerCase();
  var BOTTOM_OFFSET = Math.max(8, parseInt(readOpt("data-offset", "offset", "20"), 10) || 20);
  var PILL_LABEL = readOpt("data-label", "label", "Watch Video").trim() || "Watch Video";
  var EXPLICIT_VIN = readOpt("data-vin", "vin", "").trim().toUpperCase();

  var HAS_EXPLICIT_POS = Boolean((scriptEl && scriptEl.getAttribute("data-position")) || cfg.position);
  var HAS_EXPLICIT_OFFSET = Boolean((scriptEl && scriptEl.getAttribute("data-offset")) || (cfg.offset !== undefined && cfg.offset !== null && cfg.offset !== ""));
  var HAS_EXPLICIT_LABEL = Boolean((scriptEl && scriptEl.getAttribute("data-label")) || cfg.label);

  var VIN_RE = /\b[A-HJ-NPR-Z0-9]{17}\b/i;

  function isValidVin(candidate) {
    if (!candidate || candidate.length !== 17) return false;
    // Reject obvious 17-char hex hashes or all-letter words (VINs contain digits)
    if (!/\d/.test(candidate) || !/[A-Z]/i.test(candidate)) return false;
    return /^[A-HJ-NPR-Z0-9]{17}$/i.test(candidate);
  }

  function walkJsonLdForVin(node) {
    if (!node) return "";
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) {
        var found = walkJsonLdForVin(node[i]);
        if (found) return found;
      }
      return "";
    }
    if (typeof node === "object") {
      var direct = node.vehicleIdentificationNumber || node.vin || node.VIN;
      if (typeof direct === "string" && isValidVin(direct.trim())) return direct.trim().toUpperCase();
      if (typeof node.sku === "string" && isValidVin(node.sku.trim())) return node.sku.trim().toUpperCase();
      if (node["@graph"]) return walkJsonLdForVin(node["@graph"]);
      for (var key in node) {
        if (Object.prototype.hasOwnProperty.call(node, key) && typeof node[key] === "object") {
          var nested = walkJsonLdForVin(node[key]);
          if (nested) return nested;
        }
      }
    }
    return "";
  }

  function detectVehicleIds() {
    var vin = EXPLICIT_VIN;
    var stock = "";

    // 1. URL path / query
    if (!vin) {
      var urlMatch = location.href.match(VIN_RE);
      if (urlMatch && isValidVin(urlMatch[0])) vin = urlMatch[0].toUpperCase();
    }

    // 2. JSON-LD structured data (used by CarsForSale, DealerCenter, Dealer.com, AutoRevo)
    if (!vin) {
      var ldScripts = document.querySelectorAll('script[type="application/ld+json"]');
      for (var i = 0; i < ldScripts.length; i++) {
        try {
          var parsed = JSON.parse(ldScripts[i].textContent || "");
          var found = walkJsonLdForVin(parsed);
          if (found) {
            vin = found;
            break;
          }
        } catch (e) {}
      }
    }

    // 3. Microdata & data-* attributes
    if (!vin) {
      var attrEl = document.querySelector(
        '[itemprop="vehicleIdentificationNumber"], [data-vin], meta[name="vin" i], meta[property*="vin" i]'
      );
      if (attrEl) {
        var raw =
          attrEl.getAttribute("data-vin") ||
          attrEl.getAttribute("content") ||
          attrEl.textContent ||
          "";
        var m = raw.trim().match(VIN_RE);
        if (m && isValidVin(m[0])) vin = m[0].toUpperCase();
      }
    }

    // 4. Labeled VIN / Stock # text in body (bounded scan so it's instant)
    var bodyText = (document.body && document.body.innerText ? document.body.innerText : "").slice(0, 35000);
    if (!vin && bodyText) {
      var vinLabelMatch = bodyText.match(/\bVIN\s*[:#-]?\s*([A-HJ-NPR-Z0-9]{17})\b/i);
      if (vinLabelMatch && isValidVin(vinLabelMatch[1])) {
        vin = vinLabelMatch[1].toUpperCase();
      }
    }
    if (bodyText) {
      var stockMatch = bodyText.match(/\bStock(?:\s*(?:#|No\.?|Number))?\s*[:#-]?\s*([A-Z0-9-]{3,16})\b/i);
      if (stockMatch) stock = stockMatch[1].toUpperCase();
    }

    return { vin: vin, stock: stock };
  }

  function track(vin, eventType, aspect) {
    var payload = {
      dealer: DEALER,
      vin: vin || "",
      source: "vdp",
      event: eventType,
      aspect: aspect || "",
      page_url: location.href,
    };
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          API_BASE + "/public/track",
          new Blob([JSON.stringify(payload)], { type: "text/plain" })
        );
        return;
      }
    } catch (e) {}
    fetch(API_BASE + "/public/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(function () {});
  }

  function mountWidget(data) {
    if (document.getElementById("lotreel-vdp-host")) return;

    var host = document.createElement("div");
    host.id = "lotreel-vdp-host";
    host.style.cssText = "all:initial;position:fixed;z-index:2147483000;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif !important;";
    var shadow = host.attachShadow({ mode: "open" });

    var accent = data.accent_color || "#0b6fb8";
    var effPos = (!HAS_EXPLICIT_POS && data.embed_position) ? String(data.embed_position).toLowerCase() : POSITION;
    var effOffset = (!HAS_EXPLICIT_OFFSET && data.embed_offset) ? (Math.max(8, parseInt(data.embed_offset, 10) || 20)) : BOTTOM_OFFSET;
    var effLabel = (!HAS_EXPLICIT_LABEL && data.embed_label) ? String(data.embed_label).trim() : PILL_LABEL;
    var sideCss = effPos === "bottom-left" ? "left:20px;" : "right:20px;";
    var telHref = data.dealer_phone ? "tel:" + data.dealer_phone.replace(/[^+\d]/g, "") : "";

    var style = document.createElement("style");
    style.textContent =
      ":host{all:initial;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif !important;}" +
      ".lr-modal,.lr-modal *,.lr-title,.lr-price,.lr-cta,.lr-close,.lr-pill,.lr-pill *,.lr-lbl,.lr-sub{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif !important;}" +
      ".lr-pill{" +
        "position:fixed;bottom:" + effOffset + "px;" + sideCss + "z-index:2147483000;" +
        "display:flex;align-items:center;gap:10px;padding:7px 14px 7px 7px;" +
        "background:#1e2124;color:#fff;border:1px solid rgba(255,255,255,.16);" +
        "border-radius:999px;cursor:pointer;box-shadow:0 12px 32px rgba(0,0,0,.35);" +
        "transition:transform .16s ease,box-shadow .16s ease;max-width:calc(100vw - 32px);" +
      "}" +
      ".lr-pill:hover{transform:translateY(-2px);box-shadow:0 16px 36px rgba(0,0,0,.45);}" +
      ".lr-thumb{position:relative;width:44px;height:44px;border-radius:999px;overflow:hidden;background:#000;flex-shrink:0;border:2px solid " + accent + ";}" +
      ".lr-thumb img{width:100%;height:100%;object-fit:cover;display:block;opacity:.85;}" +
      ".lr-play-dot{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.28);}" +
      ".lr-play-dot svg{width:16px;height:16px;fill:#fff;margin-left:2px;}" +
      ".lr-txt{text-align:left;line-height:1.2;}" +
      ".lr-lbl{font-size:13px;font-weight:700;letter-spacing:-.01em;color:#fff;display:block;}" +
      ".lr-sub{font-size:11px;color:#c2c7cc;display:block;max-width:170px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}" +
      ".lr-backdrop{position:fixed;inset:0;background:rgba(12,14,17,.82);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;padding:16px;z-index:2147483001;}" +
      ".lr-backdrop.open{display:flex;}" +
      ".lr-modal{background:#16181b;color:#fff;border:1px solid rgba(255,255,255,.14);border-radius:12px;width:100%;max-width:760px;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.6);}" +
      ".lr-modal.portrait{max-width:410px;}" +
      ".lr-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.1);}" +
      ".lr-title{font-size:15px;font-weight:700;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}" +
      ".lr-close{background:rgba(255,255,255,.1);border:0;color:#fff;width:32px;height:32px;border-radius:999px;font-size:18px;line-height:1;cursor:pointer;flex-shrink:0;}" +
      ".lr-close:hover{background:rgba(255,255,255,.22);}" +
      ".lr-video-wrap{background:#000;width:100%;}" +
      ".lr-video-wrap video{width:100%;max-height:72vh;display:block;background:#000;}" +
      ".lr-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;flex-wrap:wrap;}" +
      ".lr-price{font-size:15px;font-weight:700;color:#fff;}" +
      ".lr-cta{display:inline-flex;align-items:center;padding:8px 14px;border-radius:6px;background:" + accent + ";color:#fff;text-decoration:none;font-size:13px;font-weight:700;}";

    var pill = document.createElement("button");
    pill.type = "button";
    pill.className = "lr-pill";
    pill.setAttribute("aria-label", effLabel + " for " + (data.title || "this vehicle"));
    pill.innerHTML =
      '<span class="lr-thumb">' +
        (data.poster ? '<img src="' + data.poster.replace(/"/g, "&quot;") + '" alt="">' : "") +
        '<span class="lr-play-dot"><svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"></polygon></svg></span>' +
      "</span>" +
      '<span class="lr-txt">' +
        '<span class="lr-lbl">' + effLabel.replace(/</g, "&lt;") + "</span>" +
        '<span class="lr-sub">' + (data.title || "Vehicle overview").replace(/</g, "&lt;") + "</span>" +
      "</span>";

    var backdrop = document.createElement("div");
    backdrop.className = "lr-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    var isMobile = window.innerWidth < 680;
    var aspect = (isMobile && data.video_9x16) || !data.video_16x9 ? "9x16" : "16x9";
    var videoSrc = aspect === "9x16" ? data.video_9x16 : data.video_16x9;

    backdrop.innerHTML =
      '<div class="lr-modal' + (aspect === "9x16" ? " portrait" : "") + '">' +
        '<div class="lr-head">' +
          '<p class="lr-title">' + (data.title || "Vehicle Video").replace(/</g, "&lt;") + "</p>" +
          '<button class="lr-close" type="button" aria-label="Close video">&times;</button>' +
        "</div>" +
        '<div class="lr-video-wrap">' +
          '<video controls playsinline preload="none"' + (data.poster ? ' poster="' + data.poster.replace(/"/g, "&quot;") + '"' : "") + '>' +
            '<source src="' + videoSrc.replace(/"/g, "&quot;") + '" type="video/mp4">' +
          "</video>" +
        "</div>" +
        '<div class="lr-foot">' +
          '<span class="lr-price">' + (data.price_display || "").replace(/</g, "&lt;") + "</span>" +
          (telHref ? '<a class="lr-cta" href="' + telHref + '">Call ' + data.dealer_phone.replace(/</g, "&lt;") + "</a>" : "") +
        "</div>" +
      "</div>";

    shadow.appendChild(style);
    shadow.appendChild(pill);
    shadow.appendChild(backdrop);
    document.body.appendChild(host);

    var video = shadow.querySelector("video");
    var closeBtn = shadow.querySelector(".lr-close");
    var ctaLink = shadow.querySelector(".lr-cta");
    var played = false;
    var completed = false;

    track(data.vin, "page_view", aspect);

    function openModal() {
      backdrop.classList.add("open");
      video.play().catch(function () {});
    }
    function closeModal() {
      video.pause();
      backdrop.classList.remove("open");
    }

    pill.addEventListener("click", openModal);
    closeBtn.addEventListener("click", closeModal);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && backdrop.classList.contains("open")) closeModal();
    });

    video.addEventListener("play", function () {
      if (!played) {
        played = true;
        track(data.vin, "video_play", aspect);
      }
    });
    video.addEventListener("timeupdate", function () {
      if (!completed && video.duration > 0 && video.currentTime / video.duration >= 0.75) {
        completed = true;
        track(data.vin, "video_complete", aspect);
      }
    });
    if (ctaLink) {
      ctaLink.addEventListener("click", function () {
        track(data.vin, "cta_click", aspect);
      });
    }
  }

  function unmountWidget() {
    var existing = document.getElementById("lotreel-vdp-host");
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
  }

  var lastCheckedKey = "";

  function boot() {
    var ids = detectVehicleIds();
    var key = location.href + "|" + ids.vin + "|" + ids.stock;
    if (key === lastCheckedKey) return;
    lastCheckedKey = key;

    unmountWidget();
    if (!ids.vin && !ids.stock) return;

    var qs =
      "dealer=" + encodeURIComponent(DEALER) +
      (ids.vin ? "&vin=" + encodeURIComponent(ids.vin) : "") +
      (ids.stock ? "&stock=" + encodeURIComponent(ids.stock) : "");

    fetch(API_BASE + "/public/vdp?" + qs, { mode: "cors" })
      .then(function (res) {
        if (res.status !== 200) return null;
        return res.json();
      })
      .then(function (data) {
        if (data && data.ok && (data.video_9x16 || data.video_16x9)) {
          mountWidget(data);
        }
      })
      .catch(function () {
        // Fail silently — never interfere with the dealer's website
      });
  }

  // Watch for client-side SPA route changes (React/Next.js/Dealer.com/DealerInspire sites)
  function watchSpa() {
    var lastHref = location.href;
    function onRouteChange() {
      if (location.href !== lastHref) {
        lastHref = location.href;
        setTimeout(boot, 500);
      }
    }
    window.addEventListener("popstate", onRouteChange);
    ["pushState", "replaceState"].forEach(function (fn) {
      if (history && typeof history[fn] === "function") {
        var orig = history[fn];
        history[fn] = function () {
          var ret = orig.apply(this, arguments);
          onRouteChange();
          return ret;
        };
      }
    });
  }

  function start() {
    boot();
    watchSpa();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
