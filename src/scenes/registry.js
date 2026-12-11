// Registre des plans : chaque fichier de src/scenes/ appelle SX.defineScene ; SX.scenes reste trié par `order`.
globalThis.SX = globalThis.SX || {};
(function (SX) {
  SX.scenes = [];
  SX.defineScene = (scene) => {
    SX.scenes.push(scene);
    SX.scenes.sort((a, b) => a.order - b.order);
    return scene;
  };
})(globalThis.SX);
