/**
 * LAB QUEST 2.5D — Browser Entry Point
 */

import { mountLabQuestApp } from './app.js';

function boot() {
  const rootEl = document.getElementById('app');
  if (!rootEl) return;
  mountLabQuestApp(rootEl);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
