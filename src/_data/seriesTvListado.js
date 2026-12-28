// Listado público de Series: excluye únicamente las series marcadas como ocultas.
module.exports = require("./seriesTv").filter((serie) => !serie.oculta);
