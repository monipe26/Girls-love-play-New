// Las series se editan desde el panel (src/_data/cms/series.json).
// Las marcadas como ocultas se conservan en el CMS, pero no se publican.
module.exports = require("./cms/series.json").items.filter((serie) => !serie.oculta);
