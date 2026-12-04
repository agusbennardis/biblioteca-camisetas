const form = document.getElementById('shirtForm');
const $ = id => document.getElementById(id);
const mensaje = $('mensaje');

function comprimirImagen(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');

    if (!file.type.startsWith('image/')) {
      return reject(new Error('El archivo debe ser una imagen.'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la foto.'));

    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('No se pudo abrir la foto.'));

      img.onload = () => {
        const max = 1200;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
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

form.addEventListener('submit', async e => {
  e.preventDefault();

  try {
    const frontFile = $('imageInput').files[0];

    if (!frontFile) {
      mensaje.textContent = 'Elegí una foto del frente para continuar.';
      return;
    }

    mensaje.textContent = 'Guardando camiseta…';

    const [image, imageBack] = await Promise.all([
      comprimirImagen(frontFile),
      comprimirImagen($('imageBackInput').files[0])
    ]);

    const shirt = {
      club: $('clubInput').value.trim(),
      year: $('yearInput').value.trim(),
      brand: $('brandInput').value.trim(),
      type: $('typeInput').value,
      Dorsal: $('dorsalInput').value.trim(),
      player: $('playerInput').value.trim(),
      image,
      imageBack,
      description: $('descriptionInput').value.trim()
    };

    const { data, error } = await window.supabaseClient.auth.getSession();

    if (error) throw error;

    const user = data.session?.user;

    if (user) {
      shirt._cloudId = await window.cloudShirts.guardarEnNube(shirt, user.id);
    }

    const shirts = JSON.parse(localStorage.getItem('shirts') || '[]');
    shirts.push(shirt);
    localStorage.setItem('shirts', JSON.stringify(shirts));

    form.reset();

    mensaje.textContent = user
      ? '¡Camiseta guardada y sincronizada!'
      : '¡Camiseta guardada en este dispositivo! Iniciá sesión para sincronizarla.';

  } catch (error) {
    console.error(error);
    mensaje.textContent = error.message || 'No se pudo guardar.';
  }
});
