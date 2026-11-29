/**
 * ScienceTIC — Service Worker (Fase 14: Modo Offline & PWA)
 * Precachea los archivos estáticos de la aplicación para permitir ejecución offline autónoma.
 */

const CACHE_NAME = 'sciencetic-cache-v16';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './styles/tokens.css',
  './styles/base.css',
  './styles/layout.css',
  './styles/components.css',
  './src/main.js',
  './src/app.js',
  './src/api/client.js',
  './src/pedagogy/pedagogyData.js',
  './src/config/defaults.js',
  './src/i18n/messages.js',
  './src/persistence/storage.js',
  './src/errors/errorBoundary.js',
  './src/state/labModel.js',
  './src/state/store.js',
  './src/state/virtualClock.js',
  './src/visuals/stage25d.js',
  './src/visuals/inkArt.js',
  './src/visuals/reactionVisuals.js',
  './src/visuals/labCanvasRenderer.js',
  './src/visuals/gameFeel.js',
  './src/chemistry/index.js',
  './src/chemistry/catalogSchema.js',
  './src/chemistry/catalogData.js',
  './src/chemistry/catalogService.js',
  './src/chemistry/elementsData.js',
  './src/chemistry/guidedExperimentsData.js',
  './src/chemistry/masterCatalogData.js',
  './src/chemistry/synthesizerEngine.js',
  './src/chemistry/formulaUtils.js',
  './src/chemistry/reactionSchema.js',
  './src/chemistry/reactionData.js',
  './src/chemistry/reactionEngine.js',
  './src/chemistry/unitSystem.js',
  './src/chemistry/temperatureModel.js',
  './src/chemistry/phEngine.js',
  './src/chemistry/indicatorData.js',
  './src/chemistry/solubilityEngine.js',
  './src/chemistry/flameEmissionData.js',
  './src/chemistry/gasTestingData.js',
  './src/chemistry/vesselPhysics.js',
  './src/lab/index.js',
  './src/lab/beakerRestore.js',
  './src/lab/instrumentRegistry.js',
  './src/lab/soundEffects.js',
  './src/plugins/index.js',
  './src/plugins/pluginManager.js',
  './src/plugins/equationBalancerPlugin.js',
  './src/plugins/equationBalancerToolPlugin.js',
  './src/plugins/periodicTablePlugin.js',
  './src/plugins/titrationPlugin.js',
  './src/plugins/saltAnalysisPlugin.js',
  './src/plugins/pedagogicalModulePlugin.js',
  './src/plugins/diagnosticPlugin.js',
  './src/tools/index.js',
  './src/tools/periodicTableData.js',
  './src/tools/equationSolver.js',
  './src/tools/titrationEngine.js',
  './src/tools/saltAnalysisEngine.js',
  './src/storage/index.js',
  './src/storage/experimentSchema.js',
  './src/storage/experimentStorage.js',
  './src/storage/preferencesStorage.js',
  './src/ui/components.js',
  './src/ui/modals.js',
  './src/ui/views.js',
  './src/ui/juice.js',
  './ela/Gemini_Generated_Image_n7kf30n7kf30n7kf.jpg',
  // 25 Iconos PWA y UI (ESPECIFICACION_ASSETS_MULTIMEDIA_SCIENCETIC.docx)
  './assets/icons/pwa/favicon.ico',
  './assets/icons/pwa/favicon.svg',
  './assets/icons/pwa/icon-64x64.png',
  './assets/icons/pwa/icon-192x192.png',
  './assets/icons/pwa/icon-512x512.png',
  './assets/icons/pwa/icon-maskable-192.png',
  './assets/icons/pwa/icon-maskable-512.png',
  './assets/icons/pwa/apple-touch-icon.png',
  './assets/icons/ui/icon_nav_home.svg',
  './assets/icons/ui/icon_nav_lab.svg',
  './assets/icons/ui/icon_nav_catalog.svg',
  './assets/icons/ui/icon_nav_tools.svg',
  './assets/icons/ui/icon_nav_saved.svg',
  './assets/icons/ui/icon_nav_help.svg',
  './assets/icons/ui/icon_nav_settings.svg',
  './assets/icons/ui/icon_periodic_modal.svg',
  './assets/icons/ui/icon_synthesizer_modal.svg',
  './assets/icons/ui/icon_guided_modal.svg',
  './assets/icons/ui/icon_thermostat_dial.svg',
  './assets/icons/ui/icon_virtual_clock.svg',
  './assets/icons/ui/icon_audio_active.svg',
  './assets/icons/ui/icon_audio_muted.svg',
  './assets/icons/ui/icon_trash_empty.svg',
  './assets/icons/ui/icon_restore_sparkle.svg',
  './assets/icons/ui/icon_status_check.svg',
  // 8 Sonidos Esenciales de Laboratorio
  './assets/audio/sfx_reactions/liquid_pour_beaker.mp3',
  './assets/audio/sfx_reactions/solid_drop_powder.mp3',
  './assets/audio/sfx_reactions/bubble_fizz_gentle.mp3',
  './assets/audio/sfx_reactions/chemical_explosion_blast.mp3',
  './assets/audio/sfx_reactions/glass_clink_soft.mp3',
  './assets/audio/sfx_reactions/beaker_restore_chime.mp3',
  './assets/audio/sfx_ui/ui_button_click_arcade.mp3',
  './assets/audio/sfx_tools/synth_compound_created.mp3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (!url.protocol.startsWith('http')) return;
  if (url.pathname.startsWith('/api/') || (url.port && url.port !== self.location.port)) return;

  const isLocalDev = url.hostname === 'localhost' || url.hostname === '127.0.0.1';

  if (isLocalDev) {
    event.respondWith(
      fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkResponse;
      }).catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Offline: Recurso no disponible en caché.', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // En segundo plano revalidar caché si hay red
        fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
        }).catch(() => {
          // Ejecución offline normal
        });
        return cachedResponse;
      }

      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        const clone = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return networkResponse;
      }).catch(() => {
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('Offline: Recurso no disponible en caché.', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      });
    })
  );
});
