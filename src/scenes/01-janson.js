// Plan 1 — Rentrée 2023 (7 s) : Sixtine, encore timide, entre en sup à Janson-de-Sailly avec ses deux chattes.
(function (SX) {
  SX.defineScene({
    id: 'janson', order: 1, duration: 7,
    draw(g, t, api) {
      SX.janson(g, t, api, { year: 2023, conf: 0.15 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
