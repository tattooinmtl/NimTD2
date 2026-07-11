(function () {
  const TILES = { GRASS: 0, PATH: 1, BLOCK: 2, START: 3, END: 4 };
  const clone = value => JSON.parse(JSON.stringify(value));

  // The old hand-written segment list clamped at the grid edges and doubled back over
  // itself, producing a path that touched and overlapped. Delegate to the seeded
  // generator instead — same map every time, but guaranteed coherent.
  function createNormalMap() {
    return window.NimTD.mapGen.generateMap('NIMTD-CLASSIC', { width: 42, height: 30, name: 'Normal Game' });
  }

  const gameValues = {
    tileSize: 48, waves: 50, enemiesPerWave: 6, enemiesPerWaveGrowth: 1.4,
    startingGold: 500, startingLives: 25, baseSpawnDelay: 45, minimumSpawnDelay: 10,
    spawnDelayReduction: 0.65, roundGoldBase: 25, roundGoldGrowth: 5,
    speedBase: 1, speedGrowth: 0.025
  };
  window.NimTD = { ...(window.NimTD || {}), TILES, clone, createNormalMap, gameValues };
})();
