// Plan 8 a — La chambre en 5/2 (6 s) : encore plus de livres, des post-it partout ; les saisons défilent à la fenêtre.
(function (SX) {
  SX.defineScene({ id: 'chambre52', order: 8.2, duration: 6, draw(g, t, api) { SX.chambre(g, t, api, '52'); SX.fade(g, t, this.duration); } });
})(globalThis.SX);
