/* Pied de page JawlaDev (brique lib/basdepage, copiée telle quelle dans assets/basdepage.js) + bouton Installer (lib/boutoninstaller).
   Configuration unique pour toutes les pages de Domino. La version ci-dessous DOIT toujours être égale à version.json (tests/version.test.js). */
(function () {
  var VERSION = '2026.12.19.1';
  var CR = { fr: '© 2026 JawlaDev — Tous droits réservés', en: '© 2026 JawlaDev — All rights reserved', ar: '© 2026 JawlaDev — جميع الحقوق محفوظة' };
  function go() {
    var lang = window.LANG ? window.LANG() : 'fr';
    BasDePage.monter({
      nom: 'Domino',
      version: VERSION,
      versionLien: 'nouveautes.html',
      comparer: { urlSite: 'version.json' },     // ✓ à jour · ⚠ à déployer · ? illisible
      copyright: CR[lang] || CR.fr,
      copyrightLien: { texte: 'JawlaDev', href: 'https://jawladev.com/' },
      liens: [{ label: 'Confidentialité', href: 'confidentialite.html' }, { label: 'Conditions', href: 'conditions.html' }],
      actualiser: function () { location.reload(); },
      langues: [['fr', 'Français'], ['ar', 'العربية'], ['en', 'English']],
      langue: lang,
      surLangue: function (c) {
        if (window.setLang) window.setLang(c);
        BasDePage.maj({ copyright: CR[c] || CR.fr });
        if (window.BoutonInstaller) BoutonInstaller.maj({ langue: c });
      },
      theme: 'dark',
      cle: 'dom',
      t: function (x) { return window.tr ? window.tr(x) : x; }
    });
    // Règle JawlaDev : application non installée = pastille « Installer » (avec l'icône de l'application) toujours visible, sans croix ; installée (standalone) = disparaît.
    if (window.BoutonInstaller) BoutonInstaller.monter({ cible: '#ibar', icone: 'icon-192.png', nom: 'Domino', langue: lang, serviceWorker: 'sw.js' });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
