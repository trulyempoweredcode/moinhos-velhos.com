/* Dates & prices page.
   1) Upcoming retreats: read live from the booking system (MV_CONFIG.apiBase + /api/retreats),
      so a retreat added, closed or put on sale in the booking admin shows here by itself.
      Whole months are shown open until at least OPEN_MIN retreats are on view; later months
      are folded, one per month, so a month's count is always its real count.
   2) Price tables (2026 and 2027, one per data-price-year): read live from MV_CONFIG.apiBase + /api/prices?year=YEAR
      (livePrices below), which the client sets in the booking admin, so each table always matches checkout.
      Only if that request fails, the prices typed in the page are used: with data-eb-percent the
      full price is shown crossed out with the Early Bird price under it, rounded to whole euros
      exactly as the booking system rounds a sale (Pricing::salePrice). */
(function () {
  "use strict";

  var OPEN_MIN = 8;
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function euro(n) { return "€" + Math.round(n).toLocaleString("en-GB"); }
  function ymd(iso) { var d = new Date(iso); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() }; }
  function day(p) { return p.d + " " + MON[p.m]; }

  var ARROW = '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>';
  var CHEVRON = '<svg class="w-4 h-4 text-brand-deep shrink-0 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>';
  var SPARKLE = '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c.6 4.2 2 6.4 6 7-4 .6-5.4 2.8-6 7-.6-4.2-2-6.4-6-7 4-.6 5.4-2.8 6-7Z"></path><path d="M19 15c.3 1.8.9 2.7 2.5 3-1.6.3-2.2 1.2-2.5 3-.3-1.8-.9-2.7-2.5-3 1.6-.3 2.2-1.2 2.5-3Z"></path></svg>';
  var PILL = "inline-flex items-center gap-1 text-xs uppercase tracking-wider font-bold rounded-full px-2.5 py-1";
  var BTN = "inline-flex items-center gap-2 font-semibold text-sm uppercase tracking-wider px-7 py-3.5 rounded-full transition-all duration-300 hover:-translate-y-0.5 bg-leaf text-white hover:bg-leaf-deep hover:shadow-[0_12px_28px_-8px_rgba(4,120,87,0.6)] !px-5 !py-2.5";

  function row(r) {
    var s = ymd(r.startDate), e = ymd(r.endDate);
    var nights = r.nights + " nights" + (r.allowSeven ? " · 7-night option" : "") + (r.lastNights ? (r.label != null ? (r.label ? " · " + esc(r.label) : "") : " · end of the " + r.parentNights + "-night retreat") : "");
    // full: no bed left, or the team set the retreat to Full in the admin (beds may still show free); only open or limited sells
    var full = r.freeBeds <= 0 || (r.status !== "open" && r.status !== "limited");
    var pills = "";
    if (r.salePercent && !full) {
      pills += '<span class="' + PILL + ' bg-gold/15 text-[#9a6d1c]">' + SPARKLE + esc(r.saleLabel || "Special offer") + " · " + esc(r.salePercent) + "% off</span>";
    }
    if (full) {
      pills += '<span class="' + PILL + ' bg-mist text-brand-deep">Fully booked</span>';
    } else if (r.freeBeds <= 3) {
      pills += '<span class="' + PILL + ' bg-mist text-brand-deep">' + (r.freeBeds === 1 ? "1 place left" : r.freeBeds + " places left") + "</span>";
    }
    var price = r.salePercent && r.fromBase > r.fromPrice
      ? '<span class="inline-flex items-center gap-2"><span class="text-sm text-ink/55 line-through">' + euro(r.fromBase) + '</span><span class="text-base font-bold text-brand-deep whitespace-nowrap">from ' + euro(r.fromPrice) + "</span></span>"
        : '<span class="text-base font-bold text-brand-deep whitespace-nowrap">from ' + euro(r.fromPrice) + "</span>";
    var cta = full ? "Join waitlist" : "Book";
    var note = r.salePercent && !full ? '<p class="text-base text-ink/65 mt-2 sm:ml-44">Discount applied automatically at booking.</p>' : "";
    return '<div class="py-4"><div class="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">' +
      '<div class="sm:w-44 shrink-0"><p class="font-semibold text-brand-ink">' + day(s) + " – " + day(e) + '</p><p class="text-base text-ink/65 mt-0.5">' + nights + "</p></div>" +
      '<div class="flex flex-wrap items-center gap-2 flex-1">' + pills + "</div>" +
      '<div class="shrink-0 sm:text-right">' + price + "</div>" +
      '<div class="shrink-0"><a class="' + BTN + '" href="../book/">' + cta + ARROW + "</a></div>" +
      "</div>" + note + "</div>";
  }

  function month(g, open) {
    var n = g.items.filter(function (r) { return !r.lastNights; }).length;   // a 3-night line is part of its retreat, not another one
    return '<details class="group bg-white rounded-2xl border border-ink/5 open:border-brand/40 transition-colors"' + (open ? " open" : "") + ">" +
      '<summary class="flex items-center justify-between gap-4 cursor-pointer list-none px-6 py-5 [&amp;::-webkit-details-marker]:hidden">' +
      '<span class="flex items-center gap-3"><span class="font-display text-2xl font-semibold text-brand-ink">' + MONTHS[g.m] + " " + g.y + "</span>" +
      '<span class="text-[11px] uppercase tracking-wider font-bold rounded-full px-2.5 py-1 bg-mist text-brand-deep">' + n + (n === 1 ? " retreat" : " retreats") + "</span></span>" +
      CHEVRON + "</summary>" +
      '<div class="px-6 pb-2 border-t border-ink/5 divide-y divide-ink/5">' + g.items.map(row).join("") + "</div></details>";
  }

  function renderDates(box, list) {
    var groups = [], last = null, starts = {};
    list.forEach(function (r) { starts[r.id] = r.startDate; });
    // a 3-night line (the last 3 nights of a 10-night retreat) sits straight under its retreat, in its retreat's month
    var at = function (r) { return (r.parentId && starts[r.parentId]) || r.startDate; };
    list.slice().sort(function (a, b) {
      if (at(a) !== at(b)) { return at(a) < at(b) ? -1 : 1; }
      return (a.lastNights ? 1 : 0) - (b.lastNights ? 1 : 0);
    }).forEach(function (r) {
      var p = ymd(at(r)), key = p.y * 12 + p.m;
      if (!last || last.key !== key) { last = { key: key, y: p.y, m: p.m, items: [] }; groups.push(last); }
      last.items.push(r);
    });
    if (!groups.length) {
      box.innerHTML = '<p class="text-base text-ink/65">New dates are on their way. <a href="../contact/" class="text-brand-deep font-semibold underline underline-offset-2">Ask us</a> and we will let you know when they open.</p>';
      return;
    }
    var html = "", shown = 0, folded = false;
    groups.forEach(function (g) {
      var open = shown < OPEN_MIN;
      if (!open && !folded) {
        folded = true;
        html += '<h3 class="text-xs uppercase tracking-[0.2em] text-brand-deep font-semibold pt-6">More dates</h3>';
      }
      html += month(g, open);
      if (open) { shown += g.items.filter(function (r) { return !r.lastNights; }).length; }
    });
    // List (the default, unchanged) and Calendar, switched by a toggle styled like the booking page's
    box.innerHTML = TOGGLE + '<div data-mv-view="list" class="space-y-4">' + html + "</div>" +
      '<div data-mv-view="calendar" class="space-y-5" hidden></div>';
    calendar(box, list);
  }

  /* Calendar view (Richard's request, 29-11-2026): the same retreats as the list, laid out month by
     month like the calendar on the booking page. Shaded days are retreat stays, a dot marks a start
     day; picking a start day highlights that retreat in the cards under the calendar, which are the
     list's own rows (same sale, places left, Fully booked and 3-night lines, same Book button). */
  var TAB = "rounded-full px-5 py-3 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ";
  var TAB_ON = "bg-brand-ink text-white", TAB_OFF = "text-ink/55 hover:text-brand-ink";
  var TOGGLE = '<div class="flex"><div class="inline-flex gap-1 bg-white border border-ink/10 rounded-full p-1" role="group" aria-label="Show the dates as">' +
    '<button type="button" data-mv-show="list" aria-pressed="true" class="' + TAB + TAB_ON + '">List</button>' +
    '<button type="button" data-mv-show="calendar" aria-pressed="false" class="' + TAB + TAB_OFF + '">Calendar</button></div></div>';
  var WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
  var LEFT = '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"></path><path d="M19 12H5"></path></svg>';
  var NAV = "w-11 h-11 rounded-full grid place-items-center border border-ink/10 text-brand-deep disabled:opacity-30 disabled:cursor-not-allowed hover:border-brand/60 transition-colors cursor-pointer";

  function utc(iso) { var p = ymd(iso); return Date.UTC(p.y, p.m, p.d); }
  function isFull(r) { return r.freeBeds <= 0 || (r.status !== "open" && r.status !== "limited"); }
  function longDay(ms) { return new Date(ms).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }); }
  function about(r) {
    var bits = [day(ymd(r.startDate)) + " to " + day(ymd(r.endDate)), r.nights + " nights"];
    if (r.lastNights) { bits.push(r.label ? r.label : "end of the " + r.parentNights + "-night retreat"); }
    if (isFull(r)) { bits.push("fully booked, join the waitlist"); }
    else {
      if (r.salePercent) { bits.push(r.salePercent + "% off"); }
      if (r.freeBeds <= 3) { bits.push(r.freeBeds === 1 ? "1 place left" : r.freeBeds + " places left"); }
    }
    return bits.join(", ");
  }

  function calendar(box, list) {
    var wrap = box.querySelector('[data-mv-view="calendar"]');
    var now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    var items = list.slice().sort(function (a, b) {
      if (a.startDate !== b.startDate) { return a.startDate < b.startDate ? -1 : 1; }
      return (a.lastNights ? 1 : 0) - (b.lastNights ? 1 : 0);
    });
    var months = [];   // every month in which at least one retreat starts, in order
    items.forEach(function (r) {
      var p = from(r), key = p.y * 12 + p.m;
      if (!months.length || months[months.length - 1].key !== key) { months.push({ key: key, y: p.y, m: p.m }); }
    });
    // a retreat already under way is filed under the current month, never under a past one
    function from(r) { var d = new Date(Math.max(utc(r.startDate), today)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; }
    var at = 0, picked = null, drawn = false;

    function grid(mo) {
      var first = Date.UTC(mo.y, mo.m, 1), days = new Date(Date.UTC(mo.y, mo.m + 1, 0)).getUTCDate();
      var pad = (new Date(first).getUTCDay() + 6) % 7, out = "";
      WEEK.forEach(function (w) { out += '<div class="text-xs uppercase tracking-wider font-bold text-ink/45 py-1" aria-hidden="true">' + w + "</div>"; });
      for (var i = 0; i < pad; i++) { out += '<div aria-hidden="true"></div>'; }
      for (var d = 1; d <= days; d++) {
        var t = Date.UTC(mo.y, mo.m, d), starts = [], within = null;
        if (t >= today) {
          items.forEach(function (r) {
            var s = utc(r.startDate), e = utc(r.endDate);
            if (t === s) { starts.push(r); } else if (t > s && t <= e && !within) { within = r; }
          });
        }
        if (starts.length) {
          var open = starts.filter(function (r) { return !isFull(r); }).length > 0;
          var on = starts.some(function (r) { return r.id === picked; });
          var label = longDay(t) + ": " + starts.map(about).join("; ");
          out += '<button type="button" data-mv-day="' + esc(starts.map(function (r) { return r.id; }).join(" ")) + '" aria-label="' + esc(label) + '" title="' + esc(starts.map(about).join("\n")) + '" aria-pressed="' + (on ? "true" : "false") + '"' +
            ' class="h-11 rounded-lg text-base relative transition-colors cursor-pointer ' +
            (on ? "bg-brand text-white font-bold" : open ? "bg-brand/15 text-brand-ink font-bold hover:bg-brand/30" : "bg-sand text-ink/45 font-bold hover:bg-ink/10") + '">' + d +
            (on ? "" : '<span class="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ' + (open ? "bg-brand" : "bg-ink/25") + '" aria-hidden="true"></span>') + "</button>";
        } else if (within) {
          out += '<div aria-hidden="true" class="h-11 rounded-lg text-base grid place-items-center ' + (isFull(within) ? "bg-sand text-ink/35" : "bg-mist text-ink/60") + '">' + d + "</div>";
        } else {
          out += '<div aria-hidden="true" class="h-11 rounded-lg text-base grid place-items-center ' + (t < today ? "text-ink/30" : "text-ink/45") + '">' + d + "</div>";
        }
      }
      return out;
    }

    function cards(mo) {
      return items.filter(function (r) { var p = from(r); return p.y === mo.y && p.m === mo.m; }).map(function (r) {
        return '<div data-mv-card="' + esc(r.id) + '" class="-mx-4 px-4 rounded-xl transition-colors' + (r.id === picked ? " bg-mist" : "") + '">' + row(r) + "</div>";
      }).join("");
    }

    function draw() {
      var mo = months[at];
      wrap.innerHTML =
        '<div class="bg-white rounded-2xl border border-ink/10 p-5">' +
          '<div class="flex items-center justify-between gap-3 mb-4">' +
            '<button type="button" data-mv-nav="-1" class="' + NAV + '" aria-label="Previous month"' + (at === 0 ? " disabled" : "") + ">" + LEFT + "</button>" +
            '<p class="font-display text-2xl font-semibold text-brand-ink text-center" id="mv-cal-month" aria-live="polite">' + MONTHS[mo.m] + " " + mo.y + "</p>" +
            '<button type="button" data-mv-nav="1" class="' + NAV + '" aria-label="Next month"' + (at >= months.length - 1 ? " disabled" : "") + ">" + ARROW + "</button>" +
          "</div>" +
          '<div class="grid grid-cols-7 gap-1 text-center" role="group" aria-labelledby="mv-cal-month">' + grid(mo) + "</div>" +
          '<p class="text-base text-ink/65 mt-4">Shaded days are retreat stays and a dot marks the day each one starts. Pick a start day to see that retreat below.</p>' +
        "</div>" +
        '<div class="bg-white rounded-2xl border border-ink/5 px-6 pb-2 divide-y divide-ink/5">' + cards(mo) + "</div>";
    }

    wrap.addEventListener("click", function (ev) {
      var nav = ev.target.closest("[data-mv-nav]"), dayBtn = ev.target.closest("[data-mv-day]");
      if (nav && !nav.disabled) {
        at = Math.max(0, Math.min(months.length - 1, at + parseInt(nav.getAttribute("data-mv-nav"), 10)));
        var dir = nav.getAttribute("data-mv-nav");
        draw();
        // keep the keyboard where it was; at either end, move to the button that still works
        var again = wrap.querySelector('[data-mv-nav="' + dir + '"]');
        (again && !again.disabled ? again : wrap.querySelector("[data-mv-nav]:not([disabled])") || again).focus();
      } else if (dayBtn) {
        picked = dayBtn.getAttribute("data-mv-day").split(" ")[0];
        draw();
        var card = wrap.querySelector('[data-mv-card="' + picked.replace(/"/g, "") + '"]');
        if (card) {
          var link = card.querySelector("a");
          if (link) { try { link.focus({ preventScroll: true }); } catch (e) { link.focus(); } }
          card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }
    });

    box.querySelector("[data-mv-show]").parentNode.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-mv-show]");
      if (!b || !months.length) { return; }
      var show = b.getAttribute("data-mv-show");
      if (show === "calendar" && !drawn) { draw(); drawn = true; }
      Array.prototype.forEach.call(box.querySelectorAll("[data-mv-show]"), function (x) {
        var on = x.getAttribute("data-mv-show") === show;
        x.setAttribute("aria-pressed", on ? "true" : "false");
        x.className = TAB + (on ? TAB_ON : TAB_OFF);
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-mv-view]"), function (v) { v.hidden = v.getAttribute("data-mv-view") !== show; });
    });
  }

  function loadDates() {
    var box = document.getElementById("mv-dates");
    if (!box) { return; }
    var base = (window.MV_CONFIG && window.MV_CONFIG.apiBase) || "https://book.moinhos-velhos.com";
    var failed = function () {
      box.innerHTML = '<p class="text-base text-ink/65">The dates could not load just now. <a href="../book/" class="text-brand-deep font-semibold underline underline-offset-2">See every date on the booking page</a>.</p>';
    };
    if (!window.fetch) { failed(); return; }
    fetch(base + "/api/retreats", { headers: { Accept: "application/json" } })
      .then(function (res) { if (!res.ok) { throw new Error(res.status); } return res.json(); })
      .then(function (d) { renderDates(box, (d && d.retreats) || []); })
      .catch(failed);
  }

  function earlyBird() {
    var tables = document.querySelectorAll("[data-eb-percent]");
    Array.prototype.forEach.call(tables, function (t) {
      var pct = parseInt(t.getAttribute("data-eb-percent"), 10);
      if (!(pct > 0 && pct < 100)) { return; }
      var paint = function () {
        Array.prototype.forEach.call(t.querySelectorAll("[data-eb-full]"), function (el) {
          var n = parseInt((el.textContent || "").replace(/[^0-9]/g, ""), 10);
          var out = el.parentNode.querySelector("[data-eb-calc]");
          if (!out) {
            out = document.createElement("span");
            out.setAttribute("data-eb-calc", "");
            out.className = "block font-display text-lg font-semibold text-brand-ink";
            el.parentNode.appendChild(out);
            el.className = "block text-sm sm:text-base font-normal text-ink/55 line-through";
          }
          out.textContent = n > 0 ? euro(Math.round(n * (100 - pct) / 100)) : "";
        });
      };
      paint();
      t.addEventListener("input", paint);
    });
  }

  /* Live prices: the table follows the booking admin (Rooms & prices > Prices for retreats starting
     in YEAR), so the page always shows what checkout charges. The Early Bird columns and banner
     follow the sale on that year's retreats; no 3-night prices hides the 3-night column. */
  function setCell(td, full, sale) {
    var el = td.querySelector("[data-eb-full]");
    if (!el) { return; }
    var out = td.querySelector("[data-eb-calc]");
    el.textContent = full == null ? "" : euro(full);
    if (sale != null && full != null) {
      if (!out) {
        out = document.createElement("span");
        out.setAttribute("data-eb-calc", "");
        out.className = "block font-display text-lg font-semibold text-brand-ink";
        td.appendChild(out);
      }
      out.textContent = euro(sale);
      el.className = "block text-sm sm:text-base font-normal text-ink/55 line-through";
    } else {
      if (out) { out.parentNode.removeChild(out); }
      el.className = "font-display text-xl font-semibold text-brand-ink";
    }
  }

  function livePrices() {
    var tables = document.querySelectorAll("[data-price-year]");
    if (!tables.length || !window.fetch) { earlyBird(); return; }
    Array.prototype.forEach.call(tables, liveTable);
  }

  function liveTable(t) {
    var base = (window.MV_CONFIG && window.MV_CONFIG.apiBase) || "https://book.moinhos-velhos.com";
    fetch(base + "/api/prices?year=" + encodeURIComponent(t.getAttribute("data-price-year")), { headers: { Accept: "application/json" } })
      .then(function (res) { if (!res.ok) { throw new Error(res.status); } return res.json(); })
      .then(function (d) {
        var byId = {}, any3 = false;
        (d.types || []).forEach(function (x) { byId[x.id] = x; if (x.price3 != null) { any3 = true; } });
        var eb = d.earlyBird;
        Array.prototype.forEach.call(t.querySelectorAll("tr[data-type]"), function (tr) {
          var x = byId[tr.getAttribute("data-type")];
          if (!x) { return; }
          ["3", "7", "10"].forEach(function (n) {
            var td = tr.querySelector('[data-n="' + n + '"]');
            if (td) { setCell(td, x["price" + n], eb ? x["sale" + n] : null); }
          });
        });
        Array.prototype.forEach.call(t.querySelectorAll('[data-n="3"]'), function (c) { c.style.display = any3 ? "" : "none"; });
        var sec = t.closest ? t.closest("section") : document;
        Array.prototype.forEach.call((sec || document).querySelectorAll("[data-eb-banner], [data-eb-note]"), function (b) { b.style.display = eb ? "" : "none"; });
        if (eb) {
          Array.prototype.forEach.call((sec || document).querySelectorAll("[data-eb-pct]"), function (p) { p.textContent = eb.percent + "%"; });
          Array.prototype.forEach.call((sec || document).querySelectorAll("[data-eb-label]"), function (p) { if (eb.label) { p.textContent = eb.label; } });
        }
      })
      .catch(earlyBird);
  }

  function start() { loadDates(); livePrices(); }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); } else { start(); }
})();
