// Las actrices se editan desde el panel (src/_data/cms/actrices.json).
// Se entregan ordenadas alfabéticamente para la portada de Actrices GL.
module.exports = (require("./cms/actrices.json").items || [])
  .slice()
  .sort((a, b) => String(a.nombre || "").localeCompare(String(b.nombre || ""), "es", { sensitivity: "base" }));
