const app = document.querySelector('#app');
const toastRegion = document.querySelector('#toast-region');

const PASSWORD_DEMO = 'ecogo2026';
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const MATERIALS = {
  PAPEL: { label: 'Papel', icon: '▤' },
  CARTON: { label: 'Cartón', icon: '▧' },
  PLASTICO: { label: 'Plástico', icon: '◈' },
  VIDRIO: { label: 'Vidrio', icon: '◉' }
};
const STAGES = ['pendiente', 'asignada', 'en-camino', 'completada'];
const NEXT_FOR_COLLECTOR = { asignada: 'en-camino', 'en-camino': 'completada' };
const ROLE_LABEL = { ciudadano: 'Ciudadano', recolector: 'Recolector', admin: 'Administrador' };

// funciones de fecha y texto:

function isoDay(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function hoursAgo(hours) { return new Date(Date.now() - hours * 3600000); }
function fmtDate(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${iso}T12:00:00`));
}
function fmtDateTime(date) {
  return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date);
}
function fmtKg(value) { return `${new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 }).format(value)} kg`; }
function todayLong() {
  const text = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  return text.charAt(0).toUpperCase() + text.slice(1);
}
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}
function initials(name) { return name.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase(); }
function district(address) {
  const idx = address.lastIndexOf(',');
  const value = idx >= 0 ? address.slice(idx + 1).trim() : '';
  return value || 'Sin distrito';
}
function statusLabel(status) {
  return ({ pendiente: 'Pendiente', asignada: 'Asignada', 'en-camino': 'En camino', completada: 'Completada' })[status] || status;
}
function materialText(key) { return `${MATERIALS[key].icon} ${MATERIALS[key].label}`; }

// estados y datos demo

const state = {
  authenticated: false,
  screen: 'login',
  userId: null,
  loginEmail: 'celia@ecogo.pe',
  loginError: '',
  view: 'dashboard',
  selectedRequest: null,
  lastCreated: null,
  showUserForm: false,
  filters: { search: '', status: 'todos', material: 'todos', from: '', to: '' },
  users: [
    { id: 1, name: 'Celia Casas', email: 'celia@ecogo.pe', password: PASSWORD_DEMO, role: 'ciudadano', active: true, joined: isoDay(-16) },
    { id: 2, name: 'Juan Pérez', email: 'juan@ecogo.pe', password: PASSWORD_DEMO, role: 'recolector', active: true, joined: isoDay(-20), zone: 'Miraflores - San Isidro', phone: '+51 987 221 432' },
    { id: 3, name: 'María López', email: 'maria@ecogo.pe', password: PASSWORD_DEMO, role: 'admin', active: true, joined: isoDay(-40) },
    { id: 4, name: 'Ana Torres', email: 'ana@ecogo.pe', password: PASSWORD_DEMO, role: 'recolector', active: true, joined: isoDay(-26), zone: 'Surco - Barranco', phone: '+51 986 332 190' },
    { id: 5, name: 'Roberto Díaz', email: 'roberto@ecogo.pe', password: PASSWORD_DEMO, role: 'ciudadano', active: true, joined: isoDay(-28) },
    { id: 6, name: 'Luis Mendoza', email: 'luis@ecogo.pe', password: PASSWORD_DEMO, role: 'recolector', active: false, joined: isoDay(-35), zone: 'San Borja - La Molina', phone: '+51 985 441 009' }
  ],
  requests: [],
  nextRequestId: 1
};

function addRequest({ requesterId, material, kg, address, date, observations, createdAt }) {
  const id = state.nextRequestId++;
  const request = {
    id, code: `ECO-${1000 + id}`, material, kg, address, date, observations: observations || '',
    status: 'pendiente', collectorId: null, scheduled: null, collectedKg: null, serviceNotes: '',
    requesterId, createdAt: createdAt || new Date(),
    history: [{ from: null, to: 'pendiente', byId: requesterId, at: createdAt || new Date(), note: 'Solicitud registrada' }]
  };
  state.requests.unshift(request);
  return request;
}
function assignRequest(request, collectorId, scheduled, adminId, at = new Date()) {
  const collector = userById(collectorId);
  request.collectorId = collectorId;
  request.scheduled = scheduled;
  request.status = 'asignada';
  request.history.push({ from: 'pendiente', to: 'asignada', byId: adminId, at, note: `Asignada a ${collector.name} para el ${fmtDate(scheduled)}` });
}
function advanceRequest(request, to, { collectedKg = null, note = '' } = {}, at = new Date()) {
  const from = request.status;
  request.status = to;
  if (collectedKg !== null) request.collectedKg = collectedKg;
  if (note) request.serviceNotes = note;
  request.history.push({ from, to, byId: request.collectorId, at, note });
}

(function seed() {
  const r1 = addRequest({ requesterId: 1, material: 'CARTON', kg: 12, address: 'Av. Las Flores 430, Miraflores', date: isoDay(3), observations: 'Cajas plegadas junto a la puerta principal.', createdAt: hoursAgo(50) });
  const r2 = addRequest({ requesterId: 1, material: 'PLASTICO', kg: 8, address: 'Jr. Los Olivos 182, San Isidro', date: isoDay(2), observations: 'Bolsas transparentes, separadas por tipo.', createdAt: hoursAgo(44) });
  assignRequest(r2, 2, isoDay(2), 3, hoursAgo(30));
  const r3 = addRequest({ requesterId: 5, material: 'PAPEL', kg: 15, address: 'Calle Grau 690, Barranco', date: isoDay(0), observations: 'Material seco. Tocar el timbre azul.', createdAt: hoursAgo(40) });
  assignRequest(r3, 2, isoDay(0), 3, hoursAgo(26));
  advanceRequest(r3, 'en-camino', { note: 'Inicio de ruta' }, hoursAgo(1));
  const r4 = addRequest({ requesterId: 1, material: 'VIDRIO', kg: 22, address: 'Av. El Sol 215, Surco', date: isoDay(0), observations: 'Frascos y botellas sin tapas.', createdAt: hoursAgo(36) });
  assignRequest(r4, 4, isoDay(0), 3, hoursAgo(24));
  advanceRequest(r4, 'en-camino', { note: 'Inicio de ruta' }, hoursAgo(5));
  advanceRequest(r4, 'completada', { collectedKg: 20, note: 'Se recogieron 20 kg; dos frascos rotos descartados.' }, hoursAgo(4));
  addRequest({ requesterId: 5, material: 'PAPEL', kg: 6, address: 'Calle Lima 102, Pueblo Libre', date: isoDay(4), observations: '', createdAt: hoursAgo(3) });
  state.selectedRequest = null;
})();

// consultas

function userById(id) { return state.users.find(u => u.id === id); }
function currentUser() { return userById(state.userId); }
function activeCollectors() { return state.users.filter(u => u.role === 'recolector' && u.active); }
function visibleRequests() {
  const me = currentUser();
  if (me.role === 'ciudadano') return state.requests.filter(r => r.requesterId === me.id);
  if (me.role === 'recolector') return state.requests.filter(r => r.collectorId === me.id);
  return state.requests;
}
function canSee(request) { return visibleRequests().includes(request); }

// navegacion

const navByRole = {
  ciudadano: [['dashboard', '-', 'Resumen'], ['new-request', '+', 'Nueva solicitud'], ['requests', '-', 'Mis solicitudes']],
  recolector: [['dashboard', '-', 'Resumen'], ['collection', '-', 'Mis recojos'], ['locations', '-', 'Ubicaciones']],
  admin: [['dashboard', '-', 'Resumen'], ['requests', '-', 'Solicitudes'], ['assignment', '-', 'Asignaciones'], ['locations', '-', 'Ubicaciones']]
};
const adminManagementNav = [['reports', '-', 'Reportes'], ['users', '-', 'Usuarios']];

const viewTitles = {
  dashboard: ['Resumen', 'Resumen de la actividad.'],
  'new-request': ['Nueva solicitud', 'Programa el recojo.'],
  requests: ['Solicitudes', 'Consulta y sigue cada servicio de recolección.'],
  collection: ['Mis recojos', 'Actualiza el avance de los servicios .'],
  assignment: ['Asignaciones', 'Asigna recolectores activos a las solicitudes .'],
  locations: ['Ubicaciones', 'Direcciones para la recolección.'],
  reports: ['Reportes', 'Estadísticas de materiales y solicitudes.'],
  users: ['Usuarios', 'Administrar cuentas de la plataforma.']
};

function allowedViews(role) {
  const views = navByRole[role].map(([view]) => view);
  return role === 'admin' ? views.concat(adminManagementNav.map(([view]) => view)) : views;
}
function go(view) {
  const me = currentUser();
  state.view = allowedViews(me.role).includes(view) ? view : 'dashboard'; // navegación por rol
  document.querySelector('#sidebar')?.classList.remove('open');
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

//toast, como una ventanita que aparecerá abajo ala derecha

function showToast(title, message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.innerHTML = `<span class="toast-icon">${type === 'error' ? '!' : type === 'warning' ? 'x' : '.'}</span><div><strong>${esc(title)}</strong>${esc(message)}</div>`;
  toastRegion.appendChild(toast);
  setTimeout(() => toast.remove(), 4200);
}

// validación de formularios

function fieldHtml({ name, label, control, required = false, hint = '', span = false }) {
  return `<div class="field${span ? ' span-2' : ''}" data-field="${name}">
    <label for="${name}">${label}${required ? ' *' : ' <span class="optional">(opcional)</span>'}</label>
    ${control}
    ${hint ? `<small class="field-hint">${hint}</small>` : ''}
    <small class="field-error" id="err-${name}" aria-live="polite"></small>
  </div>`;
}

function formValues(form) {
  const values = {};
  form.querySelectorAll('input, select, textarea').forEach(el => { if (el.id) values[el.id] = el.type === 'password' ? el.value : el.value.trim(); });
  return values;
}

function paintErrors(form, errors, onlyTouched = true) {
  form.querySelectorAll('[data-field]').forEach(field => {
    const name = field.dataset.field;
    const control = field.querySelector('input, select, textarea');
    const show = errors[name] && (!onlyTouched || control?.dataset.touched === 'true');
    field.classList.toggle('has-error', Boolean(show));
    control?.setAttribute('aria-invalid', show ? 'true' : 'false');
    const slot = field.querySelector('.field-error');
    if (slot) slot.textContent = show ? errors[name] : '';
  });
}

// validacion en vivo,
function liveValidate(form, validator, onValid) {
  const submit = form.querySelector('[type="submit"]');
  const refresh = () => {
    const errors = validator(formValues(form));
    paintErrors(form, errors);
    if (submit) submit.disabled = Object.keys(errors).length > 0;
    return errors;
  };
  form.querySelectorAll('input, select, textarea').forEach(el => {
    el.addEventListener('input', () => { el.dataset.touched = 'true'; refresh(); });
    el.addEventListener('change', () => { el.dataset.touched = 'true'; refresh(); });
    el.addEventListener('blur', () => { el.dataset.touched = 'true'; refresh(); });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    form.querySelectorAll('input, select, textarea').forEach(el => { el.dataset.touched = 'true'; });
    const errors = refresh();
    if (Object.keys(errors).length) { showToast('Revisa el formulario', 'Hay campos con datos inválidos.', 'error'); return; }
    onValid(formValues(form), form);
  });
  refresh();
}

function validateRequest(v) {
  const errors = {};
  if (!v.material) errors.material = 'Selecciona un tipo de material.';
  const kg = Number(v.quantity);
  if (!v.quantity) errors.quantity = 'Indica la cantidad aproximada.';
  else if (!Number.isFinite(kg) || kg <= 0) errors.quantity = 'La cantidad debe ser un número positivo.';
  else if (kg > 5000) errors.quantity = 'Para más de 5000 kg contacta al coordinador.';
  if (!v.address) errors.address = 'La dirección es obligatoria.';
  else if (v.address.length < 8) errors.address = 'Escribe calle, número y distrito.';
  if (!v.date) errors.date = 'Selecciona una fecha.';
  else if (v.date < isoDay(0)) errors.date = 'La fecha no puede ser anterior a hoy.';
  if (v.observations && v.observations.length > 600) errors.observations = 'Máximo 600 caracteres.';
  return errors;
}

function validateAccount(v, { withRole = false } = {}) {
  const errors = {};
  if (!v.name) errors.name = 'El nombre es obligatorio.';
  if (!v.email) errors.email = 'El correo es obligatorio.';
  else if (!EMAIL_RULE.test(v.email)) errors.email = 'Ingresa un correo válido.';
  else if (state.users.some(u => u.email.toLowerCase() === v.email.toLowerCase())) errors.email = 'Ya existe una cuenta con ese correo.';
  if (!v.password) errors.password = 'La contraseña es obligatoria.';
  else if (!PASSWORD_RULE.test(v.password)) errors.password = 'Mínimo 8 caracteres, con letras y números.';
  if ('confirm' in v && v.confirm !== v.password) errors.confirm = 'Las contraseñas no coinciden.';
  if (withRole && !v.role) errors.role = 'Selecciona un rol.';
  return errors;
}


// pantalla publica:

function authArt() {
  const totalKg = state.requests.reduce((sum, r) => sum + (r.collectedKg || 0), 0);
  return `<section class="login-art">
    <div class="brand"><span class="brand-mark">↻</span> ecogo</div>
    <div class="login-copy">
      <div class="eyebrow">Recolección que conecta</div>
      <h1>Haz que cada material vuelva a tener valor.</h1>
      <p>Solicita recojos, coordina recolectores y sigue cada servicio desde un solo lugar.</p>
      <div class="login-orbit"><div class="orbit-ring"></div><div class="orbit-stats">
        <div class="orbit-stat"><strong>${fmtKg(totalKg)}</strong><span>recuperados</span></div>
        <div class="orbit-stat"><strong>${state.requests.length}</strong><span>solicitudes registradas</span></div>
      </div></div>
    </div>
    <div class="eyebrow">EcoGo - prototipo - ${new Date().getFullYear()}</div>
  </section>`;
}

function loginScreen() {
  const demo = [['celia@ecogo.pe', 'Ciudadano'], ['juan@ecogo.pe', 'Recolector'], ['maria@ecogo.pe', 'Administrador']];
  return `<main class="login-screen">${authArt()}
    <section class="login-panel"><div class="login-card">
      <div class="eyebrow">Portal EcoGo</div>
      <h2>Inicia sesión</h2>
      <p>Ingresa con tu correo y contraseña. El sistema te lleva al panel de tu rol.</p>
      ${state.loginError ? `<div class="form-alert" role="alert">${esc(state.loginError)}</div>` : ''}
      <form class="form-stack" id="login-form" novalidate>
        ${fieldHtml({ name: 'login-email', label: 'Correo electrónico', required: true, control: `<input id="login-email" type="email" autocomplete="username" value="${esc(state.loginEmail)}" />` })}
        ${fieldHtml({ name: 'login-password', label: 'Contraseña', required: true, control: `<div class="password-wrap"><input id="login-password" type="password" autocomplete="current-password" value="" /><button type="button" class="password-toggle" aria-label="Mostrar contraseña">◉</button></div>` })}
        <button class="primary-btn full" type="submit">Ingresar <span>→</span></button>
      </form>
      <p class="login-help">¿No tienes cuenta? <button type="button" class="text-link" data-screen="register">Regístrate</button></p>
      <div class="login-help">Cuentas demo (contraseña <strong>${PASSWORD_DEMO}</strong>):</div>
      <div class="demo-roles">${demo.map(([email, label]) => `<button type="button" class="role-chip ${state.loginEmail === email ? 'active' : ''}" data-demo-email="${email}">${label}</button>`).join('')}</div>
    </div></section>
  </main>`;
}

function registerScreen() {
  return `<main class="login-screen">${authArt()}
    <section class="login-panel"><div class="login-card">
      <div class="eyebrow">Nueva cuenta</div>
      <h2>Regístrate</h2>
      <p>Crea tu cuenta de ciudadano para solicitar recojos de materiales reciclables.</p>
      <form class="form-stack" id="register-form" novalidate>
        ${fieldHtml({ name: 'name', label: 'Nombre completo', required: true, control: `<input id="name" type="text" autocomplete="name" maxlength="120" />` })}
        ${fieldHtml({ name: 'email', label: 'Correo electrónico', required: true, control: `<input id="email" type="email" autocomplete="email" maxlength="160" />` })}
        ${fieldHtml({ name: 'password', label: 'Contraseña', required: true, hint: 'Mínimo 8 caracteres, con letras y números.', control: `<input id="password" type="password" autocomplete="new-password" />` })}
        ${fieldHtml({ name: 'confirm', label: 'Confirmar contraseña', required: true, control: `<input id="confirm" type="password" autocomplete="new-password" />` })}
        <button class="primary-btn full" type="submit">Crear cuenta <span>→</span></button>
      </form>
      <p class="login-help">¿Ya tienes cuenta? <button type="button" class="text-link" data-screen="login">Inicia sesión</button></p>
    </div></section>
  </main>`;
}

/* ---------- estructura principal (LayoutComponent) ---------- */

function shell() {
  const me = currentUser();
  const [title, description] = viewTitles[state.view] || viewTitles.dashboard;
  const navButton = ([view, icon, label]) => `<button class="nav-item ${state.view === view ? 'active' : ''}" data-nav="${view}"><span class="nav-icon">${icon}</span>${label}</button>`;
  return `<div class="app-shell">
    <aside class="sidebar" id="sidebar">
      <div class="brand"><span class="brand-mark">↻</span> ecogo</div>
      <div class="sidebar-label">Operación</div>
      <nav class="nav-list" aria-label="Navegación principal">${navByRole[me.role].map(navButton).join('')}</nav>
      ${me.role === 'admin' ? `<div class="sidebar-label">Gestión</div><nav class="nav-list" aria-label="Gestión">${adminManagementNav.map(navButton).join('')}</nav>` : ''}
      <div class="sidebar-bottom">
        <div class="sidebar-user"><div class="avatar">${initials(me.name)}</div><div><strong>${esc(me.name)}</strong><span>${ROLE_LABEL[me.role]}</span></div></div>
        <button class="logout-btn" data-logout>Cerrar sesión</button>
      </div>
    </aside>
    <main class="main-content">
      <header class="topbar">
        <div style="display:flex; align-items:center; gap:10px"><button class="mobile-menu" data-mobile-menu aria-label="Abrir menú">|||</button><div class="breadcrumb"> <span>/</span> <strong>${title}</strong></div></div>
        <div class="top-actions">
          <div class="demo-switcher"><label for="role-switcher">Cuenta demo</label><select id="role-switcher">${['ciudadano', 'recolector', 'admin'].map(role => `<option value="${role}" ${me.role === role ? 'selected' : ''}>${ROLE_LABEL[role]}</option>`).join('')}</select></div>
          <div class="avatar" title="${esc(me.name)}">${initials(me.name)}</div>
        </div>
      </header>
      <div class="page-heading"><div><div class="eyebrow">${roleContext(me)}</div><h1>${title}</h1><p>${description}</p></div>${headingActions(me)}</div>
      ${renderView(me)}
    </main>
  </div>`;
}

function roleContext(me) {
  if (me.role === 'admin') return 'Control central - visión operativa';
  if (me.role === 'recolector') return 'Ruta activa - servicios asignados';
  return 'Tu impacto empieza aquí';
}

function headingActions(me) {
  if (me.role === 'ciudadano' && ['dashboard', 'requests'].includes(state.view)) return `<div class="heading-actions"><button class="primary-btn" data-nav="new-request">＋ Nueva solicitud</button></div>`;
  if (state.view === 'users') return `<div class="heading-actions"><button class="primary-btn" data-action="toggle-user-form">${state.showUserForm ? 'Cerrar formulario' : '＋ Nuevo usuario'}</button></div>`;
  return '';
}

function renderView(me) {
  switch (state.view) {
    case 'new-request': return newRequestView();
    case 'requests': return requestsView(me);
    case 'collection': return collectionView(me);
    case 'assignment': return assignmentView();
    case 'locations': return locationsView();
    case 'reports': return reportsView();
    case 'users': return usersView(me);
    default: return dashboardView(me);
  }
}

/* ---------- DashboardComponent ---------- */

function statCard(label, value, trend, icon) {
  return `<div class="card stat-card"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-trend">${trend}</div><span class="stat-icon">${icon}</span></div>`;
}

function dashboardView(me) {
  const mine = visibleRequests();
  const open = mine.filter(r => r.status !== 'completada');
  const done = mine.filter(r => r.status === 'completada');
  const kg = done.reduce((sum, r) => sum + (r.collectedKg || 0), 0);
  let hero; let stats;
  if (me.role === 'ciudadano') {
    const next = open.slice().sort((a, b) => (a.scheduled || a.date).localeCompare(b.scheduled || b.date))[0];
    hero = `<div class="eyebrow">Hola, ${esc(me.name.split(' ')[0])} - ${todayLong()}</div><h2>Tu reciclaje</h2><p>${open.length ? `Tienes ${open.length} solicitud(es) en seguimiento.` : 'No tienes solicitudes abiertas.'} Programa un nuevo recojo cuando lo necesites.</p><button class="primary-btn" data-nav="new-request">Solicitar un recojo <span>→</span></button>`;
    stats = [['Mis solicitudes', mine.length, `${open.length} en seguimiento`, '-'], ['Kg recuperados', fmtKg(kg), `${done.length} servicio(s) completado(s)`, '-'],
      ['Próximo recojo', next ? fmtDate(next.scheduled || next.date) : '—', next ? `${MATERIALS[next.material].label} - ${statusLabel(next.status)}` : 'Sin recojos programados', '-'], ['Completadas', done.length, 'Servicios cerrados', '-']];
  } else if (me.role === 'recolector') {
    const today = open.filter(r => r.scheduled === isoDay(0));
    hero = `<div class="eyebrow">Hola, ${esc(me.name.split(' ')[0])} - ruta del día</div><h2>${today.length ? `${today.length} parada(s) para hoy.` : 'Sin paradas para hoy.'}</h2><p>Revisa la dirección de cada servicio y actualiza su estado al avanzar en tu ruta.</p><button class="primary-btn" data-nav="collection">Ver mis recojos <span>→</span></button>`;
    stats = [['Servicios asignados', open.length, `${today.length} programado(s) hoy`, '.'], ['En camino', mine.filter(r => r.status === 'en-camino').length, 'Rutas activas', '-'],
      ['Completados', done.length, 'Servicios cerrados', '.'], ['Kg recolectados', fmtKg(kg), 'Cantidad real registrada', '-']];
  } else {
    const pending = mine.filter(r => r.status === 'pendiente').length;
    const rate = mine.length ? Math.round((done.length / mine.length) * 100) : 0;
    hero = `<div class="eyebrow">Operación EcoGo - ${todayLong()}</div><h2>${pending ? `${pending} solicitud(es) esperan asignación.` : 'Todo está asignado.'}</h2><p>Hay ${activeCollectors().length} recolectores activos. Asigna los servicios pendientes para mantener el flujo.</p><button class="primary-btn" data-nav="assignment">Gestionar asignaciones <span>→</span></button>`;
    stats = [['Solicitudes activas', open.length, `${pending} pendiente(s) de asignar`, '-'], ['Kg recuperados', fmtKg(kg), `${done.length} servicio(s) completado(s)`, '-'],
      ['Recolectores activos', activeCollectors().length, `${state.users.filter(u => u.role === 'recolector' && !u.active).length} inactivo(s)`, '-'], ['Tasa de cumplimiento', `${rate}%`, 'Completadas / registradas', '-']];
  }
  return `<div class="content-grid">
    <section class="card hero-card">${hero}</section>
    <section class="content-grid grid-4">${stats.map(s => statCard(...s)).join('')}</section>
    <section class="content-grid grid-2">
      <div class="card"><div class="card-header"><div><div class="card-title">Actividad reciente</div><div class="card-subtitle">Últimos cambios de estado.</div></div>${me.role !== 'recolector' ? '<button class="text-link" data-nav="requests">Ver todo →</button>' : '<button class="text-link" data-nav="collection">Ver todo →</button>'}</div>${recentActivity(mine)}</div>
      <div class="card"><div class="card-header"><div><div class="card-title">Materiales recuperados</div><div class="card-subtitle">Kg reales registrados al completar.</div></div></div>${materialBreakdown(done)}</div>
    </section>
  </div>`;
}

function recentActivity(requests) {
  const events = requests.flatMap(r => r.history.map(h => ({ r, h }))).sort((a, b) => b.h.at - a.h.at).slice(0, 5);
  if (!events.length) return `<div class="empty"><div class="empty-icon">↻</div>Aún no hay actividad.</div>`;
  return `<div class="list">${events.map(({ r, h }) => `<div class="list-row"><div class="list-main"><div class="list-bullet"></div><div><strong>${r.code} - ${MATERIALS[r.material].label}</strong><span>${esc(h.note || statusLabel(h.to))} - ${fmtDateTime(h.at)}</span></div></div><div class="list-meta"><span class="status status-${h.to}">${statusLabel(h.to)}</span></div></div>`).join('')}</div>`;
}

function materialBreakdown(done) {
  const totals = Object.keys(MATERIALS).map(key => [key, done.filter(r => r.material === key).reduce((s, r) => s + (r.collectedKg || 0), 0)]);
  const total = totals.reduce((s, [, v]) => s + v, 0);
  if (!total) return `<div class="empty"><div class="empty-icon">-</div>Todavía no hay servicios completados.</div>`;
  return `<div class="list">${totals.map(([key, value]) => `<div class="list-row"><div class="list-main"><div class="mini-kpi-icon">${MATERIALS[key].icon}</div><div><strong>${MATERIALS[key].label}</strong><div class="progress-track" style="width:160px;margin-top:6px"><div class="progress-fill" style="width:${Math.round((value / total) * 100)}%"></div></div></div></div><div class="list-meta"><strong>${fmtKg(value)}</strong><span>${Math.round((value / total) * 100)}%</span></div></div>`).join('')}</div>`;
}

/* ---------- Registro de solicitud (Fig. 4) ---------- */

function newRequestView() {
  const confirmation = state.lastCreated ? `<div class="confirm-banner" role="status"><span class="confirm-icon">-</span><div><strong>Solicitud registrada - código ${state.lastCreated}</strong><div>Guárdalo para consultar el estado. <button class="text-link" data-request="${state.lastCreated}" data-goto="requests">Ver seguimiento →</button></div></div></div>` : '';
  return `${confirmation}<div class="content-grid grid-2"><section class="card"><div class="card-header"><div><div class="card-title">Detalles del recojo</div><div class="card-subtitle">Los campos con * son obligatorios.</div></div></div>
    <form class="form-grid" id="request-form" novalidate>
      ${fieldHtml({ name: 'material', label: 'Tipo de material', required: true, control: `<select id="material"><option value="">Selecciona un material</option>${Object.entries(MATERIALS).map(([key, m]) => `<option value="${key}">${m.label}</option>`).join('')}</select>` })}
      ${fieldHtml({ name: 'quantity', label: 'Cantidad aproximada (kg)', required: true, control: `<input id="quantity" type="number" min="0.1" step="0.1" inputmode="decimal" placeholder="Ej. 10" />` })}
      ${fieldHtml({ name: 'address', label: 'Dirección de recojo', required: true, span: true, hint: 'Formato: calle, número, distrito.', control: `<input id="address" type="text" maxlength="240" placeholder="Av. Las Flores 430, Miraflores" />` })}
      ${fieldHtml({ name: 'date', label: 'Fecha de recojo', required: true, control: `<input id="date" type="date" min="${isoDay(0)}" />` })}
      <div class="field"></div>
      ${fieldHtml({ name: 'observations', label: 'Observaciones', span: true, control: `<textarea id="observations" maxlength="600" placeholder="Ej. El material está en la cochera, junto al portón..."></textarea>` })}
      <div class="form-actions span-2"><button type="button" class="ghost-btn" data-nav="dashboard">Cancelar</button><button type="submit" class="primary-btn" disabled>Enviar solicitud →</button></div>
    </form></section>
    <aside class="content-grid"><div class="card"><div class="card-header"><div><div class="card-title">¿Cómo funciona?</div><div class="card-subtitle">Tu solicitud pasa por 4 estados.</div></div></div>
      <ol class="steps-list">${[['Pendiente', 'Recibimos tu solicitud y te damos un código.'], ['Asignada', 'El coordinador asigna un recolector y una fecha.'], ['En camino', 'El recolector inicia su ruta.'], ['Completada', 'Se registra la cantidad real recogida.']].map(([t, d], i) => `<li><span class="timeline-dot">${i + 1}</span><div><strong>${t}</strong><span>${d}</span></div></li>`).join('')}</ol></div>
      <div class="card tip-card"><div class="eyebrow">Tip EcoGo</div><div class="tip-title">Separa, limpia y compacta tus materiales.</div><div class="tip-text">Así el recolector trabaja más rápido y se aprovecha mejor cada kilo.</div></div>
    </aside></div>`;
}

/* ---------- Seguimiento de solicitudes (Fig. 5) ---------- */

function filteredRequests() {
  const f = state.filters;
  const q = f.search.trim().toLowerCase();
  return visibleRequests().filter(r => {
    const haystack = [r.code, MATERIALS[r.material].label, r.material, r.address, userById(r.collectorId)?.name || ''].join(' ').toLowerCase();
    return (!q || haystack.includes(q))
      && (f.status === 'todos' || r.status === f.status)
      && (f.material === 'todos' || r.material === f.material)
      && (!f.from || r.date >= f.from)
      && (!f.to || r.date <= f.to);
  });
}

function requestsView(me) {
  const requests = filteredRequests();
  const f = state.filters;
  const adminFilters = me.role === 'admin' ? `
    <select class="filter-select" id="filter-material" aria-label="Filtrar por material"><option value="todos">Todos los materiales</option>${Object.entries(MATERIALS).map(([k, m]) => `<option value="${k}" ${f.material === k ? 'selected' : ''}>${m.label}</option>`).join('')}</select>
    <label class="date-filter">Desde <input type="date" id="filter-from" value="${f.from}" /></label>
    <label class="date-filter">Hasta <input type="date" id="filter-to" value="${f.to}" /></label>` : '';
  return `<section class="card"><div class="search-toolbar"><div class="search-group wrap">
      <input class="search-input" id="request-search" value="${esc(f.search)}" placeholder="Buscar por código, material o dirección..." aria-label="Buscar solicitudes" />
      <select class="filter-select" id="request-status" aria-label="Filtrar por estado"><option value="todos">Todos los estados</option>${STAGES.map(s => `<option value="${s}" ${f.status === s ? 'selected' : ''}>${statusLabel(s)}</option>`).join('')}</select>
      ${adminFilters}
    </div><span class="result-count">${requests.length} solicitud(es)</span></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Solicitud</th><th>Material</th><th>Recojo</th><th>Recolector</th><th>Estado</th><th></th></tr></thead>
    <tbody>${requests.length ? requests.map(requestRow).join('') : `<tr><td colspan="6"><div class="empty"><div class="empty-icon">⌕</div>No encontramos solicitudes con esos filtros.</div></td></tr>`}</tbody></table></div>
  </section>${state.selectedRequest ? requestDetail(state.selectedRequest) : ''}`;
}

function requestRow(r) {
  return `<tr class="${state.selectedRequest === r.code ? 'row-selected' : ''}"><td><span class="code">${r.code}</span><span class="table-secondary">${fmtDateTime(r.createdAt)}</span></td>
    <td><strong>${materialText(r.material)}</strong><span class="table-secondary">${r.kg} kg aprox.</span></td>
    <td><strong>${fmtDate(r.scheduled || r.date)}</strong><span class="table-secondary">${esc(r.address)}</span></td>
    <td>${esc(userById(r.collectorId)?.name || 'Por asignar')}</td>
    <td><span class="status status-${r.status}">${statusLabel(r.status)}</span></td>
    <td><button class="table-action" data-request="${r.code}">Ver detalle →</button></td></tr>`;
}

function requestDetail(code) {
  const r = state.requests.find(item => item.code === code);
  if (!r || !canSee(r)) return '';
  const idx = STAGES.indexOf(r.status);
  const last = r.history[r.history.length - 1];
  return `<section class="card section-space" id="request-detail"><div class="card-header"><div><div class="card-title">Detalle de ${r.code}</div><div class="card-subtitle">Última actualización: ${fmtDateTime(last.at)}</div></div><span class="status status-${r.status}">${statusLabel(r.status)}</span></div>
    <div class="timeline">${STAGES.map((stage, i) => `<div class="timeline-step ${i < idx ? 'done' : ''} ${i === idx ? 'current' : ''}"><div class="timeline-dot">${i < idx ? '-' : i + 1}</div><div class="timeline-label">${statusLabel(stage)}</div></div>`).join('')}</div>
    <div class="detail-grid" style="margin-top:28px"><div class="detail-list">
      <div class="detail-item"><span>Material</span><strong>${materialText(r.material)} - ${r.kg} kg aprox.</strong></div>
      <div class="detail-item"><span>Dirección</span><strong>${esc(r.address)}</strong></div>
      <div class="detail-item"><span>Fecha solicitada</span><strong>${fmtDate(r.date)}</strong></div>
      <div class="detail-item"><span>Fecha programada</span><strong>${fmtDate(r.scheduled)}</strong></div>
      <div class="detail-item"><span>Recolector asignado</span><strong>${esc(userById(r.collectorId)?.name || 'Por asignar')}</strong></div>
      <div class="detail-item"><span>Solicitante</span><strong>${esc(userById(r.requesterId)?.name)}</strong></div>
      ${r.collectedKg !== null ? `<div class="detail-item"><span>Cantidad recogida</span><strong>${fmtKg(r.collectedKg)}</strong></div>` : ''}
    </div>
    <div class="note-box"><div class="eyebrow">Observaciones del ciudadano</div><p>${esc(r.observations) || 'Sin observaciones registradas.'}</p>
      ${r.serviceNotes ? `<div class="eyebrow" style="margin-top:14px">Nota del recolector</div><p>${esc(r.serviceNotes)}</p>` : ''}</div></div>
    <div class="history"><div class="card-title">Historial de cambios</div><ul>${r.history.map(h => `<li><span class="status status-${h.to}">${statusLabel(h.to)}</span><div><strong>${h.from ? `${statusLabel(h.from)} → ${statusLabel(h.to)}` : 'Registro'}</strong><span>${esc(userById(h.byId)?.name)} - ${fmtDateTime(h.at)}${h.note ? ` - ${esc(h.note)}` : ''}</span></div></li>`).join('')}</ul></div>
  </section>`;
}

/* ---------- Actualización del servicio por el recolector (Fig. 7) ---------- */

function collectionView(me) {
  const assigned = visibleRequests();
  const open = assigned.filter(r => r.status !== 'completada').sort((a, b) => (a.scheduled || '').localeCompare(b.scheduled || ''));
  const done = assigned.filter(r => r.status === 'completada');
  return `<section class="card"><div class="card-header"><div><div class="card-title">Servicios por atender</div><div class="card-subtitle">Flujo permitido: Asignada → En camino → Completada.</div></div><span class="status status-en-camino">${open.length} abierto(s)</span></div>
    ${open.length ? open.map(collectionCard).join('') : `<div class="empty"><div class="empty-icon">-</div>No tienes servicios pendientes.</div>`}
  </section>
  <section class="card section-space"><div class="card-header"><div><div class="card-title">Completados</div><div class="card-subtitle">Servicios cerrados con la cantidad real registrada.</div></div></div>
    ${done.length ? `<div class="list">${done.map(r => `<div class="list-row"><div class="list-main"><div class="list-bullet"></div><div><strong>${r.code} - ${MATERIALS[r.material].label}</strong><span>${esc(r.address)}</span></div></div><div class="list-meta"><strong>${fmtKg(r.collectedKg || 0)}</strong><span>${fmtDate(r.scheduled)}</span></div></div>`).join('')}</div>` : `<div class="empty">Aún no completas servicios.</div>`}
  </section>`;
}

function collectionCard(r) {
  const next = NEXT_FOR_COLLECTOR[r.status];
  return `<form class="service-card" data-service-form="${r.code}" novalidate>
    <div class="service-info"><h4><span class="code">${r.code}</span> - ${materialText(r.material)} - ${r.kg} kg aprox.</h4>
      <p>${esc(r.address)}<br />Programado para ${fmtDate(r.scheduled)}${r.observations ? `<br /><em>${esc(r.observations)}</em>` : ''}</p>
      <span class="status status-${r.status}">${statusLabel(r.status)}</span></div>
    <div class="service-fields">
      ${fieldHtml({ name: `estado-${r.code}`, label: 'Estado del servicio', required: true, control: `<select id="estado-${r.code}" data-role="estado"><option value="${r.status}">${statusLabel(r.status)} (actual)</option>${next ? `<option value="${next}">${statusLabel(next)}</option>` : ''}</select>` })}
      ${fieldHtml({ name: `kg-${r.code}`, label: 'Cantidad recogida (kg)', required: false, hint: 'Obligatoria al completar.', control: `<input id="kg-${r.code}" data-role="kg" type="number" min="0" step="0.1" inputmode="decimal" placeholder="Ej. ${r.kg}" />` })}
      ${fieldHtml({ name: `obs-${r.code}`, label: 'Observaciones', span: true, control: `<input id="obs-${r.code}" data-role="obs" type="text" maxlength="600" placeholder="Ej. Material en buen estado" />` })}
      <div class="form-actions span-2"><button type="submit" class="secondary-btn">Guardar estado</button></div>
    </div>
  </form>`;
}

/* ---------- Asignación de recolectores (Fig. 6) ---------- */

function assignmentView() {
  const pending = state.requests.filter(r => r.status === 'pendiente').sort((a, b) => a.date.localeCompare(b.date));
  const collectors = activeCollectors();
  return `<div class="admin-banner"><span style="font-size:22px">✦</span><div><strong>${pending.length} solicitud(es) necesitan asignación</strong><div>Solo se muestran solicitudes pendientes y recolectores activos.</div></div></div>
  <section class="card"><div class="card-header"><div><div class="card-title">Solicitudes pendientes</div><div class="card-subtitle">Elige recolector y fecha programada.</div></div><span class="status status-pendiente">${pending.length} pendiente(s)</span></div>
    ${pending.length ? pending.map(r => `<form class="assignment-card" data-assign-form="${r.code}" novalidate><div><h4><span class="code">${r.code}</span> - ${materialText(r.material)} - ${r.kg} kg</h4><p>${esc(r.address)}<br />Fecha solicitada: ${fmtDate(r.date)} - ${esc(userById(r.requesterId)?.name)}</p></div>
      <div class="assignment-controls"><div class="inline-field"><select data-role="collector" aria-label="Recolector para ${r.code}"><option value="">Recolector activo...</option>${collectors.map(c => `<option value="${c.id}">${esc(c.name)} - ${esc(c.zone || 'Sin zona')}</option>`).join('')}</select><small class="field-error"></small></div>
      <div class="inline-field"><input type="date" data-role="scheduled" value="${r.date < isoDay(0) ? isoDay(0) : r.date}" min="${isoDay(0)}" aria-label="Fecha programada para ${r.code}" /><small class="field-error"></small></div>
      <button class="primary-btn" type="submit">Asignar</button></div></form>`).join('') : `<div class="empty"><div class="empty-icon">-</div>Todo está asignado. Buen trabajo, equipo.</div>`}
  </section>
  <section class="card section-space"><div class="card-header"><div><div class="card-title">Recolectores</div><div class="card-subtitle">Carga de trabajo actual.</div></div><button class="text-link" data-nav="users">Gestionar equipo →</button></div>
    <div class="content-grid grid-3">${state.users.filter(u => u.role === 'recolector').map(c => { const load = state.requests.filter(r => r.collectorId === c.id && r.status !== 'completada').length; return `<div class="mini-card"><div style="display:flex;align-items:center;gap:9px"><div class="avatar">${initials(c.name)}</div><div><strong>${esc(c.name)}</strong><div class="muted-small">${esc(c.zone || 'Sin zona asignada')}</div></div></div><div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center"><span class="status ${c.active ? 'status-completada' : 'status-cancelada'}">${c.active ? 'Activo' : 'Inactivo'}</span><span class="muted-small">${load} servicio(s) abiertos</span></div></div>`; }).join('')}</div>
  </section>`;
}

/* ---------- UbicacionesComponent (RF-12) ---------- */

function locationsView() {
  const groups = {};
  visibleRequests().forEach(r => { (groups[district(r.address)] ||= []).push(r); });
  const names = Object.keys(groups).sort((a, b) => a.localeCompare(b, 'es'));
  if (!names.length) return `<section class="card"><div class="empty"><div class="empty-icon">⌖</div>No hay direcciones registradas.</div></section>`;
  return `<div class="admin-banner"><span style="font-size:22px">⌖</span><div><strong>${names.length} distrito(s) con servicios</strong><div>Las direcciones se agrupan por distrito. La geolocalización en mapa queda fuera del alcance inicial.</div></div></div>
  <div class="content-grid grid-2">${names.map(name => { const items = groups[name]; const active = items.filter(r => r.status !== 'completada').length; return `<section class="card"><div class="card-header"><div><div class="card-title">${esc(name)}</div><div class="card-subtitle">${items.length} solicitud(es) - ${active} activa(s)</div></div><span class="stat-icon" style="position:static">⌖</span></div>
    <div class="list">${items.map(r => `<div class="list-row"><div class="list-main"><div class="list-bullet"></div><div><strong>${esc(r.address)}</strong><span>${r.code} - ${MATERIALS[r.material].label}${r.collectorId ? ` - ${esc(userById(r.collectorId).name)}` : ''}</span></div></div><div class="list-meta"><span class="status status-${r.status}">${statusLabel(r.status)}</span></div></div>`).join('')}</div></section>`; }).join('')}</div>`;
}

/* ---------- ReportesComponent (RF-11) ---------- */

function reportsView() {
  const all = state.requests;
  const done = all.filter(r => r.status === 'completada');
  const totals = Object.fromEntries(Object.keys(MATERIALS).map(k => [k, done.filter(r => r.material === k).reduce((s, r) => s + (r.collectedKg || 0), 0)]));
  const counts = Object.fromEntries(Object.keys(MATERIALS).map(k => [k, all.filter(r => r.material === k).length]));
  const totalKg = Object.values(totals).reduce((s, v) => s + v, 0);
  const max = Math.max(1, ...Object.values(totals));
  const districts = new Set(all.map(r => district(r.address))).size;
  const byStatus = STAGES.map(s => [s, all.filter(r => r.status === s).length]);
  const colors = { pendiente: 'var(--warning)', asignada: 'var(--info)', 'en-camino': '#9273bd', completada: 'var(--forest-700)' };
  return `<div class="content-grid grid-4">
    ${statCard('Total recuperado', fmtKg(totalKg), 'Suma de cantidades reales', '-')}
    ${statCard('Servicios completados', done.length, `de ${all.length} solicitudes`, '-')}
    ${statCard('Promedio por servicio', fmtKg(done.length ? totalKg / done.length : 0), 'Kg por servicio completado', '-')}
    ${statCard('Distritos atendidos', districts, 'Según direcciones registradas', '⌖')}
  </div>
  <section class="content-grid grid-2 section-space">
    <div class="card"><div class="card-header"><div><div class="card-title">Kg recuperados por material</div><div class="card-subtitle">Solo servicios completados.</div></div></div>
      <div class="chart-bars">${Object.entries(totals).map(([k, v]) => `<div class="bar-col"><div class="bar-value">${fmtKg(v)}</div><div class="bar" style="height:${Math.round((v / max) * 135)}px"></div><div class="bar-label">${MATERIALS[k].label} - ${counts[k]} sol.</div></div>`).join('')}</div></div>
    <div class="card"><div class="card-header"><div><div class="card-title">Solicitudes por estado</div><div class="card-subtitle">Distribución actual.</div></div></div>
      <div class="list">${byStatus.map(([s, n]) => `<div class="list-row"><div class="list-main"><div class="list-bullet" style="background:${colors[s]}"></div><div><strong>${statusLabel(s)}</strong></div></div><div class="list-meta"><strong>${n}</strong><span>${all.length ? Math.round((n / all.length) * 100) : 0}%</span></div></div>`).join('')}</div></div>
  </section>`;
}

/* ---------- UsuariosComponent (US-10) ---------- */

function usersView(me) {
  const form = state.showUserForm ? `<section class="card" style="margin-bottom:18px"><div class="card-header"><div><div class="card-title">Nuevo usuario</div><div class="card-subtitle">El administrador asigna el rol autorizado.</div></div></div>
    <form class="form-grid" id="user-form" novalidate>
      ${fieldHtml({ name: 'name', label: 'Nombre completo', required: true, control: `<input id="name" type="text" maxlength="120" />` })}
      ${fieldHtml({ name: 'email', label: 'Correo electrónico', required: true, control: `<input id="email" type="email" maxlength="160" />` })}
      ${fieldHtml({ name: 'password', label: 'Contraseña inicial', required: true, hint: 'Mínimo 8 caracteres, con letras y números.', control: `<input id="password" type="password" autocomplete="new-password" />` })}
      ${fieldHtml({ name: 'role', label: 'Rol', required: true, control: `<select id="role"><option value="">Selecciona un rol</option>${Object.entries(ROLE_LABEL).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>` })}
      ${fieldHtml({ name: 'zone', label: 'Zona (recolectores)', span: true, control: `<input id="zone" type="text" maxlength="80" placeholder="Ej. Lince - Jesús María" />` })}
      <div class="form-actions span-2"><button type="button" class="ghost-btn" data-action="toggle-user-form">Cancelar</button><button type="submit" class="primary-btn" disabled>Crear usuario</button></div>
    </form></section>` : '';
  return `${form}<section class="card"><div class="search-toolbar"><div><div class="card-title">Directorio de usuarios</div><div class="card-subtitle">${state.users.length} cuentas - ${state.users.filter(u => u.active).length} activas.</div></div></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Usuario</th><th>Rol</th><th>Registro</th><th>Estado</th><th></th></tr></thead><tbody>
    ${state.users.map(u => `<tr><td><div style="display:flex;align-items:center;gap:10px"><div class="avatar" style="width:31px;height:31px;border-radius:9px;font-size:10px">${initials(u.name)}</div><div><strong>${esc(u.name)}</strong><span class="table-secondary">${esc(u.email)}</span></div></div></td>
      <td><span style="font-size:12px;font-weight:750">${ROLE_LABEL[u.role]}</span></td><td><span style="font-size:12px">${fmtDate(u.joined)}</span></td>
      <td><span class="status ${u.active ? 'status-completada' : 'status-cancelada'}">${u.active ? 'Activo' : 'Inactivo'}</span></td>
      <td>${u.id === me.id ? '<span class="muted-small">Tu cuenta</span>' : `<button class="table-action" data-toggle-user="${u.id}">${u.active ? 'Desactivar' : 'Activar'}</button>`}</td></tr>`).join('')}
    </tbody></table></div></section>`;
}

/* ---------- render y eventos ---------- */

function render() {
  if (!state.authenticated) app.innerHTML = state.screen === 'register' ? registerScreen() : loginScreen();
  else app.innerHTML = shell();
  bindEvents();
}

function login(user) {
  state.authenticated = true;
  state.userId = user.id;
  state.loginError = '';
  state.view = 'dashboard';
  state.selectedRequest = null;
  state.lastCreated = null;
  state.showUserForm = false;
  state.filters = { search: '', status: 'todos', material: 'todos', from: '', to: '' };
  render();
  showToast('Sesión iniciada', `Bienvenido(a), ${user.name}. Panel de ${ROLE_LABEL[user.role].toLowerCase()}.`);
}

function bindEvents() {
  // Pantallas públicas
  document.querySelectorAll('[data-screen]').forEach(b => b.addEventListener('click', () => { state.screen = b.dataset.screen; state.loginError = ''; render(); }));
  document.querySelectorAll('[data-demo-email]').forEach(b => b.addEventListener('click', () => { state.loginEmail = b.dataset.demoEmail; state.loginError = ''; render(); const pwd = document.querySelector('#login-password'); pwd.value = PASSWORD_DEMO; pwd.dispatchEvent(new Event('input')); }));
  document.querySelector('.password-toggle')?.addEventListener('click', e => { const input = document.querySelector('#login-password'); input.type = input.type === 'password' ? 'text' : 'password'; e.currentTarget.textContent = input.type === 'password' ? '◉' : '◌'; e.currentTarget.setAttribute('aria-label', input.type === 'password' ? 'Mostrar contraseña' : 'Ocultar contraseña'); });

  const loginForm = document.querySelector('#login-form');
  if (loginForm) liveValidate(loginForm, v => {
    const e = {};
    if (!v['login-email']) e['login-email'] = 'Ingresa tu correo.'; else if (!EMAIL_RULE.test(v['login-email'])) e['login-email'] = 'Ingresa un correo válido.';
    if (!document.querySelector('#login-password').value) e['login-password'] = 'Ingresa tu contraseña.';
    return e;
  }, () => {
    const email = document.querySelector('#login-email').value.trim().toLowerCase();
    const password = document.querySelector('#login-password').value;
    const user = state.users.find(u => u.email.toLowerCase() === email && u.password === password);
    state.loginEmail = email;
    if (!user) { state.loginError = 'Correo o contraseña incorrectos.'; render(); return; }
    if (!user.active) { state.loginError = 'Tu cuenta está desactivada. Comunícate con el administrador.'; render(); return; }
    login(user);
  });

  const registerForm = document.querySelector('#register-form');
  if (registerForm) liveValidate(registerForm, v => validateAccount(v), v => {
    state.users.push({ id: Math.max(...state.users.map(u => u.id)) + 1, name: v.name, email: v.email.toLowerCase(), password: v.password, role: 'ciudadano', active: true, joined: isoDay(0) });
    state.screen = 'login';
    state.loginEmail = v.email.toLowerCase();
    render();
    showToast('Cuenta creada', 'Ya puedes iniciar sesión con tu correo y contraseña.');
  });

  if (!state.authenticated) return;

  // Layout
  document.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => go(b.dataset.nav)));
  document.querySelector('[data-logout]')?.addEventListener('click', () => { state.authenticated = false; state.userId = null; state.screen = 'login'; render(); showToast('Sesión cerrada', 'Vuelve cuando quieras.'); });
  document.querySelector('[data-mobile-menu]')?.addEventListener('click', () => document.querySelector('#sidebar')?.classList.toggle('open'));
  document.querySelector('#role-switcher')?.addEventListener('change', e => { const demo = state.users.find(u => u.role === e.target.value && u.active); if (demo) login(demo); });

  // Seguimiento: buscador y filtros
  document.querySelector('#request-search')?.addEventListener('input', e => { state.filters.search = e.target.value; render(); const input = document.querySelector('#request-search'); input.focus(); input.setSelectionRange(input.value.length, input.value.length); });
  document.querySelector('#request-status')?.addEventListener('change', e => { state.filters.status = e.target.value; render(); });
  document.querySelector('#filter-material')?.addEventListener('change', e => { state.filters.material = e.target.value; render(); });
  document.querySelector('#filter-from')?.addEventListener('change', e => { state.filters.from = e.target.value; render(); });
  document.querySelector('#filter-to')?.addEventListener('change', e => { state.filters.to = e.target.value; render(); });
  document.querySelectorAll('[data-request]').forEach(b => b.addEventListener('click', () => {
    state.selectedRequest = b.dataset.request;
    if (b.dataset.goto) state.view = b.dataset.goto;
    render();
    document.querySelector('#request-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));

  // Registro de solicitud
  const requestForm = document.querySelector('#request-form');
  if (requestForm) liveValidate(requestForm, validateRequest, v => {
    const request = addRequest({ requesterId: currentUser().id, material: v.material, kg: Number(v.quantity), address: v.address, date: v.date, observations: v.observations });
    state.lastCreated = request.code;
    render();
    showToast('Solicitud registrada', `Tu código de confirmación es ${request.code}. Estado: Pendiente.`);
  });

  // Actualización de servicio (recolector)
  document.querySelectorAll('[data-service-form]').forEach(form => {
    const code = form.dataset.serviceForm;
    const request = state.requests.find(r => r.code === code);
    const validator = v => {
      const e = {};
      const estado = v[`estado-${code}`];
      const kgRaw = v[`kg-${code}`];
      if (kgRaw !== '' && (!Number.isFinite(Number(kgRaw)) || Number(kgRaw) < 0)) e[`kg-${code}`] = 'La cantidad no puede ser negativa.';
      if (estado === 'completada' && kgRaw === '') e[`kg-${code}`] = 'Registra la cantidad recogida para completar.';
      return e;
    };
    // Al elegir «Completada» se pide de inmediato la cantidad recogida.
    form.querySelector('[data-role="estado"]').addEventListener('change', () => { form.querySelector('[data-role="kg"]').dataset.touched = 'true'; });
    liveValidate(form, validator, v => {
      const estado = v[`estado-${code}`];
      if (estado === request.status) { showToast('Sin cambios', 'Selecciona el siguiente estado para actualizar el servicio.', 'warning'); return; }
      if (NEXT_FOR_COLLECTOR[request.status] !== estado) { showToast('Transición no permitida', 'No se pueden saltar estados.', 'error'); return; }
      const kg = v[`kg-${code}`] === '' ? null : Number(v[`kg-${code}`]);
      advanceRequest(request, estado, { collectedKg: estado === 'completada' ? kg : null, note: v[`obs-${code}`] });
      render();
      showToast('Estado actualizado', `${code} ahora está ${statusLabel(estado).toLowerCase()}. El ciudadano ya ve el cambio.`);
    });
  });

  // Asignación (administrador)
  document.querySelectorAll('[data-assign-form]').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    const code = form.dataset.assignForm;
    const collectorSelect = form.querySelector('[data-role="collector"]');
    const dateInput = form.querySelector('[data-role="scheduled"]');
    const errors = [[collectorSelect, collectorSelect.value ? '' : 'Selecciona un recolector.'], [dateInput, !dateInput.value ? 'Selecciona una fecha.' : dateInput.value < isoDay(0) ? 'No puede ser anterior a hoy.' : '']];
    errors.forEach(([el, msg]) => { el.closest('.inline-field').classList.toggle('has-error', Boolean(msg)); el.nextElementSibling.textContent = msg; el.setAttribute('aria-invalid', msg ? 'true' : 'false'); });
    if (errors.some(([, msg]) => msg)) return;
    const request = state.requests.find(r => r.code === code);
    const collector = userById(Number(collectorSelect.value));
    if (request.status !== 'pendiente' || !collector?.active) { showToast('No se pudo asignar', 'La solicitud ya no está disponible o el recolector no está activo.', 'error'); render(); return; }
    assignRequest(request, collector.id, dateInput.value, currentUser().id);
    render();
    showToast('Servicio asignado', `${code} fue asignada a ${collector.name} para el ${fmtDate(dateInput.value)}.`);
  }));

  // Usuarios (administrador)
  document.querySelectorAll('[data-action="toggle-user-form"]').forEach(b => b.addEventListener('click', () => { state.showUserForm = !state.showUserForm; render(); }));
  const userForm = document.querySelector('#user-form');
  if (userForm) liveValidate(userForm, v => validateAccount(v, { withRole: true }), v => {
    state.users.push({ id: Math.max(...state.users.map(u => u.id)) + 1, name: v.name, email: v.email.toLowerCase(), password: v.password, role: v.role, active: true, joined: isoDay(0), zone: v.role === 'recolector' ? (v.zone || 'Sin zona asignada') : undefined });
    state.showUserForm = false;
    render();
    showToast('Usuario creado', `${v.name} ya puede iniciar sesión como ${ROLE_LABEL[v.role].toLowerCase()}.`);
  });
  document.querySelectorAll('[data-toggle-user]').forEach(b => b.addEventListener('click', () => {
    const user = userById(Number(b.dataset.toggleUser));
    if (!user || user.id === currentUser().id) return;
    const openServices = state.requests.filter(r => r.collectorId === user.id && r.status !== 'completada').length;
    user.active = !user.active;
    render();
    showToast(user.active ? 'Cuenta activada' : 'Cuenta desactivada', user.active ? `${user.name} puede volver a ingresar.` : `${user.name} ya no podrá ingresar${openServices ? `; tiene ${openServices} servicio(s) abiertos por reasignar` : ''}.`, user.active ? 'success' : 'warning');
  }));
}

render();
