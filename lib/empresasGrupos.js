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


// Extras: conserva el orden de aparición de las productoras y de cada serie.
// Dentro de cada serie ordena los episodios y las partes numéricamente.
function numeroEpisodio(video) {
  const t = String(video.titulo || "");
  // Reconoce formatos habituales de los títulos de YouTube: EP. 1, EP1,
  // EPISODE 1, EPISODIO 1 y CAPÍTULO 1. Los videos sin número conservan
  // su orden original dentro de la serie.
  // EP también puede venir pegado al nombre/hashtag de la serie:
  // #OxytoxinSeriesEP6, además de EP. 6, EP6, Episode 6, etc.
  const m = t.match(/(?:EP(?:ISODE|ISODIO)?\.?|CAP[IÍ]TULO)\s*#?\s*0*(\d+)\b/i)
    || t.match(/\bQ\s*0*(\d+)\b/i);
  // Algunas productoras numeran el material extra como "Part 1", "Part 2"
  // sin poner EP. Si no hay episodio, ordenamos esas partes entre sí.
  if (!m) {
    const soloParte = t.match(/\b(?:PART|PARTE)\s*#?\s*0*(\d+)\b/i);
    return soloParte ? { episodio: 0, parte: Number(soloParte[1]) } : null;
  }
  // Las partes suelen venir como EP.1/2, Part 2 o Parte 2.
  const parte = t.match(/(?:EP(?:ISODE|ISODIO)?\.?|CAP[IÍ]TULO)\s*#?\s*0*\d+\s*\/\s*0*(\d+)\b/i)
    || t.match(/\b(?:PART|PARTE)\s*#?\s*0*(\d+)\b/i);
  return { episodio: Number(m[1]), parte: parte ? Number(parte[1]) : 0 };
}

// Cuando el panel no tiene el campo "serie", recupera el nombre solo si
// aparece claramente en el título del video. Así se vuelven a agrupar episodios
// antiguos sin modificar ni borrar los datos originales del panel.
function inferirSerie(titulo) {
  const t = String(titulo || "").toLowerCase();
  const reglas = [
    ["The Next Shades", ["the next shades"]],
    ["Love Me To Hurt Me", ["love me to hurt me"]],
    ["MieAya On The Way", ["mieaya on the way"]],
    ["My Boxing Baby", ["my boxing baby", "นักมวยตัวร้ายกับเจ้านายสุดแซ่บ"]],
    ["My Boss I Love You", ["my boss i love you", "ฮักนะ my boss"]],
    ["Love On Hire", ["love on hire", "รับจ้างเลิกรัก"]],
    ["Oxytoxin จุนใจไอดาว", ["oxytoxin"]],
    ["Buy My Boss", ["buy my boss"]],
    ["Today, Maybe?", ["today, maybe", "today maybe"]],
    ["Pls Love", ["pls love"]],
    ["Third Person", ["third person", "ถ้อยรัก"]],
    ["Mind นัดมา", ["mind นัดมา"]],
    ["Fairway of Love", ["fairway of love", "รักออกรอบ"]],
    ["Khom Khlang The Series", ["khom khlang", "ข่มขลัง"]],
    ["Juliet & Juliet", ["juliet & juliet", "juliet juliet", "juliet and juliet"]],
    ["One Date With", ["one date with"]],
    ["Moonshadow", ["moonshadow", "เงาใต้พระจันทร์"]],
    ["The Secret of Girls", ["the secret of girls"]],
    ["Dear Myself", ["dear myself"]],
    ["Wad Fan Wan Wiwah", ["wad fan wan wiwa", "in love forever", "รักนี้ตีตรา"]],
    ["My Lady's Bodyguard", ["my ladys bodyguard", "my lady's bodyguard"]],
    ["AI Girl Series", ["ai girl series", "ai girl"]],
    ["Enemies With Benefits", ["enemies with benefits", "not like wine"]],
    ["Broken of Love", ["broken of love", "huachai cham rak", "hua cai sham rak"]],
    ["Me Mind Y Variety", ["me mind y variety"]],
    ["Her Stories: One More Glance at You", ["one more glance at you"]],
  ];
  const regla = reglas.find(([, claves]) => claves.some((clave) => t.includes(clave)));
  return regla ? regla[0] : "";
}

function agruparExtras(items, base, gruposPorPagina = 4) {
  const empresas = new Map();
  items.forEach((v, indice) => {
    const empresa = v.empresa || NOMBRE_OTROS;
    if (!empresas.has(empresa)) empresas.set(empresa, []);
    empresas.get(empresa).push({ ...v, _ordenOriginal: indice });
  });

  // No alfabético: se conserva el orden en que cada productora aparece en Extras.
  const lista = [...empresas].map(([nombre, videos]) => ({ nombre, videos }));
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
      const nombreSerie = String(v.serie || inferirSerie(v.titulo) || "").trim();
      if (!nombreSerie) { sinSerie.push(v); return; }
      if (!porSerie.has(nombreSerie)) porSerie.set(nombreSerie, []);
      porSerie.get(nombreSerie).push(v);
    });

    const grupos = [...porSerie].map(([nombre, videos]) => {
      videos.sort((a, b) => {
        const na = numeroEpisodio(a), nb = numeroEpisodio(b);
        // ordenSerie permite una excepción manual sin perder el orden automático habitual.
        const oa = Number.isFinite(Number(a.ordenSerie)) ? Number(a.ordenSerie) : null;
        const ob = Number.isFinite(Number(b.ordenSerie)) ? Number(b.ordenSerie) : null;
        if (oa !== null || ob !== null) {
          const va = oa !== null ? oa : (na ? na.episodio : Number.POSITIVE_INFINITY);
          const vb = ob !== null ? ob : (nb ? nb.episodio : Number.POSITIVE_INFINITY);
          if (va !== vb) return va - vb;
        }
        if (na && nb) return na.episodio - nb.episodio || na.parte - nb.parte || a._ordenOriginal - b._ordenOriginal;
        if (na) return -1;
        if (nb) return 1;
        return a._ordenOriginal - b._ordenOriginal;
      });
      return { nombre, items: videos, _ordenOriginal: Math.min(...videos.map(v => v._ordenOriginal)) };
    });
    grupos.sort((a, b) => a._ordenOriginal - b._ordenOriginal);

    // Videos sin serie: siguen visibles y se separan en bloques para que una
    // productora con muchos videos todavía tenga paginación manejable.
    if (sinSerie.length) {
      const ordenados = sinSerie.sort((a,b) => a._ordenOriginal-b._ordenOriginal);
      for (let i = 0; i < ordenados.length; i += 8) {
        const bloque = ordenados.slice(i, i + 8);
        grupos.push({ nombre: "Videos sin serie asignada", items: bloque, _ordenOriginal: bloque[0]._ordenOriginal });
      }
    }

    const total = Math.max(1, Math.ceil(grupos.length / gruposPorPagina));
    const urls = Array.from({ length: total }, (_, k) => base + "/empresa/" + e.slug + "/" + (k ? k + 1 + "/" : ""));
    for (let k = 0; k < total; k++) {
      const gruposPagina = grupos.slice(k * gruposPorPagina, (k + 1) * gruposPorPagina);
      paginas.push({ empresa: e.nombre, slug: e.slug, videos: e.videos, grupos: gruposPagina,
        numero: k + 1, total, url: urls[k], urls,
        anterior: k > 0 ? urls[k - 1] : "", siguiente: k < total - 1 ? urls[k + 1] : "" });
    }
  });
  return { filtros, paginas };
}

module.exports = { agrupar, agruparExtras };
