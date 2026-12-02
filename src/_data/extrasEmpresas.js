// Extras agrupados por productora y, dentro de cada productora, por serie.
const { agruparExtras } = require("../../lib/empresasGrupos");

module.exports = async () => agruparExtras(await require("./extrasGl.js")(), "/extra");
