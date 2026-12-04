(() => {
  const client = window.supabaseClient;
  const BUCKET = 'shirt-photos';

  function dataURLtoBlob(dataURL) {
    const [header, data] = dataURL.split(',');
    const mime = header.match(/:(.*?);/)[1];
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    return new Blob([bytes], { type: mime });
  }

  async function subirFoto(userId, id, tipo, dataURL) {
    if (!dataURL) return null;

    const blob = dataURLtoBlob(dataURL);
    const path = `${userId}/${id}-${tipo}.jpg`;

    const { error } = await client.storage
      .from(BUCKET)
      .upload(path, blob, {
        contentType: 'image/jpeg',
        upsert: true
      });

    if (error) throw error;
    return path;
  }

  async function obtenerFoto(path) {
    if (!path) return '';

    const { data, error } = await client.storage
      .from(BUCKET)
      .createSignedUrl(path, 3600);

    if (error) throw error;
    return data.signedUrl;
  }

  async function guardarEnNube(shirt, userId) {
    const id = shirt._cloudId || crypto.randomUUID();

    const imagePath = await subirFoto(
      userId, id, 'front', shirt.image
    );

    const backPath = await subirFoto(
      userId, id, 'back', shirt.imageBack
    );

    const { error } = await client.from('shirts').upsert({
      id,
      user_id: userId,
      club: shirt.club,
      year: shirt.year,
      brand: shirt.brand || '',
      type: shirt.type || '',
      dorsal: shirt.Dorsal || '',
      player: shirt.player || '',
      description: shirt.description || '',
      image_path: imagePath,
      image_back_path: backPath
    });

    if (error) throw error;
    return id;
  }

  async function listarDesdeNube(userId) {
    const { data, error } = await client
      .from('shirts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return Promise.all(data.map(async shirt => ({
      _cloudId: shirt.id,
      club: shirt.club,
      year: shirt.year,
      brand: shirt.brand,
      type: shirt.type,
      Dorsal: shirt.dorsal,
      player: shirt.player,
      description: shirt.description,
      image: await obtenerFoto(shirt.image_path),
      imageBack: await obtenerFoto(shirt.image_back_path)
    })));
  }

  async function importarLocal(userId) {
    const local = JSON.parse(localStorage.getItem('shirts') || '[]');
    const marker = `shirts-imported-${userId}`;

    if (localStorage.getItem(marker) === 'yes' || !local.length) {
      return;
    }

    for (const shirt of local) {
      if (!shirt._cloudId) {
        shirt._cloudId = crypto.randomUUID();
      }

      await guardarEnNube(shirt, userId);
      localStorage.setItem('shirts', JSON.stringify(local));
    }

    localStorage.setItem(marker, 'yes');
  }

  async function iniciar() {
    const { data } = await client.auth.getSession();
    const user = data.session?.user;

    if (!user) return;

    try {
      await importarLocal(user.id);
      const shirts = await listarDesdeNube(user.id);
      localStorage.setItem('shirts', JSON.stringify(shirts));

      window.dispatchEvent(new Event('shirts-updated'));
    } catch (error) {
      console.error(error);
      alert('No se pudo sincronizar la colección: ' + error.message);
    }
  }

  window.cloudShirts = {
    guardarEnNube,
    listarDesdeNube,
    iniciar
  };

  client.auth.onAuthStateChange((event, session) => {
    if (session?.user) {
      setTimeout(iniciar, 0);
    }
  });

  document.addEventListener('DOMContentLoaded', iniciar);
})();
