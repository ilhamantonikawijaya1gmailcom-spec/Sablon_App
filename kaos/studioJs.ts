// Skrip halaman Studio Sablon (disematkan di WebView/iframe).
// Diadaptasi dari katalog-kaos/studio.js: logika tinta otomatis (Multiply/Screen/Solid),
// mask kain, penempatan (geser/skala/putar), impor gambar via aplikasi, dan ekspor kanvas 800 × 800.
// Catatan: sengaja tanpa template literal/backtick agar aman dibungkus String.raw.
export const STUDIO_JS = String.raw`
(function () {
  "use strict";

  var DATA = window.__KAOS_DATA__ || {};
  var COLORS = Array.isArray(DATA.colors) ? DATA.colors : [];
  var PRESETS = DATA.presets || {};
  var PRESET_IDS = Object.keys(PRESETS);
  var MASK_SRC = DATA.mask || "";
  var CENTER = { x: 400, y: 310 };
  var LIMIT = { x: [80, 720], y: [100, 680], scale: [0.3, 2.0], rot: [-180, 180], opacity: [0.3, 1] };
  var INK_LABELS = { auto: "Otomatis", multiply: "Multiply", screen: "Screen", solid: "Solid" };
  var PLUS_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>';

  function el(id) { return document.getElementById(id); }

  var mock = el("mock");
  var shirtImg = el("mock-shirt");
  var artImg = el("mock-art");
  var frame = el("mock-frame");
  var badge = el("mock-badge");
  var colorsBox = el("studio-colors");
  var colorValue = el("color-value");
  var designsBox = el("studio-designs");
  var designValue = el("design-value");
  var inkBox = el("blend-group");
  var inkValue = el("ink-value");
  var blendNote = el("blend-note");
  var uploadPick = el("upload-pick");
  var uploadThumb = el("upload-thumb");
  var uploadTitle = el("upload-title");
  var uploadSub = el("upload-sub");
  var uploadChange = el("upload-change");
  var uploadClear = el("upload-clear");
  var rangeScale = el("range-scale");
  var rangeRot = el("range-rot");
  var rangeX = el("range-x");
  var rangeY = el("range-y");
  var rangeOpacity = el("range-opacity");
  var scaleOut = el("scale-out");
  var rotOut = el("rot-out");
  var xOut = el("x-out");
  var yOut = el("y-out");
  var opacityOut = el("opacity-out");
  var btnReset = el("btn-reset");
  var btnDownload = el("btn-download");
  var btnRemove = el("btn-remove");
  var statusEl = el("studio-status");

  if (
    !mock || !shirtImg || !artImg || !frame || !badge || !colorsBox || !colorValue ||
    !designsBox || !designValue || !inkBox || !inkValue || !blendNote ||
    !uploadPick || !uploadThumb || !uploadTitle || !uploadSub || !uploadChange || !uploadClear ||
    !rangeScale || !rangeRot || !rangeX || !rangeY || !rangeOpacity ||
    !scaleOut || !rotOut || !xOut || !yOut || !opacityOut ||
    !btnReset || !btnDownload || !btnRemove || !statusEl || !COLORS.length
  ) {
    return;
  }

  if (MASK_SRC) mock.style.setProperty("--mask", 'url("' + MASK_SRC + '")');

  var state = {
    color: findColor(DATA.initialColor) || COLORS[0],
    design: null,
    custom: null,
    inkMode: "auto",
    x: CENTER.x,
    y: CENTER.y,
    scale: 1,
    rot: 0,
    opacity: 0.92
  };

  var colorButtons = {};
  var presetButtons = [];
  var inkButtons = [];
  var imageCache = {};
  var drag = null;
  var exportBusy = false;
  var booted = false;

  // ---------------------------------------------------------------- Utilitas

  function clamp(value, lo, hi) {
    return Math.min(hi, Math.max(lo, value));
  }

  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/\.[a-z0-9]+$/i, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "desain";
  }

  function parseHex(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return [128, 128, 128];
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function linearize(channel) {
    var v = channel / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function luminance(hex) {
    var rgb = parseHex(hex);
    return 0.2126 * linearize(rgb[0]) + 0.7152 * linearize(rgb[1]) + 0.0722 * linearize(rgb[2]);
  }

  // Hitam, navy, dan hijau forest berada di bawah ambang ini; merah cerah tidak.
  function isDarkFabric(hex) {
    return luminance(hex) < 0.12;
  }

  function loadImage(src) {
    if (imageCache[src]) return imageCache[src];
    imageCache[src] = new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("Gagal memuat " + src)); };
      img.src = src;
    });
    return imageCache[src];
  }

  function setStatus(text, kind) {
    statusEl.textContent = text || "";
    statusEl.classList.toggle("is-error", kind === "error");
    statusEl.classList.toggle("is-ok", kind === "ok");
  }

  function normRot(deg) {
    var value = ((deg + 180) % 360 + 360) % 360 - 180;
    return value === -180 ? 180 : value;
  }

  function findColor(slug) {
    for (var i = 0; i < COLORS.length; i++) {
      if (COLORS[i].slug === slug) return COLORS[i];
    }
    return null;
  }

  function presetDesign(id) {
    var p = PRESETS[id];
    if (!p) return null;
    return {
      id: id,
      kind: "preset",
      name: p.name,
      src: p.dark,
      light: p.light,
      base: p.base,
      w: p.w,
      h: p.h,
      avgLum: null
    };
  }

  // ------------------------------------------------------ Komunikasi host

  function post(msg) {
    var text;
    try { text = JSON.stringify(msg); } catch (err) { return; }
    if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === "function") {
      window.ReactNativeWebView.postMessage(text);
    } else if (window.parent && window.parent !== window) {
      window.parent.postMessage(msg, "*");
    }
  }

  function snapshotState() {
    var ink = resolveInk();
    return {
      color: { slug: state.color.slug, name: state.color.name, hex: state.color.hex },
      design: state.design ? {
        id: state.design.id, kind: state.design.kind, name: state.design.name,
        base: state.design.base, w: state.design.w, h: state.design.h
      } : null,
      ink: { mode: state.inkMode, label: ink.label, blend: ink.blend, rule: ink.rule },
      x: state.x, y: state.y, scale: state.scale, rot: state.rot, opacity: state.opacity,
      hasDesign: !!state.design,
      custom: state.custom ? { name: state.custom.name } : null
    };
  }

  function emitState() {
    if (!booted) return;
    post({ type: "state", state: snapshotState() });
  }

  // -------------------------------------------------------------- Warna UI

  function buildColors() {
    colorsBox.innerHTML = "";
    COLORS.forEach(function (color) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "color-chip";
      btn.setAttribute("data-color", color.slug);
      btn.setAttribute("aria-pressed", color === state.color ? "true" : "false");
      btn.setAttribute("aria-label", "Warna " + color.name);
      btn.title = color.name + " \u00b7 " + color.hex;

      var dot = document.createElement("span");
      dot.className = "color-chip__dot";
      dot.style.setProperty("--c", color.swatch || color.hex);

      var name = document.createElement("span");
      name.className = "color-chip__name";
      name.textContent = color.name;

      btn.appendChild(dot);
      btn.appendChild(name);
      btn.addEventListener("click", function () {
        selectColor(color, true);
      });

      colorButtons[color.slug] = btn;
      colorsBox.appendChild(btn);
    });
  }

  function selectColor(color, announce) {
    if (!color) return;
    state.color = color;
    shirtImg.setAttribute("src", color.image);
    Object.keys(colorButtons).forEach(function (slug) {
      colorButtons[slug].setAttribute("aria-pressed", slug === color.slug ? "true" : "false");
    });
    colorValue.textContent = color.name + " \u00b7 " + color.hex;
    applyInk();
    if (announce) setStatus("Warna " + color.name + " dipilih.", "");
  }

  function buildPresets() {
    designsBox.innerHTML = "";
    PRESET_IDS.forEach(function (id) {
      var p = PRESETS[id];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "design-tile";
      btn.setAttribute("data-design", id);
      btn.setAttribute("aria-pressed", "false");

      var thumb = document.createElement("span");
      thumb.className = "design-tile__thumb";
      var img = document.createElement("img");
      img.src = p.dark;
      img.alt = "";
      img.draggable = false;
      thumb.appendChild(img);

      var label = document.createElement("span");
      label.className = "design-tile__name";
      label.textContent = p.name;

      btn.appendChild(thumb);
      btn.appendChild(label);
      btn.addEventListener("click", function () {
        var design = presetDesign(id);
        if (!design) return;
        selectDesign(design, { reset: true });
        setStatus("Desain " + design.name + " ditempel di kaos " + state.color.name + ".", "ok");
      });

      presetButtons.push(btn);
      designsBox.appendChild(btn);
    });
  }

  function buildInkButtons() {
    inkBox.innerHTML = "";
    Object.keys(INK_LABELS).forEach(function (mode) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "segmented__btn";
      btn.setAttribute("data-ink", mode);
      btn.setAttribute("aria-pressed", mode === state.inkMode ? "true" : "false");
      btn.textContent = INK_LABELS[mode];
      btn.addEventListener("click", function () {
        state.inkMode = mode;
        applyInk();
        emitState();
      });
      inkButtons.push(btn);
      inkBox.appendChild(btn);
    });
  }

  // ------------------------------------------------------- Penentuan tinta

  function resolveInk() {
    var design = state.design;
    var dark = isDarkFabric(state.color.hex);

    if (!design) {
      return { blend: "normal", src: "", label: "Polos", rule: "none", dark: dark };
    }

    var mode = state.inkMode;
    var blend;
    var src;
    var label;
    var rule;

    if (mode === "multiply") {
      blend = "multiply"; src = design.src; label = "Multiply"; rule = "manual";
    } else if (mode === "screen") {
      blend = "screen"; src = design.light || design.src; label = "Screen"; rule = "manual";
    } else if (mode === "solid") {
      blend = "normal"; src = design.src; label = "Solid"; rule = "manual";
    } else if (!dark) {
      if (design.kind === "custom" && design.hasAlpha && typeof design.avgLum === "number" && design.avgLum > 0.5) {
        // Gambar impor bertinta terang transparan di kain terang: tampilkan apa adanya agar tetap terlihat.
        blend = "normal"; src = design.src; label = "Solid"; rule = "light-solid";
      } else {
        // Kain terang + tinta gelap: Multiply mengikuti bayangan kain.
        blend = "multiply"; src = design.src; label = "Multiply"; rule = "light";
      }
    } else if (design.kind === "preset" && design.light) {
      // Kain gelap + desain contoh: versi tinta terang dengan Screen.
      blend = "screen"; src = design.light; label = "Screen"; rule = "dark-light";
    } else if (design.kind === "custom" && typeof design.avgLum === "number" && design.avgLum > 0.5) {
      // Gambar impor bertinta terang (PNG transparan): Screen.
      blend = "screen"; src = design.src; label = "Screen"; rule = "dark-light";
    } else {
      // Gambar impor penuh warna di kain gelap: tampilkan apa adanya.
      blend = "normal"; src = design.src; label = "Solid"; rule = "dark-solid";
    }

    return { blend: blend, src: src, label: label, rule: rule, dark: dark };
  }

  function inkNote(ink) {
    if (!state.design) {
      return "Pilih desain contoh atau impor gambar, lalu tempelkan ke kaos warna ini.";
    }
    if (ink.rule === "light") {
      return "Kain terang: tinta dicampur dengan Multiply sehingga bayangan dan lipatan kain menembus desain.";
    }
    if (ink.rule === "light-solid") {
      return "Kain terang: gambar bertinta terang ditampilkan apa adanya (Solid) agar tetap terlihat. Pilih Multiply untuk mencampurnya dengan kain.";
    }
    if (ink.rule === "dark-light") {
      return state.design.kind === "preset"
        ? "Kain gelap: versi tinta terang dipakai otomatis dan di-blend dengan Screen agar motif menyatu dengan kain."
        : "Kain gelap: gambar terang di-blend dengan Screen agar menyatu dengan kain.";
    }
    if (ink.rule === "dark-solid") {
      return "Kain gelap: gambar impor ditampilkan apa adanya (Solid) agar tetap terlihat. Pilih Screen untuk tinta terang.";
    }
    if (state.inkMode === "multiply") {
      return "Multiply menggelapkan desain mengikuti terang-gelap kain. Cocok untuk kain terang; di kain gelap hasilnya bisa nyaris tak terlihat.";
    }
    if (state.inkMode === "screen") {
      return "Screen mencerahkan desain mengikuti kain. Cocok untuk tinta terang di kain gelap; versi tinta terang dipakai bila tersedia.";
    }
    return "Solid menempelkan warna asli desain tanpa campuran kain. Cocok untuk gambar penuh warna atau kain gelap.";
  }

  function updateMockLabel() {
    mock.setAttribute(
      "aria-label",
      "Pratinjau kaos " + state.color.name + (state.design ? " dengan desain " + state.design.name : " polos")
    );
  }

  function applyInk() {
    var ink = resolveInk();
    var hasDesign = !!state.design;

    mock.setAttribute("data-blend", ink.blend);
    mock.classList.toggle("is-empty", !hasDesign);

    if (hasDesign) {
      var wanted = ink.src;
      if (artImg.getAttribute("src") !== wanted) artImg.setAttribute("src", wanted);
      mock.style.setProperty("--ar", String(state.design.w / state.design.h));
    } else {
      mock.style.removeProperty("--ar");
    }

    badge.textContent = state.color.name + " \u00b7 " + ink.label;
    inkValue.textContent = INK_LABELS[state.inkMode] || "Otomatis";
    inkButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-ink") === state.inkMode ? "true" : "false");
    });
    blendNote.textContent = inkNote(ink);
    updateMockLabel();
    applyPlacement();
    emitState();
  }

  // -------------------------------------------------- Penempatan & kontrol

  function resetPlacement() {
    state.x = CENTER.x;
    state.y = CENTER.y;
    state.scale = 1;
    state.rot = 0;
  }

  function applyPlacement() {
    if (state.design) {
      var widthPct = (state.design.base * state.scale) / 800 * 100;
      mock.style.setProperty("--w", widthPct.toFixed(3) + "%");
    }
    mock.style.setProperty("--x", (state.x / 800 * 100).toFixed(3) + "%");
    mock.style.setProperty("--y", (state.y / 800 * 100).toFixed(3) + "%");
    mock.style.setProperty("--rot", state.rot.toFixed(1) + "deg");
    mock.style.setProperty("--ink-opacity", state.opacity.toFixed(2));

    rangeScale.value = String(Math.round(state.scale * 100));
    rangeRot.value = String(Math.round(state.rot));
    rangeX.value = String(Math.round(state.x));
    rangeY.value = String(Math.round(state.y));
    rangeOpacity.value = String(Math.round(state.opacity * 100));

    scaleOut.textContent = Math.round(state.scale * 100) + "%";
    rotOut.textContent = Math.round(state.rot) + "\u00b0";
    xOut.textContent = Math.round(state.x / 8) + "%";
    yOut.textContent = Math.round(state.y / 8) + "%";
    opacityOut.textContent = Math.round(state.opacity * 100) + "%";
  }

  function syncDesignControls() {
    presetButtons.forEach(function (btn) {
      var active = !!state.design &&
        state.design.kind === "preset" &&
        state.design.id === btn.getAttribute("data-design");
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (state.custom) {
      var customActive = !!state.design && state.design.kind === "custom";
      uploadPick.setAttribute("aria-pressed", customActive ? "true" : "false");
    } else {
      uploadPick.removeAttribute("aria-pressed");
    }
    designValue.textContent = state.design ? state.design.name : "Belum ada";
    designValue.title = state.design ? state.design.name : "";
    btnRemove.disabled = !state.design;
  }

  function selectDesign(design, options) {
    state.design = design;
    if (!options || options.reset !== false) resetPlacement();
    syncDesignControls();
    syncUploadUI();
    applyInk();
  }

  function removeDesign(announce) {
    if (!state.design) return;
    state.design = null;
    syncDesignControls();
    syncUploadUI();
    applyInk();
    if (announce) setStatus("Desain dilepas. Kaos kembali polos.", "");
  }

  // ------------------------------------------------------- Unggah gambar

  function syncUploadUI() {
    var custom = state.custom;
    if (!custom) {
      uploadPick.classList.remove("is-filled");
      uploadPick.removeAttribute("aria-pressed");
      uploadPick.setAttribute("aria-label", "Impor gambar desain dari perangkat");
      uploadThumb.classList.remove("is-dark");
      uploadThumb.innerHTML = PLUS_ICON;
      uploadTitle.textContent = "Impor gambar\u2026";
      uploadTitle.removeAttribute("title");
      uploadSub.textContent = "PNG, JPG, WebP, SVG \u00b7 maks. 10 MB";
      uploadChange.hidden = true;
      uploadClear.hidden = true;
      return;
    }

    var active = !!state.design && state.design.kind === "custom";
    uploadPick.classList.add("is-filled");
    uploadPick.setAttribute("aria-pressed", active ? "true" : "false");
    uploadPick.setAttribute("aria-label", (active ? "Gambar unggahan aktif: " : "Pakai gambar unggahan: ") + custom.name);

    uploadThumb.innerHTML = "";
    var thumb = document.createElement("img");
    thumb.alt = "";
    thumb.src = custom.src;
    uploadThumb.appendChild(thumb);
    // Tinta terang transparan tidak terlihat di kotak terang; beri alas gelap.
    uploadThumb.classList.toggle("is-dark", !!(custom.hasAlpha && typeof custom.avgLum === "number" && custom.avgLum > 0.5));

    uploadTitle.textContent = custom.name;
    uploadTitle.title = custom.name;
    uploadSub.textContent = active ? "Sedang dipakai di kaos" : "Ketuk untuk memakai gambar ini";
    uploadChange.hidden = false;
    uploadClear.hidden = false;
  }

  // Rata-rata terang-gelap gambar (alpha diabaikan) dan ada/tidaknya piksel transparan.
  function sampleImage(img) {
    try {
      var canvas = document.createElement("canvas");
      canvas.width = 40;
      canvas.height = 40;
      var ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 40, 40);
      var data = ctx.getImageData(0, 0, 40, 40).data;
      var sum = 0;
      var weight = 0;
      var transparent = 0;
      var total = data.length / 4;
      for (var i = 0; i < data.length; i += 4) {
        var alpha = data[i + 3] / 255;
        if (alpha < 0.25) { transparent++; continue; }
        var lum = 0.2126 * linearize(data[i]) + 0.7152 * linearize(data[i + 1]) + 0.0722 * linearize(data[i + 2]);
        sum += lum * alpha;
        weight += alpha;
      }
      return {
        lum: weight > 0 ? sum / weight : null,
        hasAlpha: transparent / total > 0.02
      };
    } catch (err) {
      return { lum: null, hasAlpha: false };
    }
  }

  // Dipanggil host setelah pengguna memilih berkas lewat expo-document-picker.
  function setCustom(options) {
    if (!options || !options.dataUrl) return;
    var name = String(options.name || "gambar").slice(0, 80);
    var probe = new Image();

    probe.onload = function () {
      var w = Number(options.width) || probe.naturalWidth || 800;
      var h = Number(options.height) || probe.naturalHeight || 800;
      if (!(w > 0 && h > 0)) {
        setStatus("Ukuran gambar tidak terbaca. Coba berkas lain.", "error");
        return;
      }
      var sample = sampleImage(probe);
      var base = Math.min(270, 270 * (w / h));
      state.custom = {
        id: "custom",
        kind: "custom",
        name: name,
        src: options.dataUrl,
        light: null,
        base: base,
        w: w,
        h: h,
        avgLum: sample.lum,
        hasAlpha: sample.hasAlpha
      };
      selectDesign(state.custom, { reset: true });
      setStatus('Gambar "' + name + '" ditempel di kaos ' + state.color.name + ".", "ok");
    };

    probe.onerror = function () {
      setStatus("Gambar tidak bisa dibaca. Coba berkas PNG, JPG, WebP, atau SVG lain.", "error");
    };

    probe.src = options.dataUrl;
  }

  function clearCustom() {
    if (!state.custom) return;
    var wasActive = !!state.design && state.design.kind === "custom";
    state.custom = null;
    if (wasActive) state.design = null;
    syncDesignControls();
    syncUploadUI();
    if (wasActive) applyInk();
    setStatus("Gambar unggahan dihapus.", "");
  }

  // Di WebView native, pemilih berkas ditangani host (expo-document-picker).
  // Di browser (iframe/web), studio membuka <input type="file"> sendiri agar klik
  // tetap berada dalam gestur pengguna dan pemilih berkas tidak diblokir browser.
  function svgSizeFromText(svgText) {
    if (!svgText) return {};
    var tagMatch = /<svg\b[^>]*>/i.exec(svgText);
    var tag = tagMatch ? tagMatch[0] : "";
    if (!tag) return {};
    function attr(name) {
      var m = new RegExp("\\b" + name + "\\s*=\\s*[\"']([^\"']+)[\"']", "i").exec(tag);
      return m ? m[1] : undefined;
    }
    function num(value) {
      if (!value) return undefined;
      var n = parseFloat(value);
      return isFinite(n) && n > 0 ? n : undefined;
    }
    var width = num(attr("width"));
    var height = num(attr("height"));
    if (!width || !height) {
      var vb = attr("viewBox");
      if (vb) {
        var parts = vb.replace(/^\s+|\s+$/g, "").split(/[\s,]+/);
        if (parts.length === 4) {
          var pw = Number(parts[2]);
          var ph = Number(parts[3]);
          if (pw > 0 && ph > 0) {
            width = width || pw;
            height = height || ph;
          }
        }
      }
    }
    return { width: width, height: height };
  }

  var localPicker = null;

  function openLocalPicker() {
    if (!localPicker) {
      localPicker = document.createElement("input");
      localPicker.type = "file";
      localPicker.accept = "image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg";
      localPicker.setAttribute("aria-hidden", "true");
      localPicker.tabIndex = -1;
      localPicker.style.position = "fixed";
      localPicker.style.left = "-9999px";
      localPicker.style.top = "0";
      localPicker.style.width = "1px";
      localPicker.style.height = "1px";
      localPicker.style.opacity = "0";
      localPicker.addEventListener("change", function () {
        var file = localPicker.files && localPicker.files[0];
        localPicker.value = "";
        if (file) readLocalFile(file);
      });
      document.body.appendChild(localPicker);
    }
    localPicker.click();
  }

  function readLocalFile(file) {
    var name = String(file.name || "gambar").slice(0, 80);
    var mime = String(file.type || "").toLowerCase();
    var isImage = /^image\/(png|jpe?g|webp|svg\+xml)$/.test(mime) || /\.(png|jpe?g|webp|svg)$/i.test(name);
    if (!isImage) {
      setStatus("Format tidak didukung. Gunakan PNG, JPG, WebP, atau SVG.", "error");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setStatus("Ukuran berkas melebihi 10 MB. Pilih gambar yang lebih kecil.", "error");
      return;
    }
    setStatus("Membaca gambar " + name + "\u2026", "");
    var isSvg = mime === "image/svg+xml" || /\.svg$/i.test(name);
    var reader = new FileReader();
    reader.onload = function () {
      var raw = String(reader.result || "");
      var comma = raw.indexOf(",");
      if (!raw || comma < 0) {
        setStatus("Gagal membaca berkas. Coba pilih gambar lain.", "error");
        return;
      }
      var baseMime = mime;
      if (!isSvg && !/^image\/(png|jpe?g|webp)$/.test(baseMime)) {
        baseMime = /\.png$/i.test(name) ? "image/png" : /\.webp$/i.test(name) ? "image/webp" : "image/jpeg";
      }
      var dataUrl = "data:" + (isSvg ? "image/svg+xml" : baseMime) + ";base64," + raw.slice(comma + 1);
      var dims = {};
      if (isSvg) {
        var svgText = "";
        try { svgText = window.atob(raw.slice(comma + 1)); } catch (err) { svgText = ""; }
        dims = svgSizeFromText(svgText);
      }
      setCustom({ name: name, dataUrl: dataUrl, width: dims.width, height: dims.height });
    };
    reader.onerror = function () {
      setStatus("Gagal membaca berkas. Coba pilih gambar lain.", "error");
    };
    reader.readAsDataURL(file);
  }

  function requestPick() {
    if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === "function") {
      post({ type: "pick" });
      return;
    }
    openLocalPicker();
  }

  // --------------------------------------------------- Geser / skala / putar

  function frameCenter() {
    var rect = mock.getBoundingClientRect();
    return {
      rect: rect,
      cx: rect.left + (state.x / 800) * rect.width,
      cy: rect.top + (state.y / 800) * rect.height
    };
  }

  frame.addEventListener("pointerdown", function (event) {
    if (!state.design) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    var handleEl = event.target && event.target.closest ? event.target.closest("[data-handle]") : null;
    var mode = handleEl ? handleEl.getAttribute("data-handle") : "move";
    var center = frameCenter();

    drag = {
      pointerId: event.pointerId,
      mode: mode,
      startX: event.clientX,
      startY: event.clientY,
      origX: state.x,
      origY: state.y,
      origScale: state.scale,
      origRot: state.rot,
      cx: center.cx,
      cy: center.cy,
      unit: 800 / center.rect.width,
      startDist: Math.max(1, Math.hypot(event.clientX - center.cx, event.clientY - center.cy)),
      startAngle: Math.atan2(event.clientY - center.cy, event.clientX - center.cx) * 180 / Math.PI
    };

    try { frame.setPointerCapture(event.pointerId); } catch (err) { /* abaikan */ }
    mock.classList.add("is-dragging");
    event.preventDefault();
  });

  frame.addEventListener("pointermove", function (event) {
    if (!drag || event.pointerId !== drag.pointerId) return;

    if (drag.mode === "move") {
      state.x = clamp(drag.origX + (event.clientX - drag.startX) * drag.unit, LIMIT.x[0], LIMIT.x[1]);
      state.y = clamp(drag.origY + (event.clientY - drag.startY) * drag.unit, LIMIT.y[0], LIMIT.y[1]);
    } else if (drag.mode === "scale") {
      var dist = Math.hypot(event.clientX - drag.cx, event.clientY - drag.cy);
      state.scale = clamp(drag.origScale * (dist / drag.startDist), LIMIT.scale[0], LIMIT.scale[1]);
    } else if (drag.mode === "rotate") {
      var angle = Math.atan2(event.clientY - drag.cy, event.clientX - drag.cx) * 180 / Math.PI;
      state.rot = clamp(normRot(drag.origRot + (angle - drag.startAngle)), LIMIT.rot[0], LIMIT.rot[1]);
    }

    applyPlacement();
    event.preventDefault();
  });

  function endDrag(event) {
    if (!drag || (event && event.pointerId !== drag.pointerId)) return;
    drag = null;
    mock.classList.remove("is-dragging");
    emitState();
  }

  frame.addEventListener("pointerup", endDrag);
  frame.addEventListener("pointercancel", endDrag);
  frame.addEventListener("lostpointercapture", endDrag);

  rangeScale.addEventListener("input", function () {
    state.scale = clamp(Number(rangeScale.value) / 100, LIMIT.scale[0], LIMIT.scale[1]);
    applyPlacement();
    emitState();
  });
  rangeRot.addEventListener("input", function () {
    state.rot = clamp(Number(rangeRot.value), LIMIT.rot[0], LIMIT.rot[1]);
    applyPlacement();
    emitState();
  });
  rangeX.addEventListener("input", function () {
    state.x = clamp(Number(rangeX.value), LIMIT.x[0], LIMIT.x[1]);
    applyPlacement();
    emitState();
  });
  rangeY.addEventListener("input", function () {
    state.y = clamp(Number(rangeY.value), LIMIT.y[0], LIMIT.y[1]);
    applyPlacement();
    emitState();
  });
  rangeOpacity.addEventListener("input", function () {
    state.opacity = clamp(Number(rangeOpacity.value) / 100, LIMIT.opacity[0], LIMIT.opacity[1]);
    applyPlacement();
    emitState();
  });

  btnReset.addEventListener("click", function () {
    resetPlacement();
    applyPlacement();
    emitState();
    setStatus("Penempatan diatur ulang ke tengah dada.", "");
  });

  btnRemove.addEventListener("click", function () {
    removeDesign(true);
  });

  uploadPick.addEventListener("click", function () {
    if (!state.custom) {
      requestPick();
      return;
    }
    if (!(state.design && state.design.kind === "custom")) {
      selectDesign(state.custom, { reset: true });
      setStatus('Gambar "' + state.custom.name + '" dipakai lagi.', "ok");
    }
  });
  uploadChange.addEventListener("click", requestPick);
  uploadClear.addEventListener("click", clearCustom);

  // ------------------------------------------------------------ Ekspor PNG

  function exportImage(purpose, format, quality) {
    if (exportBusy) return;
    if (!state.design) {
      setStatus("Tempel desain dulu sebelum " + (purpose === "download" ? "mengunduh PNG" : "melanjutkan") + ".", "error");
      post({ type: "exported", purpose: purpose, ok: false, error: "no-design" });
      return;
    }

    var isPng = format !== "jpeg";
    var ink = resolveInk();
    var design = state.design;
    var color = state.color;
    var snap = { x: state.x, y: state.y, scale: state.scale, rot: state.rot, opacity: state.opacity };

    exportBusy = true;
    btnDownload.disabled = true;
    setStatus(isPng ? "Menyiapkan PNG 800 \u00d7 800\u2026" : "Menyiapkan pratinjau\u2026", "");

    Promise.all([loadImage(color.image), loadImage(MASK_SRC), loadImage(ink.src)])
      .then(function (loaded) {
        var shirt = loaded[0];
        var mask = loaded[1];
        var art = loaded[2];
        var size = 800;

        var out = document.createElement("canvas");
        out.width = size;
        out.height = size;
        var ctx = out.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(shirt, 0, 0, size, size);

        // Lapisan desain dipotong oleh mask kain, lalu dicampur ke kain.
        var layer = document.createElement("canvas");
        layer.width = size;
        layer.height = size;
        var lctx = layer.getContext("2d");
        var w = design.base * snap.scale;
        var h = w * (design.h / design.w);
        lctx.imageSmoothingQuality = "high";
        lctx.save();
        lctx.translate(snap.x, snap.y);
        lctx.rotate(snap.rot * Math.PI / 180);
        lctx.drawImage(art, -w / 2, -h / 2, w, h);
        lctx.restore();
        lctx.globalCompositeOperation = "destination-in";
        lctx.drawImage(mask, 0, 0, size, size);

        ctx.save();
        ctx.globalAlpha = snap.opacity;
        ctx.globalCompositeOperation = ink.blend === "normal" ? "source-over" : ink.blend;
        ctx.drawImage(layer, 0, 0);
        ctx.restore();

        var mime = isPng ? "image/png" : "image/jpeg";
        var dataUrl = out.toDataURL(mime, isPng ? undefined : quality);
        var filename = "kaos-" + color.slug + "-" + slugify(design.name) + (isPng ? ".png" : ".jpg");

        post({
          type: "exported",
          purpose: purpose,
          ok: true,
          dataUrl: dataUrl,
          mime: mime,
          filename: filename,
          state: snapshotState()
        });
      })
      .catch(function () {
        setStatus("PNG gagal dibuat. Kalau gambar impor memuat berkas dari internet, coba unggah gambar lain.", "error");
        post({ type: "exported", purpose: purpose, ok: false, error: "export-failed" });
      })
      .then(function () {
        exportBusy = false;
        btnDownload.disabled = false;
      });
  }

  btnDownload.addEventListener("click", function () {
    exportImage("download", "png");
  });

  // ------------------------------------------------------ Perintah dari host

  function receive(msg) {
    if (!msg || typeof msg !== "object") return;
    var cmd = msg.cmd;
    if (cmd === "hello") {
      post({ type: "ready", state: snapshotState() });
    } else if (cmd === "set-custom") {
      setCustom(msg);
    } else if (cmd === "export") {
      exportImage(msg.purpose === "download" ? "download" : "order", msg.format === "jpeg" ? "jpeg" : "png", Number(msg.quality) || 0.85);
    } else if (cmd === "status") {
      setStatus(msg.text || "", msg.kind || "");
    } else if (cmd === "set-color") {
      var color = findColor(msg.color);
      if (color) selectColor(color, false);
    } else if (cmd === "select-design") {
      var design = presetDesign(msg.id);
      if (design) selectDesign(design, { reset: true });
    }
  }

  window.__kaosReceive = receive;
  window.addEventListener("message", function (event) {
    if (event.data && typeof event.data === "object" && typeof event.data.cmd === "string") receive(event.data);
  });

  // --------------------------------------------------------------- Mulai

  buildColors();
  buildPresets();
  buildInkButtons();
  selectColor(state.color, false);
  syncUploadUI();

  var firstPreset = PRESET_IDS.length ? presetDesign(PRESET_IDS[0]) : null;
  if (firstPreset) {
    state.design = firstPreset;
    resetPlacement();
    syncDesignControls();
    syncUploadUI();
    applyInk();
  }

  booted = true;
  post({ type: "ready", state: snapshotState() });
})();
`;
