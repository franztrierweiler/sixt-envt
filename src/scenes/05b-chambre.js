// Plan 5 bis — La chambre (6 s) : en sup et en spé, Sixtine travaille dur à son bureau, tard dans la nuit.
(function (SX) {
  SX.defineScene({ id: 'chambre', order: 5.5, duration: 6, draw(g, t, api) { SX.chambre(g, t, api, 'spe'); SX.fade(g, t, this.duration); } });
})(globalThis.SX);
