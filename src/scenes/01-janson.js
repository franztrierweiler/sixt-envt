// Plan 1 — Rentrée 2023 (10 s) : Sixtine, encore timide, sort du RER Avenue Henri-Martin et entre en sup à Janson-de-Sailly.
(function (SX) {
  SX.defineScene({
    id: 'janson', order: 1, duration: 18,
    draw(g, t, api) {
      SX.janson(g, t, api, { year: 2023, conf: 0.15, rer: true, fin: this.duration, voitureT0: 10.1 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
