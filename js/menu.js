(function () {
  const api = window.electronAPI?.maps, gen = window.NimTD.mapGen;
  const $ = id => document.getElementById(id), status = $('menu-status');
  const saveSession = session => localStorage.setItem('nimtd.session', JSON.stringify(session));
  let charset = 'both';

  $('normal-game').onclick = () => {
    saveSession({ mode: 'normal', stage: 1, carryScore: 0 });
    location.href = 'game.html';
  };

  $('seed-game').onclick = () => {
    const panel = $('seed-panel');
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      if (!$('seed-input').value) $('seed-input').value = gen.randomSeed(charset);
      $('seed-input').focus();
    }
  };
  const pickCharset = kind => () => {
    charset = kind;
    $('seed-input').value = gen.randomSeed(kind);
    for (const k of ['letters', 'numbers', 'both']) $('seed-' + k).classList.toggle('active', k === kind);
  };
  $('seed-letters').onclick = pickCharset('letters');
  $('seed-numbers').onclick = pickCharset('numbers');
  $('seed-both').onclick = pickCharset('both');
  $('seed-play').onclick = () => {
    const seed = gen.cleanSeed($('seed-input').value) || gen.randomSeed(charset);
    saveSession({ mode: 'seed', seed, charset, carryScore: 0, mapsCleared: 0 });
    location.href = 'game.html';
  };
  $('seed-input').onkeydown = e => { if (e.key === 'Enter') $('seed-play').click(); };

  $('editor').onclick = () => { location.href = 'editor.html'; };
  $('open-folder').onclick = () => {
    if (!api) { status.textContent = 'Launch NimTD with launch.bat to open the maps folder.'; return; }
    api.openFolder().catch(error => { status.textContent = `Could not open maps folder: ${error.message}`; });
  };
  $('load-map').onclick = () => {
    if (!api) { status.textContent = 'Launch NimTD with launch.bat to browse the maps folder.'; return; }
    try {
      const config = api.choose();
      if (!config) return;
      localStorage.setItem('nimtd.activeConfig', JSON.stringify(config));
      saveSession({ mode: 'custom' });
      location.href = 'game.html';
    } catch (error) {
      status.textContent = `Could not load map: ${error.message}`;
    }
  };
})();
