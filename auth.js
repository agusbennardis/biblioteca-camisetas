document.addEventListener('DOMContentLoaded', async () => {
  const client = window.supabaseClient;

  const panel = document.createElement('section');
  panel.id = 'auth-panel';
  panel.style.cssText = `
    max-width: 520px;
    margin: 15px auto 25px;
    padding: 18px;
    background: #1e293b;
    border-radius: 16px;
    text-align: center;
  `;

  panel.innerHTML = `
    <h2>Mi cuenta</h2>
    <p id="auth-status">Comprobando sesión...</p>
    <div id="auth-form">
      <input id="auth-email" type="email" placeholder="Tu correo electrónico">
      <input id="auth-password" type="password" placeholder="Contraseña">
      <button id="auth-login" class="boton">Iniciar sesión</button>
      <button id="auth-signup" class="boton-secundario">Crear cuenta</button>
    </div>
    <button id="auth-logout" class="boton-secundario" hidden>Cerrar sesión</button>
  `;

  document.body.insertBefore(panel, document.body.firstChild);

  const status = document.getElementById('auth-status');
  const form = document.getElementById('auth-form');
  const logout = document.getElementById('auth-logout');

  async function actualizarSesion() {
    const { data, error } = await client.auth.getSession();

    if (error) {
      status.textContent = 'No se pudo comprobar la sesión.';
      return;
    }

    const user = data.session?.user;

    if (user) {
      status.textContent = `Sesión iniciada: ${user.email}`;
      form.hidden = true;
      logout.hidden = false;
    } else {
      status.textContent = 'Iniciá sesión para acceder a tu cuenta.';
      form.hidden = false;
      logout.hidden = true;
    }
  }

  async function autenticar(crearCuenta) {
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;

    if (!email || !password) {
      status.textContent = 'Completá el correo y la contraseña.';
      return;
    }

    status.textContent = 'Conectando...';

    const resultado = crearCuenta
      ? await client.auth.signUp({ email, password })
      : await client.auth.signInWithPassword({ email, password });

    if (resultado.error) {
      status.textContent = resultado.error.message;
      return;
    }

    if (crearCuenta && !resultado.data.session) {
      status.textContent = 'Revisá tu correo para confirmar la cuenta.';
      return;
    }

    await actualizarSesion();
  }

  document.getElementById('auth-login').addEventListener('click', () => autenticar(false));
  document.getElementById('auth-signup').addEventListener('click', () => autenticar(true));

  logout.addEventListener('click', async () => {
    const { error } = await client.auth.signOut();
    status.textContent = error ? error.message : 'Sesión cerrada.';
    await actualizarSesion();
  });

  await actualizarSesion();
  client.auth.onAuthStateChange(() => actualizarSesion());
});
