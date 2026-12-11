// Plan 2 bis — La chambre en Math Sup (5 s) : déjà le bureau, quelques livres et quelques fiches au mur.
(function (SX) {
  SX.defineScene({ id: 'chambreSup', order: 2.5, duration: 5, draw(g, t, api) { SX.chambre(g, t, api, 'sup'); SX.fade(g, t, this.duration); } });
})(globalThis.SX);
