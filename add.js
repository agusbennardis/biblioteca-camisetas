const form = document.getElementById("shirtForm");
const clubInput = document.getElementById("clubInput");
const yearInput = document.getElementById("yearInput");
const imageInput = document.getElementById("imageInput");
const dorsalInput = document.getElementById("DorsalInput");
const mensaje = document.getElementById("mensaje");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const file = imageInput.files[0];
  if (!file) { mensaje.textContent = "Elegí una foto para continuar."; return; }
  if (!file.type.startsWith("image/")) { mensaje.textContent = "El archivo debe ser una imagen."; return; }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const shirts = JSON.parse(localStorage.getItem("shirts") || "[]");
      shirts.push({ club: clubInput.value.trim(), year: yearInput.value.trim(), Dorsal: dorsalInput.value.trim(), image: reader.result });
      localStorage.setItem("shirts", JSON.stringify(shirts));
      form.reset();
      mensaje.textContent = "¡Camiseta agregada a tu colección!";
    } catch (error) {
      mensaje.textContent = "No se pudo guardar. Probá con una imagen más liviana.";
    }
  };
  reader.onerror = () => { mensaje.textContent = "No se pudo leer la imagen."; };
  reader.readAsDataURL(file);
});
