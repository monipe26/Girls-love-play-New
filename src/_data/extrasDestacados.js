// Selección editorial para la portada de Extras.
// Se controla desde el panel con el campo «Mostrar en Destacados».
module.exports = async () => {
  const videos = await require("./extrasGl.js")();
  return videos.filter((video) => video.destacado);
};
