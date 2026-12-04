const container = document.getElementById("shirtContainer");
const buscador = document.getElementById("buscador");
const contador = document.getElementById("contador");
const modal = document.getElementById("modal");
const modalImg = document.getElementById("modal-img");
const clubInput = document.getElementById("modal-club");
const yearInput = document.getElementById("modal-year");
const dorsalInput = document.getElementById("modal-dorsal");
let shirts = JSON.parse(localStorage.getItem("shirts") || "[]");
let editingIndex = null;

function render() {
  const q = buscador.value.trim().toLowerCase();
  const filtered = shirts.map((shirt, index) => ({ shirt, index }))
    .filter(({shirt}) => `${shirt.club} ${shirt.year} ${shirt.Dorsal || ""}`.toLowerCase().includes(q));
  container.innerHTML = "";
  contador.textContent = `Mostrando ${filtered.length} de ${shirts.length} camisetas`;
  if (!filtered.length) { container.innerHTML = '<p class="vacio">No hay camisetas para mostrar.</p>'; return; }
  filtered.forEach(({shirt, index}) => {
    const card = document.createElement("article"); card.className = "shirt-card";
    const img = document.createElement("img"); img.className = "shirt-img"; img.src = shirt.image; img.alt = `Camiseta ${shirt.club}`;
    const info = document.createElement("div"); info.className = "shirt-info";
    const title = document.createElement("h2"); title.textContent = shirt.club;
    const year = document.createElement("p"); year.textContent = shirt.year;
    info.append(title, year);
    if (shirt.Dorsal) { const dorsal = document.createElement("p"); dorsal.textContent = `Dorsal: ${shirt.Dorsal}`; info.append(dorsal); }
    const actions = document.createElement("div"); actions.className = "acciones";
    const edit = document.createElement("button"); edit.className = "boton-secundario"; edit.textContent = "Editar"; edit.addEventListener("click", () => openEditor(index));
    const remove = document.createElement("button"); remove.className = "boton-eliminar"; remove.textContent = "Eliminar"; remove.addEventListener("click", () => removeShirt(index));
    actions.append(edit, remove); info.append(actions); card.append(img, info); container.append(card);
  });
}
function openEditor(index) {
  editingIndex = index; const shirt = shirts[index];
  modalImg.src = shirt.image; clubInput.value = shirt.club; yearInput.value = shirt.year; dorsalInput.value = shirt.Dorsal || "";
  modal.showModal();
}
function removeShirt(index) {
  if (!confirm("¿Querés eliminar esta camiseta?")) return;
  shirts.splice(index, 1); localStorage.setItem("shirts", JSON.stringify(shirts)); render();
}
document.querySelector(".cerrar").addEventListener("click", () => modal.close());
document.getElementById("editForm").addEventListener("submit", (e) => {
  e.preventDefault(); if (editingIndex === null) return;
  shirts[editingIndex] = {...shirts[editingIndex], club: clubInput.value.trim(), year: yearInput.value.trim(), Dorsal: dorsalInput.value.trim()};
  localStorage.setItem("shirts", JSON.stringify(shirts)); modal.close(); render();
});
buscador.addEventListener("input", render);
render();
