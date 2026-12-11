// Plan 3 — Rentrée 2024 (7 s) : entrée en spé, dix chats l'encouragent, l'un joue de la batterie.
(function (SX) {
  SX.defineScene({ id: 'rentree24', order: 3, duration: 7, draw(g, t, api) { SX.rentree(g, t, api, 2024); SX.fade(g, t, this.duration); } });
})(globalThis.SX);
