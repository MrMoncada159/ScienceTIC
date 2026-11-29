/**
 * LAB QUEST 2.5D — Reusable Pure UI Components
 * Capa: Presentación / Componentes Reutilizables (Objetivo 4)
 */

import { APP_META, ROUTES } from '../config/defaults.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Renderiza una insignia de evidencia o de fase.
 * @param {'confirmedPublic'|'proposed'|'pendingVerify'|'phase1Ready'|'phase3Planned'|'phase4Planned'|'phase5Planned'} type
 * @param {object} dict
 */
export function renderBadge(type, dict) {
  const label = dict.badges[type] || type;
  const classMap = {
    confirmedPublic: 'badge badge-confirmed',
    proposed: 'badge badge-proposed',
    pendingVerify: 'badge badge-verify',
    phase1Ready: 'badge badge-phase-active badge-phase-tag',
    phase2Ready: 'badge badge-phase-active badge-phase-tag',
    phase3Ready: 'badge badge-phase-active badge-phase-tag',
    phase4Ready: 'badge badge-phase-active badge-phase-tag',
    phase5Ready: 'badge badge-phase-active badge-phase-tag',
    phase3Planned: 'badge badge-phase-active badge-phase-tag',
    phase4Planned: 'badge badge-phase-active badge-phase-tag',
    phase5Planned: 'badge badge-phase-active badge-phase-tag',
    phase10Planned: 'badge badge-phase-pending badge-phase-tag',
    phase12Planned: 'badge badge-phase-pending badge-phase-tag',
    phase12Ready: 'badge badge-phase-active badge-phase-tag',
    workingVectorAsset: 'badge badge-proposed',
    verified: 'badge badge-phase-active',
    calculated: 'badge badge-confirmed',
    didactic_approximation: 'badge badge-phase-pending',
    pending_review: 'badge badge-verify',
    unknown: 'badge badge-proposed',
    not_applicable: 'badge badge-proposed'
  };
  const cls = classMap[type] || 'badge badge-proposed';
  return `<span class="${cls}">${escapeHtml(label)}</span>`;
}

/**
 * Renderiza la cabecera principal (HUD Arcade).
 */
export function renderHeader(state, dict) {
  const qualityMap = {
    high: 'HIGH',
    medium: 'MED',
    low: 'LOW'
  };
  const authUser = state.auth?.user || null;
  const authControlsHtml = authUser
    ? `
      <span class="badge badge-confirmed" id="header-user-badge" title="Usuario: ${escapeHtml(authUser.username || authUser.nombre || '')}" style="display:inline-flex; align-items:center; gap:0.25rem;">
        👤 ${escapeHtml(authUser.nombre)} (${escapeHtml(String(authUser.rol || 'estudiante').toUpperCase())})
      </span>
      <button
        type="button"
        class="btn btn-arcade"
        id="btn-auth-logout"
        data-action="auth-logout"
        style="min-height:44px; padding:0.25rem 0.7rem; font-size:0.75rem; font-weight:800;"
        title="Cerrar sesión activa"
      >
        🚪 Salir
      </button>
    `
    : `
      <button
        type="button"
        class="btn btn-primary"
        id="btn-open-auth-modal"
        data-action="open-auth-modal"
        data-tab="login"
        style="min-height:44px; padding:0.25rem 0.75rem; font-size:0.75rem; font-weight:900;"
        title="Inicia sesión o regístrate para guardar tus experimentos y bitácora"
      >
        🔐 Iniciar Sesión / Registro
      </button>
    `;

  return `
    <header class="app-header" role="banner">
      <a href="#main-content" class="skip-link">${escapeHtml(dict.skipToContent || 'Saltar al contenido principal')}</a>
      <div class="header-inner">
        <div class="brand-group">
          <div class="brand-emblem" aria-hidden="true" style="padding:2px; overflow:hidden;">
            <img src="./assets/images/branding/logo_symbol_matraz_atom.svg" alt="" width="36" height="36" style="display:block; width:100%; height:100%; object-fit:contain;" />
          </div>
          <div class="brand-titles">
            <h1 class="brand-title arcade-glitch-title" id="app-brand-title">${escapeHtml(state.settings.gameTitle)}</h1>
            <span class="brand-subtitle">${escapeHtml(dict.appSubtitle)}</span>
          </div>
        </div>
        <div class="hud-telemetry" aria-label="Estado del sistema" style="display:flex; flex-wrap:wrap; align-items:center; gap:0.4rem;">
          <span class="stage-pill">${escapeHtml(dict.hudQualityLabel)}: ${qualityMap[state.settings.visualQuality] || 'HIGH'}</span>
          <span class="stage-pill">${escapeHtml(dict.hudLangLabel)}: ${escapeHtml(state.settings.language.toUpperCase())}</span>
          ${authControlsHtml}
        </div>
      </div>
    </header>
  `;
}

/**
 * Renderiza la barra de navegación principal con soporte accesible y atajos.
 */
export function renderNavigation(state, dict) {
  const itemsHtml = ROUTES.map((route) => {
    const isCurrent = state.currentRoute === route.id;
    const label = dict.nav[route.id] || route.id;

    return `
      <li>
        <button
          type="button"
          class="nav-btn"
          data-nav-route="${route.id}"
          aria-current="${isCurrent ? 'page' : 'false'}"
          title="${escapeHtml(label)} (${route.shortcut})"
        >
          <span class="nav-btn-label">
            <img src="./assets/icons/ui/icon_nav_${escapeHtml(route.id)}.svg" alt="" width="18" height="18" aria-hidden="true" style="width:18px; height:18px; flex-shrink:0;" />
            <span>${escapeHtml(label)}</span>
          </span>
        </button>
      </li>
    `;
  }).join('');

  return `
    <nav class="app-nav" aria-label="Navegación principal">
      <ul class="nav-list">
        ${itemsHtml}
      </ul>
    </nav>
  `;
}

/**
 * Renderiza el banner de error comprensible cuando existe un error activo.
 */
export function renderErrorBanner(state, dict) {
  if (!state.activeError) {
    return `<section id="error-banner" class="error-banner" role="alert" aria-live="assertive" hidden></section>`;
  }

  return `
    <section id="error-banner" class="error-banner" role="alert" aria-live="assertive">
      <div>
        <strong>[${escapeHtml(dict.errors.bannerTitle)} · ${escapeHtml(state.activeError.code)}]</strong>
        <p>${escapeHtml(state.activeError.message)}</p>
        ${state.activeError.detail ? `<small>${escapeHtml(state.activeError.detail)}</small>` : ''}
      </div>
      <button type="button" class="btn btn-danger" data-action="dismiss-error">
        ${escapeHtml(dict.errors.dismissBtn)}
      </button>
    </section>
  `;
}

/**
 * Renderiza el pie de página con versión, fase y trazabilidad.
 */
export function renderFooter(state, dict) {
  return `
    <footer class="app-footer" role="contentinfo">
      <div class="footer-inner">
        <span style="display:inline-flex; align-items:center; gap:0.5rem;">
          <img src="./assets/images/branding/logo_sciencetic_dark_mode.svg" alt="" height="24" style="height:24px; width:auto; border-radius:3px;" />
          <span><strong>${escapeHtml(state.settings.gameTitle)}</strong> · v${escapeHtml(APP_META.version)} · ${escapeHtml(APP_META.aestheticName)}</span>
        </span>
        <span>Rutas visitadas en sesión: <strong id="nav-counter">${state.navigationCount}</strong></span>
      </div>
    </footer>
  `;
}
