// Agrupa videos por empresa/productora para los botones de filtro (Extras y Próximamente).
// La empresa de cada video se decide en lib/videos.js (asignarEmpresas).
// base = "/extra" o "/proximamente". Devuelve:
//   filtros: lista para el desplegable (Todas + una por empresa)
//   paginas: una entrada por cada página /<base>/empresa/<empresa>/[n/]
const { slugify, NOMBRE_OTROS } = require("./videos");

function agrupar(items, base, porPagina = 8) {
  const grupos = new Map();
  items.forEach((v) => {
    const nombre = v.empresa || NOMBRE_OTROS;
    if (!grupos.has(nombre)) grupos.set(nombre, []);
    grupos.get(nombre).push(v);
  });

  // De la A a la Z (más fácil de encontrar en el desplegable); "Otros" siempre al final.
  const lista = [...grupos].map(([nombre, videos]) => ({ nombre, videos }));
  lista.sort((a, b) => {
    if (a.nombre === NOMBRE_OTROS) return 1;
    if (b.nombre === NOMBRE_OTROS) return -1;
    return a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" });
  });

  // Dirección de cada empresa: única y solo con letras/números/guiones.
  const usados = new Set(["todos"]);
  lista.forEach((e, i) => {
    let base2 = slugify(e.nombre), slug, n = 2;
    if (!/[a-z]/.test(base2)) base2 = "canal-" + (i + 1); // nombres sin letras latinas (ej. tailandés)
    slug = base2;
    while (usados.has(slug)) slug = base2 + "-" + n++;
    usados.add(slug);
    e.slug = slug;
  });

  const filtros = [{ nombre: "Todos", slug: "todos", url: base + "/", total: items.length }].concat(
    lista.map((e) => ({ nombre: e.nombre, slug: e.slug, url: base + "/empresa/" + e.slug + "/", total: e.videos.length }))
  );

  const paginas = [];
  lista.forEach((e) => {
    const total = Math.max(1, Math.ceil(e.videos.length / porPagina));
    const urls = Array.from({ length: total }, (_, k) => base + "/empresa/" + e.slug + "/" + (k ? k + 1 + "/" : ""));
    for (let k = 0; k < total; k++) {
      paginas.push({
        empresa: e.nombre,
        slug: e.slug,
        videos: e.videos,
        items: e.videos.slice(k * porPagina, (k + 1) * porPagina),
        numero: k + 1,
        total,
        url: urls[k],
        urls,
        anterior: k > 0 ? urls[k - 1] : "",
        siguiente: k < total - 1 ? urls[k + 1] : "",
      });
    }
  });

  return { filtros, paginas };
}


// Extras: dentro de cada productora, agrupa por la serie indicada en el panel.
// Los episodios se ordenan por número; los videos sin serie siguen visibles al final.

// Detecta la serie a partir del título cuando el video todavía no tiene
// una serie elegida en el panel. El campo manual "serie" siempre tiene prioridad.
function detectarSerie(video) {
  const t = `${video.titulo || ""} ${video.slug || ""}`.replace(/[-_]+/g, " ");
  const reglas = [
    [/mind\s*นัดมา/i, "Mind นัดมา"],
    [/pls\s*love|รักได้ไหม/i, "Pls Love"],
    [/รักนี้ตีตรา|rak\s*ni\s*tee\s*tra/i, "รักนี้ตีตรา"],
    [/love\s*me\s*to\s*hurt\s*me|รัก\s*=\s*ร้าย/i, "Love Me To Hurt Me"],
    [/love\s*on\s*hire|รับจ้างเลิกรัก/i, "Love On Hire"],
    [/third\s*person|ถ้อยรัก.*คำลวง|toy\s*rak\s*kham\s*luang/i, "Third Person"],
    [/oxytoxin|จุนใจไอดาว/i, "Oxytoxin"],
    [/today,?\s*maybe/i, "Today, Maybe?"],
    [/enemies\s*with\s*benefits/i, "Enemies with Benefits"],
    [/khom\s*khlang|ข่มขลัง/i, "Khom Khlang"],
    [/fairway\s*of\s*love|รักออกรอบ/i, "Fairway of Love"],
    [/juliet\s*(?:&|and)?\s*juliet/i, "Juliet & Juliet"],
    [/moonshadow|เงาใต้พระจันทร์|one\s*date\s*with/i, "Moonshadow"],
    [/secret\s*of\s*girls/i, "The Secret Of Girls"],
    [/wad\s*fan\s*wan\s*wiwa|in\s*love\s*forever|วาดฝันวันวิวาห์/i, "Wad Fan Wan Wiwah"],
    [/my\s*lady'?s\s*bodyguard/i, "My Lady's Bodyguard"],
    [/broken\s*of\s*love|huachai\s*cham\s*rak/i, "Broken Of Love"],
    [/ai\s*girl\s*series/i, "Ai Girl Series"],
    [/buy\s*my\s*boss/i, "Buy My Boss"],
    [/apple\s*&\s*mim/i, "Apple & Mim"],
    [/garn\s*&\s*mimie|garnmie/i, "Garn & Mimie"],
    [/once\s*upon\s*a\s*tee/i, "Once Upon A Tee"],
    [/3days2gether/i, "3Days2Gether"],
  ];
  const regla = reglas.find(([patron]) => patron.test(t));
  return regla ? regla[1] : "";
}

function numeroEpisodio(video) {
  const t = `${video.titulo || ""} ${video.slug || ""}`.replace(/[-_]+/g, " ");
  const m = t.match(/(?:\bEP\.?\s*|EP(?=\d)|\bEPISODE\s*|\bEPISODIO\s*|\bCAP[IÍ]TULO\s*)(\d+)/i);
  if (!m) {
    // En Broken Of Love, los títulos usan Q17, Q16, etc. como numeración.
    const q = t.match(/\bQ\s*(\d+)\b/i);
    if (q && /broken\s*of\s*love|huachai\s*cham\s*rak/i.test(t)) {
      return { episodio: Number(q[1]), parte: 0 };
    }
    const parteSola = t.match(/\b(?:PART|PARTE)\s*(\d+)(?:\s*\/\s*(\d+))?/i);
    return parteSola ? { episodio: 0, parte: Number(parteSola[1]) } : null;
  }
  const p = t.match(/\b(\d+)\s*\/\s*(\d+)\b/);
  return { episodio: Number(m[1]), parte: p ? Number(p[1]) : 0 };
}

function agruparExtras(items, base, gruposPorPagina = 4) {
  const empresas = new Map();
  items.forEach((v, indice) => {
    const empresa = v.empresa || NOMBRE_OTROS;
    if (!empresas.has(empresa)) empresas.set(empresa, []);
    empresas.get(empresa).push({ ...v, _ordenOriginal: indice });
  });

  const lista = [...empresas].map(([nombre, videos]) => ({ nombre, videos }));
  lista.sort((a, b) => {
    if (a.nombre === NOMBRE_OTROS) return 1;
    if (b.nombre === NOMBRE_OTROS) return -1;
    return a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" });
  });

  const usados = new Set(["todos"]);
  lista.forEach((e, i) => {
    let base2 = slugify(e.nombre), slug, n = 2;
    if (!/[a-z]/.test(base2)) base2 = "canal-" + (i + 1);
    slug = base2;
    while (usados.has(slug)) slug = base2 + "-" + n++;
    usados.add(slug);
    e.slug = slug;
  });

  const filtros = [{ nombre: "Todos", slug: "todos", url: base + "/", total: items.length }].concat(
    lista.map((e) => ({ nombre: e.nombre, slug: e.slug, url: base + "/empresa/" + e.slug + "/", total: e.videos.length }))
  );

  const paginas = [];
  lista.forEach((e) => {
    const porSerie = new Map();
    const sinSerie = [];
    e.videos.forEach((v) => {
      const nombreSerie = String(v.serie || detectarSerie(v) || "").trim();
      if (!nombreSerie) { sinSerie.push(v); return; }
      if (!porSerie.has(nombreSerie)) porSerie.set(nombreSerie, []);
      porSerie.get(nombreSerie).push(v);
    });

    const grupos = [...porSerie].map(([nombre, videos]) => {
      videos.sort((a, b) => {
        const na = numeroEpisodio(a), nb = numeroEpisodio(b);
        if (na && nb) return na.episodio - nb.episodio || na.parte - nb.parte || a._ordenOriginal - b._ordenOriginal;
        if (na) return -1;
        if (nb) return 1;
        return a._ordenOriginal - b._ordenOriginal;
      });
      return { nombre, items: videos };
    });
    grupos.sort((a, b) => a.items[0]._ordenOriginal - b.items[0]._ordenOriginal);

    // Los videos aún no identificados se mantienen visibles y paginados de a 8,
    // sin inventarles una serie ni crear otra categoría.
    sinSerie.sort((a, b) => a._ordenOriginal - b._ordenOriginal);
    for (let i = 0; i < sinSerie.length; i += 8) {
      grupos.push({ nombre: "", items: sinSerie.slice(i, i + 8) });
    }

    const total = Math.max(1, Math.ceil(grupos.length / gruposPorPagina));
    const urls = Array.from({ length: total }, (_, k) => base + "/empresa/" + e.slug + "/" + (k ? k + 1 + "/" : ""));
    for (let k = 0; k < total; k++) {
      const gruposPagina = grupos.slice(k * gruposPorPagina, (k + 1) * gruposPorPagina);
      paginas.push({
        empresa: e.nombre, slug: e.slug, videos: e.videos,
        grupos: gruposPagina,
        numero: k + 1, total, url: urls[k], urls,
        anterior: k > 0 ? urls[k - 1] : "",
        siguiente: k < total - 1 ? urls[k + 1] : "",
      });
    }
  });
  return { filtros, paginas };
}

module.exports = { agrupar, agruparExtras };
