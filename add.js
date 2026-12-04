const form = document.getElementById('shirtForm');
const $ = id => document.getElementById(id);
const mensaje = $('mensaje');

// Reduce el tamaño de las fotos para que la colección ocupe menos espacio en el teléfono.
function comprimirImagen(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');
    if (!file.type.startsWith('image/')) return reject(new Error('El archivo debe ser una imagen.'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer una de las fotos.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('No se pudo abrir una de las fotos.'));
      img.onload = () => {
        const max = 1200, scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const frontFile = $('imageInput').files[0];
    if (!frontFile) { mensaje.textContent = 'Elegí una foto del frente para continuar.'; return; }
    mensaje.textContent = 'Guardando camiseta…';
    const [image, imageBack] = await Promise.all([
      comprimirImagen(frontFile), comprimirImagen($('imageBackInput').files[0])
    ]);
    const shirts = JSON.parse(localStorage.getItem('shirts') || '[]');
    shirts.push({
      club: $('clubInput').value.trim(), year: $('yearInput').value.trim(),
      brand: $('brandInput').value.trim(), type: $('typeInput').value,
      Dorsal: $('dorsalInput').value.trim(), player: $('playerInput').value.trim(),
      image, imageBack, description: $('descriptionInput').value.trim()
    });
    localStorage.setItem('shirts', JSON.stringify(shirts));
    form.reset(); mensaje.textContent = '¡Camiseta agregada a tu colección!';
  } catch (error) {
    mensaje.textContent = error.name === 'QuotaExceededError'
      ? 'No hay espacio suficiente en el navegador. Probá con fotos más pequeñas.'
      : (error.message || 'No se pudo guardar. Probá con otras fotos.');
  }
});
