(function(){
  const {TILES,clone,createNormalMap,gameValues,towers,enemies:defaultEnemies}=window.NimTD,canvas=document.getElementById('map'),ctx=canvas.getContext('2d'),stage=document.getElementById('stage'),status=document.getElementById('status');
  const tools=[['Grass',TILES.GRASS,'#3a5533','buildable'],['Path',TILES.PATH,'#6b5b4b','no build'],['Block',TILES.BLOCK,'#53604f','no build'],['Start',TILES.START,'#3d9b62','creep entry'],['End',TILES.END,'#b64b54','creep exit']];
  const effectFields={direct:[],trail:[],flame:[['aoeRadius','Blast radius'],['aoeDuration','Ground flame frames'],['burnDamage','Burn damage']],frost:[['slowDuration','Slow frames']],chain:[['chainCount','Chain targets'],['chainRange','Chain range']],star:[['stunDuration','Stun frames (120 = 2 sec)']],poison:[['poisonDamage','Poison damage'],['poisonDuration','Poison frames'],['poisonStack','Poison stacks']],knockback:[['knockbackForce','Push force']],web:[['webRadius','Web radius'],['webDuration','Web frames'],['webSlow','Web slow amount']],seismic:[['seismicRadius','Shock radius'],['seismicStun','Shock stun frames']],piercing:[['pierceCount','Pierce targets']],radiation:[['radiationStart','Pulse start radius'],['radiationMax','Pulse max radius'],['radiationRate','Pulse expansion rate'],['radiationDuration','Pulse frames']],gravity:[['gravityForce','Gravity force']],laser:[['critChance','Critical chance']],reflect:[['pierceCount','Bounce targets']],summon:[['summonCount','Minion visuals']]};
  const projectilePresets=[
    ['basic','Basic bolt','basic','direct','#ffcc44',{}],['cannon','Cannon shell','cannon','flame','#ff4422',{aoeRadius:55,aoeDuration:180,burnDamage:18}],['sniper','Sniper round','sniper','direct','#00ff88',{}],['tesla','Tesla arc','tesla','chain','#88ccff',{chainCount:3,chainRange:70}],['magic','Energy orb','magic','trail','#cc44ff',{}],['frost','Frost breath','frost','frost','#aaddff',{slowDuration:110}],['star','Star stroke','star','star','#fff0aa',{stunDuration:120}],['laser','Laser beam','laser','laser','#ff4444',{critChance:.3}],['gunner','Gunner bullet','gunner','direct','#ffaa33',{}],['crossbow','Crossbow bolt','crossbow','piercing','#dd9955',{pierceCount:3}],['bomb','Bomb shell','bomb','flame','#222222',{aoeRadius:90,aoeDuration:100,burnDamage:12}],['meteor','Meteor core','meteor','flame','#ff6600',{aoeRadius:110,aoeDuration:240,burnDamage:25}],['inferno','Inferno pulse','inferno','radiation','#ff5500',{radiationStart:30,radiationMax:100,radiationRate:1.5,radiationDuration:60}],['poison','Poison cloud','poison','poison','#66ff44',{poisonDamage:4,poisonDuration:180,poisonStack:1}],['knockback','Knockback blast','knockback','knockback','#ffaa66',{knockbackForce:6}],['web','Web entangle','web','web','#ffeeaa',{webRadius:100,webDuration:160,webSlow:.45}],['seismic','Seismic shock','seismic','seismic','#aa7733',{seismicRadius:130,seismicStun:90}],['gravity','Gravity pull','gravity','gravity','#aa88ff',{gravityForce:4}],['reflect','Reflect prism','reflect','reflect','#88ffff',{pierceCount:3}],['summoner','Summoner spirit','summoner','summon','#88ff44',{summonCount:2}],['temporal','Temporal bolt','temporal','frost','#ccffff',{slowDuration:200}],['aqua','Aqua jet','aqua','knockback','#66bbff',{knockbackForce:3}],['spike','Spike volley','spike','piercing','#dd6633',{pierceCount:4}],['void','Void pulse','void','radiation','#cc66ff',{radiationStart:50,radiationMax:150,radiationRate:3,radiationDuration:100}],['flak','Flak burst','flak','direct','#ddcc88',{}]
  ];
  const baseStatsByEffect={direct:{cost:80,damage:18,range:150,fireRate:60,projectileSpeed:8,projectileSize:3,projectileCount:1,spread:0},trail:{cost:125,damage:20,range:145,fireRate:42,projectileSpeed:8,projectileSize:5,projectileCount:1,spread:0},flame:{cost:140,damage:38,range:125,fireRate:150,projectileSpeed:5,projectileSize:5,projectileCount:1,spread:0},frost:{cost:145,damage:12,range:140,fireRate:28,projectileSpeed:10,projectileSize:4,projectileCount:1,spread:0},chain:{cost:170,damage:9,range:132,fireRate:22,projectileSpeed:14,projectileSize:2,projectileCount:1,spread:0},star:{cost:170,damage:24,range:165,fireRate:72,projectileSpeed:11,projectileSize:5,projectileCount:1,spread:0},poison:{cost:150,damage:14,range:150,fireRate:48,projectileSpeed:8,projectileSize:4,projectileCount:1,spread:0},knockback:{cost:150,damage:18,range:135,fireRate:42,projectileSpeed:10,projectileSize:4,projectileCount:1,spread:0},web:{cost:165,damage:10,range:145,fireRate:50,projectileSpeed:7,projectileSize:4,projectileCount:1,spread:0},seismic:{cost:185,damage:28,range:140,fireRate:85,projectileSpeed:8,projectileSize:5,projectileCount:1,spread:0},piercing:{cost:140,damage:16,range:160,fireRate:55,projectileSpeed:12,projectileSize:3,projectileCount:1,spread:0.18},radiation:{cost:210,damage:20,range:155,fireRate:80,projectileSpeed:9,projectileSize:5,projectileCount:1,spread:0},gravity:{cost:190,damage:12,range:145,fireRate:46,projectileSpeed:8,projectileSize:4,projectileCount:1,spread:0},laser:{cost:175,damage:26,range:185,fireRate:36,projectileSpeed:16,projectileSize:2,projectileCount:1,spread:0},reflect:{cost:180,damage:20,range:165,fireRate:44,projectileSpeed:13,projectileSize:3,projectileCount:1,spread:0},summon:{cost:190,damage:14,range:150,fireRate:70,projectileSpeed:7,projectileSize:4,projectileCount:1,spread:0}};
  const models=[...new Set(projectilePresets.map(p=>p[2]))];
  const palette=['#000000','#404040','#808080','#c0c0c0','#ffffff','#7f0000','#ff0000','#ff7f00','#ffff00','#7fff00','#00ff00','#007f00','#007f7f','#00ffff','#007fff','#0000ff','#00007f','#7f00ff','#ff00ff','#7f007f','#7f3f00','#bf7f3f','#ffbf7f','#ffdfbf','#3f3f7f','#7f7fbf','#bfbfff','#3f7f7f','#7fbfbf','#bfffff','#3f7f3f','#7fbf7f','#bfffbf','#7f7f3f','#bfbf7f','#ffffbf'];
  const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),api=()=>window.electronAPI?.maps;
  const presetMap=new Map(projectilePresets.map(p=>[p[0],p]));
  const modelProfiles=models.map(makeModelProfile);
  let cfg=loadDraft(),tool=TILES.PATH,towerKey=Object.keys(cfg.towers)[0],enemyKey=Object.keys(cfg.enemies)[0],view={x:0,y:0,size:28},mouse={paint:false,pan:false,x:0,y:0};

  function clamp(value,min,max){return Math.max(min,Math.min(max,value))}
  function title(key){return key.replace(/(^|[-_])([a-z])/g,(_,a,b)=>`${a?' ':''}${b.toUpperCase()}`)}
  function normalConfig(){return{version:4,map:createNormalMap(),game:clone(gameValues),towers:clone(towers),enemies:clone(defaultEnemies)}}
  function loadDraft(){let c;try{c=JSON.parse(localStorage.getItem('nimtd.editorDraft'))||normalConfig()}catch{c=normalConfig()}if(!c.enemies)c.enemies=clone(defaultEnemies);return c}
  function tell(message){status.textContent=message}
  function hexToRgb(hex){const clean=String(hex||'#000000').replace('#','');if(clean.length!==6)return{r:0,g:0,b:0};return{r:parseInt(clean.slice(0,2),16),g:parseInt(clean.slice(2,4),16),b:parseInt(clean.slice(4,6),16)}}
  function rgbToHex({r,g,b}){return`#${[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('')}`}
  function mixHex(colors){const valid=colors.filter(Boolean).map(hexToRgb);const total=valid.reduce((acc,c)=>({r:acc.r+c.r,g:acc.g+c.g,b:acc.b+c.b}),{r:0,g:0,b:0});return rgbToHex({r:total.r/valid.length||0,g:total.g/valid.length||0,b:total.b/valid.length||0})}
  function projectileSource(key){const preset=presetMap.get(key)||projectilePresets[0],source=towers[preset[0]],base=baseStatsByEffect[preset[3]]||baseStatsByEffect.direct;return{key:preset[0],label:preset[1],model:preset[2],effect:preset[3],projectileColor:preset[4],extras:clone(preset[5]||{}),stats:{cost:source?.cost??base.cost,damage:source?.damage??base.damage,range:source?.range??base.range,fireRate:source?.fireRate??base.fireRate,projectileSpeed:source?.projectileSpeed??base.projectileSpeed,projectileSize:source?.projectileSize??base.projectileSize,projectileCount:source?.projectileCount??base.projectileCount,spread:source?.spread??base.spread}}}
  function makeModelProfile(key){const preset=projectilePresets.find(p=>p[2]===key)||projectilePresets[0],source=towers[key],base=baseStatsByEffect[preset[3]]||baseStatsByEffect.direct;return{key,name:source?.name||title(key),effect:preset[3],color:source?.color||mixHex([preset[4],'#7a8aa6']),stats:{cost:source?.cost??base.cost,damage:source?.damage??base.damage,range:source?.range??base.range,fireRate:source?.fireRate??base.fireRate,projectileSpeed:source?.projectileSpeed??base.projectileSpeed,projectileSize:source?.projectileSize??base.projectileSize,projectileCount:source?.projectileCount??base.projectileCount,spread:source?.spread??base.spread}}}
  function profileForModel(key){return modelProfiles.find(profile=>profile.key===key)||modelProfiles[0]}
  function ratio(value,base,min,max){return clamp(value/base,min,max)}
  function upgradeTrack(start,growth,floor=0){return Array.from({length:4},(_,i)=>Math.max(floor,Math.round(start*growth[i])))}
  function reductionTrack(start,growth,ceiling=-1){return Array.from({length:4},(_,i)=>Math.min(ceiling,-Math.max(1,Math.round(start*growth[i]))))}
  function composeTower(){
    const top=profileForModel($('create-top').value),middle=profileForModel($('create-middle').value),base=profileForModel($('create-base').value),projectile=projectileSource($('create-projectile').value);
    const partColors={top:top.color,middle:middle.color,base:base.color};
    const stats={
      damage:Math.round(projectile.stats.damage*(ratio(top.stats.damage,20,.75,2.35)*0.75+ratio(base.stats.damage,20,.75,2.1)*0.25)),
      range:Math.round(projectile.stats.range*(ratio(middle.stats.range,150,.8,1.65)*0.7+ratio(top.stats.range,150,.8,1.4)*0.2+ratio(base.stats.range,150,.8,1.3)*0.1)),
      fireRate:Math.round(projectile.stats.fireRate*(ratio(middle.stats.fireRate,60,.55,1.8)*0.68+ratio(top.stats.fireRate,60,.6,1.7)*0.22+ratio(base.stats.fireRate,60,.65,1.65)*0.1)),
      cost:Math.round(projectile.stats.cost*(ratio(base.stats.cost,90,.75,2.4)*0.5+ratio(top.stats.cost,90,.75,2.2)*0.35+ratio(middle.stats.cost,90,.75,2)*0.15)),
      projectileSpeed:Math.round(projectile.stats.projectileSpeed*(ratio(middle.stats.projectileSpeed,8,.75,1.9)*0.55+ratio(top.stats.projectileSpeed,8,.75,1.8)*0.25+ratio(base.stats.projectileSpeed,8,.75,1.6)*0.2)),
      projectileSize:+(projectile.stats.projectileSize*(ratio(base.stats.projectileSize||3,3,.8,1.7)*0.5+ratio(top.stats.projectileSize||3,3,.75,1.5)*0.3+ratio(middle.stats.projectileSize||3,3,.75,1.4)*0.2)).toFixed(2),
      projectileCount:Math.max(projectile.stats.projectileCount,Math.round((projectile.stats.projectileCount+top.stats.projectileCount+middle.stats.projectileCount+base.stats.projectileCount)/4)),
      spread:+Math.max(projectile.stats.spread||0,(ratio(top.stats.projectileCount||1,1,1,3)-1)*0.12).toFixed(2)
    };
    stats.fireRate=Math.max(10,stats.fireRate);
    const color=mixHex([top.color,middle.color,base.color]);
    const name=$('create-name').value.trim()||`${top.name} Mixer`;
    const tower={name,icon:$('create-icon').value.trim().slice(0,2)||top.name[0]||'N',model:top.key,color,partColors,projectileColor:$('create-projectile-color').value,effect:projectile.effect,description:$('create-description').value.trim()||`${top.name} top, ${middle.name} middle, ${base.name} base.`,parts:{top:top.key,middle:middle.key,base:base.key},projectileSource:projectile.key,mixRecipe:{top:top.name,middle:middle.name,base:base.name,projectile:projectile.label},upgradeCosts:upgradeTrack(stats.cost,[.7,1.4,2.4,4]),upgradeDamage:upgradeTrack(stats.damage,[.22,.38,.58,.9]),upgradeRange:upgradeTrack(Math.max(10,stats.range*.08),[1,1.35,1.8,2.2]),upgradeFireRate:reductionTrack(Math.max(2,stats.fireRate*.08),[1,1.2,1.45,1.7])};
    Object.assign(tower,stats,projectile.extras);
    return tower;
  }
  function drawPreview(tower){
    const preview=$('create-preview');if(!preview)return;const g=preview.getContext('2d');preview.width=preview.clientWidth*devicePixelRatio;preview.height=preview.clientHeight*devicePixelRatio;g.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
    g.clearRect(0,0,preview.clientWidth,preview.clientHeight);
    const back=g.createLinearGradient(0,0,0,preview.clientHeight);back.addColorStop(0,'#18213b');back.addColorStop(1,'#0b1020');g.fillStyle=back;g.fillRect(0,0,preview.clientWidth,preview.clientHeight);
    g.fillStyle='#0d152a';g.fillRect(22,preview.clientHeight-34,preview.clientWidth-44,14);
    if(window.NimTD.towerModels?.render)window.NimTD.towerModels.render(g,{x:preview.clientWidth/2,y:preview.clientHeight/2+16},118,{...tower,angle:-0.3,level:2});
    g.fillStyle=tower.projectileColor;g.beginPath();g.arc(preview.clientWidth-34,34,12,0,Math.PI*2);g.fill();
    g.fillStyle='#f3f7ff';g.font='12px Segoe UI';g.fillText(tower.effect.toUpperCase(),18,28);
  }
  function renderCreatorSummary(){
    const tower=composeTower();
    $('create-summary').innerHTML=`<div class="mix-line"><strong>Damage:</strong> ${tower.damage}</div><div class="mix-line"><strong>Range:</strong> ${tower.range}</div><div class="mix-line"><strong>Fire rate:</strong> ${tower.fireRate} frames</div><div class="mix-line"><strong>Cost:</strong> ${tower.cost}g</div><div class="mix-line"><strong>Projectile:</strong> ${esc(tower.mixRecipe.projectile)} | ${esc(tower.effect)}</div><div class="mix-line"><strong>Recipe:</strong> ${esc(tower.mixRecipe.top)} / ${esc(tower.mixRecipe.middle)} / ${esc(tower.mixRecipe.base)}</div>`;
    $('create-fields').innerHTML=(effectFields[tower.effect]||[]).map(([field,label])=>`<div class="mix-line"><strong>${esc(label)}:</strong> ${esc(tower[field])}</div>`).join('')||'<div class="mix-line">No extra effect fields on this projectile preset.</div>';
    drawPreview(tower);
  }
  function sync(){const m=cfg.map,g=cfg.game;$('width').value=m.width;$('height').value=m.height;$('map-name').value=m.name;$('waves').value=g.waves;$('enemies').value=g.enemiesPerWave;$('enemy-growth').value=g.enemiesPerWaveGrowth;$('starting-gold').value=g.startingGold;$('starting-lives').value=g.startingLives;$('spawn-delay').value=g.baseSpawnDelay;$('minimum-spawn-delay').value=g.minimumSpawnDelay;$('spawn-delay-reduction').value=g.spawnDelayReduction;$('round-gold-base').value=g.roundGoldBase;$('round-gold-growth').value=g.roundGoldGrowth;$('speed-base').value=g.speedBase;$('speed-growth').value=g.speedGrowth}
  function applyVariables(){const g=cfg.game;cfg.map.name=$('map-name').value.trim()||'untitled-map';g.waves=Math.max(1,+$('waves').value||50);g.enemiesPerWave=Math.max(1,+$('enemies').value||6);g.enemiesPerWaveGrowth=Math.max(0,+$('enemy-growth').value||0);g.startingGold=Math.max(0,+$('starting-gold').value||0);g.startingLives=Math.max(1,+$('starting-lives').value||1);g.baseSpawnDelay=Math.max(1,+$('spawn-delay').value||45);g.minimumSpawnDelay=Math.max(1,+$('minimum-spawn-delay').value||10);g.spawnDelayReduction=Math.max(0,+$('spawn-delay-reduction').value||0);g.roundGoldBase=Math.max(0,+$('round-gold-base').value||0);g.roundGoldGrowth=Math.max(0,+$('round-gold-growth').value||0);g.speedBase=Math.max(.1,+$('speed-base').value||1);g.speedGrowth=Math.max(0,+$('speed-growth').value||0)}
  function renderTools(){$('tools').innerHTML=tools.map(([name,value,,hint])=>`<button class="tool ${tool===value?'active':''}" data-tool="${value}">${name}<br><small>${hint}</small></button>`).join('');$('tools').querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tool=+b.dataset.tool;renderTools()})}
  function input(name,label,type='number'){const value=cfg.towers[towerKey][name]??'';return`<label>${label}</label><input data-field="${name}" type="${type}" ${type==='number'?'step=".01"':''} value="${esc(value)}">`}
  function towerSummary(t){if(!t.parts)return`${esc(t.effect)} | ${t.projectileCount||1} projectile`;return`${esc(t.parts.top)} / ${esc(t.parts.middle)} / ${esc(t.parts.base)} | ${esc(t.projectileSource||t.effect)}`}
  function renderTowers(){$('towers').innerHTML=Object.entries(cfg.towers).map(([key,t])=>`<button class="tower ${key===towerKey?'active':''}" data-tower="${key}">${esc(t.name)}<br><small>${towerSummary(t)}</small></button>`).join('');$('towers').querySelectorAll('[data-tower]').forEach(b=>b.onclick=()=>{towerKey=b.dataset.tower;renderTowers()});const t=cfg.towers[towerKey];$('tower-fields').innerHTML=input('name','Tower name','text')+input('color','Model color','color')+input('projectileColor','Projectile color','color')+input('cost','Cost')+input('damage','Damage')+input('range','Range')+input('fireRate','Rate of fire in frames')+input('projectileSpeed','Projectile speed')+input('projectileSize','Projectile size')+input('projectileCount','Projectiles per shot')+input('spread','Multishot spread')+`<label>Effect preset</label><select data-field="effect">${Object.keys(effectFields).map(v=>`<option ${v===t.effect?'selected':''}>${v}</option>`).join('')}</select>`+(t.parts?`<label>Mix recipe</label><div class="mix-static">${esc(t.parts.top)} / ${esc(t.parts.middle)} / ${esc(t.parts.base)} using ${esc(t.projectileSource||t.effect)}</div>`:'')+(effectFields[t.effect]||[]).map(([n,l])=>input(n,l)).join('');$('tower-fields').querySelectorAll('[data-field]').forEach(field=>field.onchange=()=>{t[field.dataset.field]=field.type==='number'?+field.value:field.value;renderTowers()})}
  function enemyInput(name,label,type='number'){const value=cfg.enemies[enemyKey][name]??'';return`<label>${label}</label><input data-efield="${name}" type="${type}" ${type==='number'?'step=".01"':''} value="${esc(value)}">`}
  function enemyLine(d){const parts=d.parts?`${d.parts.core}${d.parts.shell?'/'+d.parts.shell:''}${d.parts.crest?'/'+d.parts.crest:''}`:'classic';return`${esc(parts)} | ${d.bossEvery>0?`boss every ${d.bossEvery}`:`round ${d.unlockRound||1}+`}`}
  function renderEnemies(){
    $('enemies').innerHTML=Object.entries(cfg.enemies).map(([key,d])=>`<button class="tower ${key===enemyKey?'active':''}" data-enemy="${key}">${esc(d.name)}<br><small>${enemyLine(d)}</small></button>`).join('');
    $('enemies').querySelectorAll('[data-enemy]').forEach(b=>b.onclick=()=>{enemyKey=b.dataset.enemy;renderEnemies()});
    const d=cfg.enemies[enemyKey];if(!d){$('enemy-fields').innerHTML='';return}
    $('enemy-fields').innerHTML=enemyInput('name','Enemy name','text')+enemyInput('color','Body color','color')+enemyInput('size','Size')+enemyInput('hp','Hit points')+enemyInput('hpGrowth','HP growth over waves')+enemyInput('speed','Speed')+enemyInput('speedGrowth','Speed growth')+enemyInput('gold','Gold reward')+enemyInput('goldGrowth','Gold growth')+enemyInput('score','Score reward')+enemyInput('scoreGrowth','Score growth')+enemyInput('unlockRound','Unlock round')+enemyInput('bossEvery','Boss every N rounds (0 = normal)')+(d.heals?enemyInput('healAmount','Heal amount')+enemyInput('healAmountGrowth','Heal growth')+enemyInput('healRange','Heal range'):'');
    $('enemy-fields').querySelectorAll('[data-efield]').forEach(field=>field.onchange=()=>{d[field.dataset.efield]=field.type==='number'?+field.value:field.value;renderEnemies()});
  }
  function bindColor(inputId,textId,paletteId,onChange=renderCreatorSummary){const picker=$(inputId),text=$(textId),box=$(paletteId),set=value=>{if(!/^#[0-9a-f]{6}$/i.test(value))return;picker.value=value;text.value=value.toLowerCase();onChange()};picker.oninput=()=>set(picker.value);text.onchange=()=>set(text.value);box.innerHTML=palette.map(color=>`<button class="swatch" type="button" data-color="${color}" style="background:${color}" title="${color}"></button>`).join('');box.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>set(b.dataset.color))}
  let zTop=40;
  function openWindow(id){const win=$(id);win.hidden=false;win.classList.remove('min');win.style.zIndex=++zTop}
  function makeFloating(id){
    const win=$(id),head=win.querySelector('.float-head');
    win.addEventListener('mousedown',()=>win.style.zIndex=++zTop);
    head.onmousedown=e=>{
      if(e.target.closest('button'))return;e.preventDefault();
      const r=win.getBoundingClientRect(),ox=e.clientX-r.left,oy=e.clientY-r.top;
      const move=ev=>{win.style.left=clamp(ev.clientX-ox,80-r.width,innerWidth-80)+'px';win.style.top=clamp(ev.clientY-oy,0,innerHeight-40)+'px'};
      const up=()=>{removeEventListener('mousemove',move);removeEventListener('mouseup',up)};
      addEventListener('mousemove',move);addEventListener('mouseup',up);
    };
    win.querySelector('[data-min]').onclick=()=>win.classList.toggle('min');
    win.querySelector('[data-close]').onclick=()=>win.hidden=true;
  }
  function openCreator(){openWindow('tower-modal');renderCreatorSummary();$('create-name').focus()}
  function closeCreator(){$('tower-modal').hidden=true}
  function createTower(){const key='custom_'+Date.now().toString(36),tower=composeTower();cfg.towers[key]=tower;towerKey=key;closeCreator();renderTowers();tell(`Added ${tower.name} to the tower list.`)}
  const enemyWeights={core:.55,shell:.28,crest:.17};
  function enemyPicks(){return['core','shell','crest'].map(slot=>({slot,key:$('enemy-'+slot).value,w:enemyWeights[slot]})).filter(p=>p.key&&p.key!=='none'&&defaultEnemies[p.key])}
  function fillEnemyValues(){
    const picks=enemyPicks(),total=picks.reduce((a,p)=>a+p.w,0)||1,mix=f=>picks.reduce((a,p)=>a+(defaultEnemies[p.key][f]||0)*p.w,0)/total;
    $('enemy-hp').value=Math.round(mix('hp'));$('enemy-hp-growth').value=Math.round(mix('hpGrowth'));
    $('enemy-speed').value=+mix('speed').toFixed(2);$('enemy-speed-growth').value=+mix('speedGrowth').toFixed(2);
    $('enemy-size').value=+mix('size').toFixed(1);
    $('enemy-gold').value=Math.round(mix('gold'));$('enemy-gold-growth').value=Math.round(mix('goldGrowth'));
    $('enemy-score').value=Math.round(mix('score'));$('enemy-score-growth').value=Math.round(mix('scoreGrowth'));
    $('enemy-unlock').value=picks.length?Math.max(...picks.map(p=>defaultEnemies[p.key].unlockRound||1)):1;
    $('enemy-boss-every').value=picks.some(p=>defaultEnemies[p.key].bossEvery>0)?5:0;
    const color=mixHex(picks.map(p=>defaultEnemies[p.key].color));
    $('enemy-color').value=color;$('enemy-color-text').value=color;
    renderEnemySummary();
  }
  function readEnemyUnit(){
    const picks=enemyPicks(),total=picks.reduce((a,p)=>a+p.w,0)||1,num=id=>+$(id).value||0;
    const core=picks.find(p=>p.slot==='core'),shell=picks.find(p=>p.slot==='shell'),crest=picks.find(p=>p.slot==='crest'),healPick=picks.find(p=>defaultEnemies[p.key].heals);
    const def={name:$('enemy-name').value.trim()||'Custom Creep',color:$('enemy-color').value,size:Math.max(3,num('enemy-size')),hp:Math.max(1,num('enemy-hp')),hpGrowth:num('enemy-hp-growth'),speed:Math.max(.1,num('enemy-speed')),speedGrowth:num('enemy-speed-growth'),gold:num('enemy-gold'),goldGrowth:num('enemy-gold-growth'),score:num('enemy-score'),scoreGrowth:num('enemy-score-growth'),unlockRound:Math.max(1,num('enemy-unlock')),bossEvery:Math.max(0,num('enemy-boss-every')),description:(picks.map(p=>defaultEnemies[p.key].name).join(' / ')||'Custom')+' mix'};
    def.parts={core:core?core.key:'basic'};
    if(shell)def.parts.shell=shell.key;if(crest)def.parts.crest=crest.key;
    def.partColors={core:def.color,...(shell?{shell:defaultEnemies[shell.key].color}:{}),...(crest?{crest:defaultEnemies[crest.key].color}:{})};
    if(healPick){const h=defaultEnemies[healPick.key],share=Math.max(.4,healPick.w/total);def.heals=true;def.healAmount=+((h.healAmount||3)*share).toFixed(2);def.healAmountGrowth=+((h.healAmountGrowth||10)*share).toFixed(2);def.healRange=h.healRange||80}
    return def;
  }
  function drawEnemyPreview(def){
    const preview=$('enemy-preview');if(!preview)return;const g=preview.getContext('2d');preview.width=preview.clientWidth*devicePixelRatio;preview.height=preview.clientHeight*devicePixelRatio;g.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
    const w=preview.clientWidth,h=preview.clientHeight,back=g.createLinearGradient(0,0,0,h);back.addColorStop(0,'#18213b');back.addColorStop(1,'#0b1020');g.fillStyle=back;g.fillRect(0,0,w,h);
    g.fillStyle='#5a4a3a';g.fillRect(0,h/2+30,w,16);
    const sz=Math.max(26,Math.min(72,def.size*4)),p={x:w/2,y:h/2+14};
    g.fillStyle='#0006';g.beginPath();g.ellipse(p.x,p.y+sz*.3,sz*.8,sz*.3,0,0,Math.PI*2);g.fill();
    window.NimTD.enemyModels.render(g,p,sz,def);
    g.fillStyle='#333';g.fillRect(p.x-sz*.6,p.y-sz*1.15,sz*1.2,5);g.fillStyle='#55ee66';g.fillRect(p.x-sz*.6,p.y-sz*1.15,sz*1.2*.7,5);
    g.fillStyle='#f3f7ff';g.font='12px Segoe UI';g.fillText(def.bossEvery>0?'BOSS UNIT':'CREEP',18,28);
  }
  function renderEnemySummary(){
    const d=readEnemyUnit();
    $('enemy-summary').innerHTML=`<div class="mix-line"><strong>Wave 1:</strong> ${Math.round(d.hp)} hp | ${d.speed.toFixed(2)} speed | ${d.gold}g</div><div class="mix-line"><strong>Final wave:</strong> ${Math.round(d.hp+d.hpGrowth)} hp | ${(d.speed+d.speedGrowth).toFixed(2)} speed | ${d.gold+d.goldGrowth}g</div><div class="mix-line"><strong>Spawns:</strong> ${d.bossEvery>0?`every ${d.bossEvery} rounds like a boss`:`from round ${d.unlockRound}`}</div><div class="mix-line"><strong>Parts:</strong> ${esc(d.parts.core)}${d.parts.shell?' / '+esc(d.parts.shell):''}${d.parts.crest?' / '+esc(d.parts.crest):''}${d.heals?' | heals allies':''}</div>`;
    drawEnemyPreview(d);
  }
  function openEnemyCreator(){openWindow('enemy-modal');renderEnemySummary();$('enemy-name').focus()}
  function closeEnemyCreator(){$('enemy-modal').hidden=true}
  function createEnemyUnit(){const key='enemy_'+Date.now().toString(36),def=readEnemyUnit();cfg.enemies[key]=def;enemyKey=key;closeEnemyCreator();renderEnemies();tell(`Added ${def.name} to the enemy list.`)}
  function resizeCanvas(){canvas.width=stage.clientWidth;canvas.height=stage.clientHeight;draw();if(!$('tower-modal').hidden)drawPreview(composeTower())}addEventListener('resize',resizeCanvas);
  function draw(){ctx.fillStyle='#090b16';ctx.fillRect(0,0,canvas.width,canvas.height);const s=view.size;for(let r=0;r<cfg.map.height;r++)for(let c=0;c<cfg.map.width;c++){const x=c*s-view.x,y=r*s-view.y;if(x+s<0||y+s<0||x>canvas.width||y>canvas.height)continue;const v=cfg.map.tiles[r][c];ctx.fillStyle=tools[v]?.[2]||tools[0][2];ctx.fillRect(x,y,s,s);ctx.strokeStyle='#ffffff19';ctx.strokeRect(x,y,s,s);if(v===TILES.BLOCK){ctx.fillStyle='#687760';ctx.fillRect(x+4,y+4,s-8,s-8)}if(v===TILES.START||v===TILES.END){ctx.fillStyle='#fff';ctx.font=`bold ${Math.max(10,s*.42)}px Arial`;ctx.fillText(v===TILES.START?'S':'E',x+s*.32,y+s*.68)}}}
  function cell(e){const b=canvas.getBoundingClientRect();return[Math.floor((e.clientX-b.left+view.x)/view.size),Math.floor((e.clientY-b.top+view.y)/view.size)]}
  function paint(e){const[c,r]=cell(e);if(c<0||r<0||c>=cfg.map.width||r>=cfg.map.height)return;if(tool===TILES.START||tool===TILES.END)for(const row of cfg.map.tiles)for(let x=0;x<row.length;x++)if(row[x]===tool)row[x]=TILES.GRASS;cfg.map.tiles[r][c]=tool;draw()}
  canvas.onmousedown=e=>{if(e.button===2){mouse.pan=true;mouse.x=e.clientX;mouse.y=e.clientY}else{mouse.paint=true;paint(e)}};canvas.onmousemove=e=>{if(mouse.paint)paint(e);if(mouse.pan){view.x-=e.clientX-mouse.x;view.y-=e.clientY-mouse.y;mouse.x=e.clientX;mouse.y=e.clientY;draw()}};addEventListener('mouseup',()=>mouse.paint=mouse.pan=false);canvas.oncontextmenu=e=>e.preventDefault();canvas.onwheel=e=>{e.preventDefault();view.size=Math.max(9,Math.min(68,view.size*(1-e.deltaY*.001)));draw()};
  function findPath(){let start,end;for(let r=0;r<cfg.map.height;r++)for(let c=0;c<cfg.map.width;c++){if(cfg.map.tiles[r][c]===TILES.START)start=[c,r];if(cfg.map.tiles[r][c]===TILES.END)end=[c,r]}if(!start||!end)return null;const queue=[start],seen=new Set([start.join(',')]),parent=new Map();for(let i=0;i<queue.length;i++){const current=queue[i],key=current.join(',');if(key===end.join(',')){const path=[];let node=key;while(node){path.unshift(node.split(',').map(Number));node=parent.get(node)}return path}for(const[dc,dr]of[[1,0],[-1,0],[0,1],[0,-1]]){const c=current[0]+dc,r=current[1]+dr,k=`${c},${r}`,v=cfg.map.tiles[r]?.[c];if(!seen.has(k)&&(v===TILES.PATH||v===TILES.START||v===TILES.END)){seen.add(k);parent.set(k,key);queue.push([c,r])}}}return null}
  function prepare(){applyVariables();const path=findPath();if(!path){tell('Add one connected Start -> Path -> End route before saving.');return false}cfg.map.path=path;cfg.map.cameraStart={col:path[0][0],row:path[0][1]};return true}
  function useConfig(data,message){if(!data?.map?.tiles||!data?.towers||!data?.game)throw Error('invalid map');cfg=data;if(!cfg.enemies)cfg.enemies=clone(defaultEnemies);towerKey=Object.keys(cfg.towers)[0];enemyKey=Object.keys(cfg.enemies)[0];sync();renderTowers();renderEnemies();draw();tell(message)}
  function renderMaps(){const fs=api(),box=$('saved-maps');if(!fs){box.innerHTML='<small>Browser mode keeps a local draft. Launch the editor app for NimTD/maps files.</small>';return}const files=fs.list();box.innerHTML=files.length?files.map(name=>`<div class="row"><button class="btn" data-load="${esc(name)}">${esc(name)}</button><button class="btn danger" data-delete="${esc(name)}">X</button></div>`).join(''):'<small>No files in NimTD/maps yet.</small>';box.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{try{useConfig(fs.load(b.dataset.load),`Loaded maps/${b.dataset.load}`)}catch{tell('Could not load that map file.')}});box.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{if(confirm(`Delete ${b.dataset.delete}?`)){fs.delete(b.dataset.delete);renderMaps();tell(`Deleted maps/${b.dataset.delete}`)}})}
  function initCreator(){const modelOptions=modelProfiles.map(profile=>`<option value="${profile.key}">${esc(profile.name)} | ${profile.effect}</option>`).join('');$('create-top').innerHTML=modelOptions;$('create-middle').innerHTML=modelOptions;$('create-base').innerHTML=modelOptions;$('create-projectile').innerHTML=projectilePresets.map(([key,label,,effect])=>`<option value="${key}">${label} | ${effect}</option>`).join('');$('create-top').value='sniper';$('create-middle').value='basic';$('create-base').value='cannon';$('create-projectile').value='tesla';for(const id of['create-name','create-icon','create-description','create-top','create-middle','create-base'])$(id).oninput=$(id).onchange=renderCreatorSummary;$('create-projectile').onchange=()=>{const preset=projectileSource($('create-projectile').value);$('create-projectile-color').value=preset.projectileColor;$('create-projectile-color-text').value=preset.projectileColor.toLowerCase();renderCreatorSummary()};bindColor('create-projectile-color','create-projectile-color-text','projectile-palette');$('create-projectile').onchange();renderCreatorSummary()}
  function initEnemyCreator(){
    const opts=Object.entries(defaultEnemies).map(([k,d])=>`<option value="${k}">${esc(d.name)}</option>`).join('');
    $('enemy-core').innerHTML=opts;$('enemy-shell').innerHTML='<option value="none">None</option>'+opts;$('enemy-crest').innerHTML='<option value="none">None</option>'+opts;
    $('enemy-core').value='basic';$('enemy-shell').value='none';$('enemy-crest').value='none';
    for(const id of['enemy-core','enemy-shell','enemy-crest'])$(id).onchange=fillEnemyValues;
    for(const id of['enemy-name','enemy-hp','enemy-hp-growth','enemy-speed','enemy-speed-growth','enemy-size','enemy-gold','enemy-gold-growth','enemy-score','enemy-score-growth','enemy-unlock','enemy-boss-every'])$(id).oninput=renderEnemySummary;
    bindColor('enemy-color','enemy-color-text','enemy-palette',renderEnemySummary);
    fillEnemyValues();
  }
  $('resize').onclick=()=>{const w=Math.max(5,Math.min(100,+$('width').value||42)),h=Math.max(5,Math.min(100,+$('height').value||30)),old=cfg.map.tiles;cfg.map.width=w;cfg.map.height=h;cfg.map.tiles=Array.from({length:h},(_,r)=>Array.from({length:w},(_,c)=>old[r]?.[c]??TILES.GRASS));sync();draw();tell(`Grid resized to ${w} x ${h}.`)};
  $('save').onclick=()=>{if(!prepare())return;localStorage.setItem('nimtd.editorDraft',JSON.stringify(cfg));const fs=api();if(fs){const file=fs.save(cfg.map.name,cfg);fs.setDefault(cfg);renderMaps();tell(`Saved maps/${file} and set it as the default map.`)}else tell('Local browser draft saved. Launch the editor app to write NimTD/maps.')};
  $('open-folder').onclick=()=>{const fs=api();if(fs)fs.openFolder().catch(error=>tell(`Could not open maps folder: ${error.message}`));else tell('Launch the editor app to open NimTD/maps in File Explorer.')};
  $('test').onclick=()=>{if(!prepare())return;localStorage.setItem('nimtd.editorDraft',JSON.stringify(cfg));localStorage.setItem('nimtd.activeConfig',JSON.stringify(cfg));localStorage.setItem('nimtd.session',JSON.stringify({mode:'custom'}));const fs=api();if(fs){fs.save(cfg.map.name,cfg);fs.setDefault(cfg)}location.href='game.html'};
  $('game').onclick=()=>location.href='index.html';$('export').onclick=()=>{if(!prepare())return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(cfg,null,2)],{type:'application/json'}));a.download=cfg.map.name.replace(/\W+/g,'-')+'.nimmaps';a.click();URL.revokeObjectURL(a.href)};
  $('import').onclick=()=>$('file').click();$('file').onchange=e=>{if(!e.target.files.length)return;const reader=new FileReader();reader.onload=()=>{try{useConfig(JSON.parse(reader.result),'JSON imported.')}catch{tell('Invalid NimTD map JSON.')}};reader.readAsText(e.target.files[0]);e.target.value=''};
  const gen=window.NimTD.mapGen;
  $('gen-letters').onclick=()=>$('gen-seed').value=gen.randomSeed('letters');
  $('gen-numbers').onclick=()=>$('gen-seed').value=gen.randomSeed('numbers');
  $('gen-both').onclick=()=>$('gen-seed').value=gen.randomSeed('both');
  $('gen-apply').onclick=()=>{const seed=gen.cleanSeed($('gen-seed').value)||gen.randomSeed('both');$('gen-seed').value=seed;cfg.map=gen.generateMap(seed);cfg.map.name='seed-'+seed.toLowerCase();view={x:0,y:0,size:view.size};sync();draw();tell(`Generated a coherent map from seed ${seed}.`)};
  $('new-tower').onclick=openCreator;$('tower-cancel').onclick=closeCreator;$('tower-create').onclick=createTower;
  $('new-enemy').onclick=openEnemyCreator;$('enemy-cancel').onclick=closeEnemyCreator;$('enemy-create').onclick=createEnemyUnit;
  makeFloating('tower-modal');makeFloating('enemy-modal');
  addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('enemy-modal').hidden)closeEnemyCreator();else if(!$('tower-modal').hidden)closeCreator()});
  (function animatePreviews(){requestAnimationFrame(animatePreviews);const tw=$('tower-modal'),ew=$('enemy-modal');if(!tw.hidden&&!tw.classList.contains('min'))drawPreview(composeTower());if(!ew.hidden&&!ew.classList.contains('min'))drawEnemyPreview(readEnemyUnit())})();
  sync();renderTools();renderTowers();renderEnemies();renderMaps();initCreator();initEnemyCreator();resizeCanvas();
})();
