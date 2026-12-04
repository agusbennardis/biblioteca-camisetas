(() => {
  const client = window.supabaseClient;
  const BUCKET = 'shirt-photos';

  function esDataURL(value) {
    return typeof value === 'string' && value.startsWith('data:image/');
  }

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
    if (!esDataURL(dataURL)) return null;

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
      .createSignedUrl(path, 86400);

    if (error) throw error;
    return data.signedUrl;
  }

  async function guardarEnNube(shirt, userId) {
    const id = shirt._cloudId || crypto.randomUUID();

    const imagePath =
      await subirFoto(userId, id, 'front', shirt.image)
      || shirt._imagePath;

    if (!imagePath) {
      throw new Error('Falta la foto del frente.');
    }

    const backPath =
      await subirFoto(userId, id, 'back', shirt.imageBack)
      || shirt._imageBackPath
      || null;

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
      _imagePath: shirt.image_path,
      _imageBackPath: shirt.image_back_path,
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

  async function eliminarDeNube(id, userId) {
    const { data, error } = await client
      .from('shirts')
      .select('image_path, image_back_path')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) throw error;

    const { error: deleteError } = await client
      .from('shirts')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (deleteError) throw deleteError;

    const paths = [data.image_path, data.image_back_path].filter(Boolean);

    if (paths.length) {
      const { error: storageError } = await client.storage
        .from(BUCKET)
        .remove(paths);

      if (storageError) console.error(storageError);
    }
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
    }

    localStorage.setItem('shirts-imported-' + userId, 'yes');
  }

  async function iniciar() {
    const { data, error } = await client.auth.getSession();

    if (error) throw error;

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
    eliminarDeNube,
    iniciar
  };

  client.auth.onAuthStateChange((event, session) => {
    if (session?.user) {
      setTimeout(iniciar, 0);
    }
  });

  document.addEventListener('DOMContentLoaded', iniciar);
})();
