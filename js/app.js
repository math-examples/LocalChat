/* js/app.js
 * Entry point: set the language, then start the UI.
 */
(() => {
  'use strict';

  const { i18n, ui } = window.LocalChat;

  function start() {
    i18n.init();   // saved choice, or browser language on first visit
    i18n.apply();  // fill in all text for the chosen language
    ui.init();     // wire up buttons and screens
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
