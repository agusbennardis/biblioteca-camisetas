const container = document.getElementById('shirtContainer');
const buscador = document.getElementById('buscador');
const contador = document.getElementById('contador');
const detailModal = document.getElementById('detailModal');
const editModal = document.getElementById('editModal');

let shirts = JSON.parse(localStorage.getItem('shirts') || '[]');
let selectedIndex = null;

const $ = id => document.getElementById(id);

function safe(value) {
  return value && String(value).trim()
    ? String(value).trim()
    : 'Sin especificar';
}

function actualizarDatos() {
  shirts = JSON.parse(localStorage.getItem('shirts') || '[]');
  render();
}

function render() {
  const q = buscador.value.trim().toLowerCase();

  const filtered = shirts
    .map((shirt, index) => ({ shirt, index }))
    .filter(({ shirt }) =>
      [
        shirt.club, shirt.year, shirt.brand, shirt.type,
        shirt.Dorsal, shirt.player, shirt.description
      ].join(' ').toLowerCase().includes(q)
    );

  container.innerHTML = '';
  contador.textContent =
    `Mostrando ${filtered.length} de ${shirts.length} camisetas`;

  if (!filtered.length) {
    container.innerHTML =
      '<p class="vacio">No hay camisetas para mostrar.</p>';
    return;
  }

  filtered.forEach(({ shirt, index }) => {
    const card = document.createElement('article');
    card.className = 'shirt-card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Ver ficha de ${shirt.club}`);

    const img = document.createElement('img');
    img.className = 'shirt-img';
    img.src = shirt.image;
    img.alt = `Camiseta ${shirt.club}`;

    const info = document.createElement('div');
    info.className = 'shirt-info';

    const title = document.createElement('h2');
    title.textContent = shirt.club || 'Camiseta';

    const year = document.createElement('p');
    year.textContent = shirt.year || '';

    const hint = document.createElement('p');
    hint.className = 'ver-ficha';
    hint.textContent = 'Tocá para ver la ficha →';

    info.append(title, year, hint);
    card.append(img, info);

    card.addEventListener('click', () => openDetail(index));

    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDetail(index);
      }
    });

    container.append(card);
  });
}

function addDetailRow(label, value) {
  const row = document.createElement('div');
  row.className = 'detalle-fila';

  const strong = document.createElement('strong');
  strong.textContent = label;

  const span = document.createElement('span');
  span.textContent = safe(value);

  row.append(strong, span);
  $('detail-fields').append(row);
}

function openDetail(index) {
  selectedIndex = index;
  const s = shirts[index];

  $('detail-title').textContent = s.club || 'Ficha de camiseta';
  $('detail-front').src = s.image || '';
  $('detail-back').src = s.imageBack || '';
  $('backFigure').hidden = !s.imageBack;

  $('detail-fields').innerHTML = '';

  addDetailRow('Temporada', s.year);
  addDetailRow('Marca', s.brand);
  addDetailRow('Tipo', s.type);
  addDetailRow('Dorsal', s.Dorsal);
  addDetailRow('Jugador', s.player);

  if (s.description) {
    addDetailRow('Descripción', s.description);
  }

  detailModal.showModal();
}

function openEditor() {
  if (selectedIndex === null) return;

  const s = shirts[selectedIndex];

  $('edit-club').value = s.club || '';
  $('edit-year').value = s.year || '';
  $('edit-brand').value = s.brand || '';
  $('edit-type').value = s.type || '';
  $('edit-dorsal').value = s.Dorsal || '';
  $('edit-player').value = s.player || '';
  $('edit-description').value = s.description || '';

  $('edit-front').value = '';
  $('edit-back').value = '';
  $('edit-message').textContent = '';

  detailModal.close();
  editModal.showModal();
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);

    if (!file.type.startsWith('image/')) {
      return reject(new Error('El archivo debe ser una imagen.'));
    }

    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error('No se pudo leer la foto.'));

    reader.onload = () => {
      const img = new Image();
      img.onerror = () =>
        reject(new Error('No se pudo abrir la foto.'));

      img.onload = () => {
        const scale = Math.min(
          1,
          1200 / Math.max(img.width, img.height)
        );

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        canvas.getContext('2d').drawImage(
          img, 0, 0, canvas.width, canvas.height
        );

        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}

$('detail-edit').addEventListener('click', openEditor);

$('detail-delete').addEventListener('click', async () => {
  if (selectedIndex === null) return;

  if (!confirm('¿Querés eliminar esta camiseta?')) return;

  const shirt = shirts[selectedIndex];

  try {
    const { data, error } =
      await window.supabaseClient.auth.getSession();

    if (error) throw error;

    const user = data.session?.user;

    if (user && shirt._cloudId) {
      await window.cloudShirts.eliminarDeNube(
        shirt._cloudId,
        user.id
      );
    }

    shirts.splice(selectedIndex, 1);

    localStorage.setItem('shirts', JSON.stringify(shirts));

    selectedIndex = null;
    detailModal.close();
    render();

  } catch (error) {
    alert('No se pudo eliminar: ' + error.message);
  }
});

document.querySelectorAll('[data-close]').forEach(button => {
  button.addEventListener('click', () => {
    $(button.dataset.close).close();
  });
});

$('editForm').addEventListener('submit', async e => {
  e.preventDefault();

  if (selectedIndex === null) return;

  const button = $('editForm').querySelector(
    'button[type="submit"]'
  );

  button.disabled = true;
  $('edit-message').textContent = 'Guardando…';

  try {
    const s = shirts[selectedIndex];

    const [front, back] = await Promise.all([
      compressImage($('edit-front').files[0]),
      compressImage($('edit-back').files[0])
    ]);

    const updated = {
      ...s,
      club: $('edit-club').value.trim(),
      year: $('edit-year').value.trim(),
      brand: $('edit-brand').value.trim(),
      type: $('edit-type').value,
      Dorsal: $('edit-dorsal').value.trim(),
      player: $('edit-player').value.trim(),
      description: $('edit-description').value.trim(),
      image: front || s.image,
      imageBack: back || s.imageBack || ''
    };

    const { data, error } =
      await window.supabaseClient.auth.getSession();

    if (error) throw error;

    const user = data.session?.user;

    if (user) {
      updated._cloudId = await window.cloudShirts.guardarEnNube(
        updated,
        user.id
      );
    }

    shirts[selectedIndex] = updated;

    localStorage.setItem('shirts', JSON.stringify(shirts));

    editModal.close();
    selectedIndex = null;
    render();

  } catch (error) {
    $('edit-message').textContent =
      error.message || 'No se pudo guardar.';
  } finally {
    button.disabled = false;
  }
});

buscador.addEventListener('input', render);

window.addEventListener('shirts-updated', actualizarDatos);

render();
