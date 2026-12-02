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


// Extras: agrupa automáticamente por serie dentro de cada productora.
// Si el CMS trae "serie", ese dato tiene prioridad; si no, se detecta por el título.
const SERIES_CONOCIDAS = [
  { nombre: "Enemies with Benefits", re: /enemies\s+with\s+benefits/i },
  { nombre: "Oxytoxin", re: /oxytoxin|oxytocin/i },
  { nombre: "Love Me To Hurt Me", re: /love\s*me\s*to\s*hurt\s*me|รัก\s*=\s*ร้าย/i },
  { nombre: "Pls Love", re: /pls\s*love|รักได้ไหม/i },
  { nombre: "AI Girl Series", re: /ai\s*girl\s*series|จะ\s*gen\s*จนกว่าจะเจอ/i },
  { nombre: "Fairway of Love", re: /fairway\s*of\s*love|รักออกรอบ/i },
  { nombre: "Juliet & Juliet", re: /juliet\s*&\s*juliet/i },
  { nombre: "Khom Khlang", re: /khom\s*khlang|ข่มขลัง|มนต์ขลัง/i },
];

function detectarSerie(video) {
  const manual = String(video.serie || "").trim();
  if (manual) return manual;
  const titulo = String(video.titulo || "");
  const encontrada = SERIES_CONOCIDAS.find((s) => s.re.test(titulo));
  return encontrada ? encontrada.nombre : "";
}

function numeroEpisodio(video) {
  const t = String(video.titulo || "");
  const m = t.match(/(?:\bEP\.?\s*|\bEPISODE\s*|\bEPISODIO\s*|\bCAP[IÍ]TULO\s*)(\d+)/i);
  if (!m) return null;
  const p = t.match(/\b(\d+)\s*\/\s*(\d+)\b/);
  return { episodio: Number(m[1]), parte: p ? Number(p[1]) : 0 };
}

function agruparExtras(items, base, gruposPorPagina = 4) {
  const empresas = new Map();
  items.forEach((v, indice) => {
    const empresa = v.empresa || NOMBRE_OTROS;
    if (!empresas.has(empresa)) empresas.set(empresa, []);
    empresas.get(empresa).push({ ...v, _ordenOriginal: indice, _serieDetectada: detectarSerie(v) });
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
      const nombreSerie = v._serieDetectada;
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

    sinSerie.sort((a, b) => a._ordenOriginal - b._ordenOriginal);
    for (let i = 0; i < sinSerie.length; i += 8) {
      grupos.push({ nombre: "", items: sinSerie.slice(i, i + 8) });
    }

    const total = Math.max(1, Math.ceil(grupos.length / gruposPorPagina));
    const urls = Array.from({ length: total }, (_, k) => base + "/empresa/" + e.slug + "/" + (k ? k + 1 + "/" : ""));
    for (let k = 0; k < total; k++) {
      paginas.push({
        empresa: e.nombre, slug: e.slug, videos: e.videos,
        grupos: grupos.slice(k * gruposPorPagina, (k + 1) * gruposPorPagina),
        numero: k + 1, total, url: urls[k], urls,
        anterior: k > 0 ? urls[k - 1] : "",
        siguiente: k < total - 1 ? urls[k + 1] : "",
      });
    }
  });
  return { filtros, paginas };
}

module.exports = { agrupar, agruparExtras };
