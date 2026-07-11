(function () {
  const {TILES,clone,createNormalMap,gameValues,towers,enemies:defaultEnemies,effects,mapGen}=window.NimTD, canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),TILE=gameValues.tileSize,TAU=Math.PI*2;
  const id=x=>document.getElementById(x), spriteCache=new Map(), NORMAL_STAGES=mapGen.NORMAL_STAGES;
  function getSession(){try{const s=JSON.parse(localStorage.getItem('nimtd.session'));if(s&&s.mode)return s}catch{}return{mode:'custom'}}
  function saveSession(s){localStorage.setItem('nimtd.session',JSON.stringify(s))}
  function normalConfig(){return{version:4,map:createNormalMap(),game:clone(gameValues),towers:clone(towers),enemies:clone(defaultEnemies)}}
  function defaultConfig(){try{return window.electronAPI?.maps?.loadDefault()||normalConfig()}catch{return normalConfig()}}
  function customConfig(){try{return JSON.parse(localStorage.getItem('nimtd.activeConfig'))||defaultConfig()}catch{return defaultConfig()}}
  function stageConfig(stage){const g=clone(gameValues);g.waves=8+stage;g.startingGold=500+(stage-1)*40;const map=mapGen.generateMap(mapGen.normalSeed(stage),{name:`Normal ${stage}/${NORMAL_STAGES}`});return{version:4,map,game:g,towers:clone(towers),enemies:clone(defaultEnemies)}}
  function seedConfig(seed){const g=clone(gameValues);g.waves=20;const map=mapGen.generateMap(seed,{name:`Seed ${seed}`});return{version:4,map,game:g,towers:clone(towers),enemies:clone(defaultEnemies)}}
  function getConfig(session){if(session.mode==='normal')return stageConfig(session.stage);if(session.mode==='seed')return seedConfig(session.seed);return customConfig()}
  function compact(a,keep){let w=0;for(let r=0;r<a.length;r++)if(keep(a[r]))a[w++]=a[r];a.length=w}
  function sprite(key,size,draw){if(spriteCache.has(key))return spriteCache.get(key);const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);spriteCache.set(key,c);return c}
  function particleSprite(color){return sprite('p'+color,16,(g,s)=>{g.fillStyle=color;g.beginPath();g.arc(s/2,s/2,s/2-1,0,TAU);g.fill()})}
  function projectileSprite(color){return sprite('b'+color,40,(g,s)=>{const c=s/2;g.fillStyle=color+'66';g.beginPath();g.arc(c,c,20,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(c,c,6,0,TAU);g.fill();g.fillStyle=color;g.beginPath();g.arc(c,c,10,0,TAU);g.fill()})}
  class Game {
    constructor(config,session){
      this.config=config;this.session=session||{mode:'custom'};this.map=config.map;this.game=config.game;this.defs=config.towers;this.enemyDefs=config.enemies||clone(defaultEnemies);this.path=this.map.path;this.pathSet=new Set(this.path.map(p=>p.join(',')));
      this.towers=[];this.enemies=[];this.projectiles=[];this.aoeZones=[];this.particles=[];this.trails=[];this.chains=[];this.starEffects=[];
      this.gold=this.game.startingGold;this.lives=this.game.startingLives;this.score=this.session.carryScore||0;this.round=1;this.speed=this.game.speedBase;this.over=false;this.won=false;this.spawned=0;this.spawnTimer=0;this.spawnDelay=this.game.baseSpawnDelay;
      this.difficulty=this.session.mode==='normal'?1+((this.session.stage||1)-1)*.06:this.session.mode==='seed'?1+(this.session.mapsCleared||0)*.08:1;
      this.selectedType=null;this.selectedTower=null;this.keys={};this.mouse={col:-1,row:-1};const start=this.path[0];this.camera={x:start[0]*TILE-200,y:start[1]*TILE-200,vx:0,vy:0,zoom:.85,targetZoom:.85,minZoom:.4,maxZoom:1.8};
      this.resize();this.bind();this.panel();requestAnimationFrame(()=>this.loop());
    }
    resize(){canvas.width=innerWidth;canvas.height=innerHeight}
    bind(){
      addEventListener('resize',()=>this.resize());
      addEventListener('keydown',e=>{if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return;this.keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e'&&!this.over)location.href='editor.html'});
      addEventListener('keyup',e=>this.keys[e.key.toLowerCase()]=false);
      canvas.onwheel=e=>{e.preventDefault();this.camera.targetZoom=Math.max(this.camera.minZoom,Math.min(this.camera.maxZoom,this.camera.targetZoom-e.deltaY*.001))};
      canvas.oncontextmenu=e=>{e.preventDefault();this.selectedType=null;this.selectedTower=null;this.panel()};
      canvas.onmousemove=e=>{const w=this.world(e.clientX,e.clientY);this.mouse.col=Math.floor(w.x/TILE);this.mouse.row=Math.floor(w.y/TILE)};
      canvas.onmousedown=e=>{if(e.button!==0)return;const{col,row}=this.mouse;if(!this.inside(col,row))return;const tower=this.towers.find(t=>t.col===col&&t.row===row);if(tower){this.selectedTower=tower;this.selectedType=null;this.panel();return}if(this.selectedType)this.place(col,row,this.selectedType)};
      id('back-menu').onclick=()=>location.href='index.html';id('open-maps').onclick=()=>this.openMaps();id('open-editor').onclick=()=>location.href='editor.html';
    }
    inside(c,r){return c>=0&&r>=0&&c<this.map.width&&r<this.map.height}
    canBuild(c,r){return this.inside(c,r)&&this.map.tiles[r][c]===TILES.GRASS&&!this.towers.some(t=>t.col===c&&t.row===r)}
    world(x,y){return{x:(x-canvas.width/2)/this.camera.zoom+this.camera.x,y:(y-canvas.height/2)/this.camera.zoom+this.camera.y}}
    screen(x,y){return{x:(x-this.camera.x)*this.camera.zoom+canvas.width/2,y:(y-this.camera.y)*this.camera.zoom+canvas.height/2}}
    distSq(a,b){const x=a.x-b.x,y=a.y-b.y;return x*x+y*y}
    waveCount(){return this.game.enemiesPerWave+Math.floor(this.round*(this.game.enemiesPerWaveGrowth??1.4))}
    openMaps(){const api=window.electronAPI?.maps,box=id('map-list');if(!api){box.innerHTML='<div class="tower-desc">Launch with launch.bat to browse the maps folder.</div>';return}try{const config=api.choose();if(!config)return;localStorage.setItem('nimtd.activeConfig',JSON.stringify(config));saveSession({mode:'custom'});location.reload()}catch(error){box.innerHTML=`<div class="tower-desc">Could not load map: ${error.message}</div>`}}
    panel(){
      id('buy-list').innerHTML=Object.entries(this.defs).map(([k,d])=>`<div class="tower-option${this.gold<d.cost?' disabled':''}${this.selectedType===k?' selected':''}" data-type="${k}"><div><div class="tower-name"><span class="tower-mark" style="color:${d.color}">${d.icon}</span> ${d.name}</div><div class="tower-desc">${d.description}</div></div><div class="tower-cost">${d.cost}g</div></div>`).join('');
      id('buy-list').querySelectorAll('.tower-option:not(.disabled)').forEach(b=>b.onclick=()=>{this.selectedType=this.selectedType===b.dataset.type?null:b.dataset.type;this.selectedTower=null;this.panel()});
      const t=this.selectedTower,d=t&&this.defs[t.type],stats=id('tower-stats'),up=id('upgrade-list');if(!t){stats.textContent=this.selectedType?'Click a buildable tile to place tower.':'';up.innerHTML='';return}
      stats.innerHTML=`<b>${d.name}</b> Lv.${t.level+1}<br>DMG ${t.damage} | RNG ${t.range} | RATE ${t.fireRate}f<br>${effects.registry[t.effect]?.label||t.effect}`;
      const cost=d.upgradeCosts[t.level],canUpgrade=t.level<4&&this.gold>=cost;up.innerHTML=(t.level<4?`<button class="panel-btn${canUpgrade?'':' disabled'}" id="upgrade"${canUpgrade?'':' disabled'}>Upgrade <span>${cost}g</span></button>`:'<div class="maxed">MAX LEVEL</div>')+`<button class="panel-btn sell" id="sell">Sell <span>60%</span></button>`;
      if(id('upgrade'))id('upgrade').onclick=()=>this.upgrade(t);id('sell').onclick=()=>this.sell(t)
    }
    place(col,row,type){const d=this.defs[type];if(!d||this.gold<d.cost||!this.canBuild(col,row))return;this.gold-=d.cost;const tower={...clone(d),type,col,row,x:(col+.5)*TILE,y:(row+.5)*TILE,level:0,cooldown:0,angle:0};this.towers.push(tower);this.selectedType=null;this.selectedTower=tower;this.panel()}
    upgrade(t){const d=this.defs[t.type],cost=d.upgradeCosts[t.level];if(t.level>=4||this.gold<cost)return;this.gold-=cost;t.damage+=d.upgradeDamage[t.level];t.range+=d.upgradeRange[t.level];t.fireRate=Math.max(5,t.fireRate+d.upgradeFireRate[t.level]);if(t.effect==='chain')t.chainCount++;t.level++;this.panel()}
    sell(t){const d=this.defs[t.type];let total=d.cost;for(let i=0;i<t.level;i++)total+=d.upgradeCosts[i];this.gold+=Math.floor(total*.6);this.towers=this.towers.filter(x=>x!==t);this.selectedTower=null;this.panel()}
    spawnParticles(x,y,color,count){for(let i=0;i<count;i++){const a=Math.random()*TAU,s=1+Math.random()*4;this.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:20+Math.random()*20,maxLife:40,color,size:1+Math.random()*2.5})}}
    createEnemy(){const p=this.round/this.game.waves,pool=[];for(const[type,d]of Object.entries(this.enemyDefs)){if(d.bossEvery>0){if(this.round%d.bossEvery===0)pool.push([type,d])}else if(this.round>=(d.unlockRound||1))pool.push([type,d])}if(!pool.length)pool.push(Object.entries(this.enemyDefs)[0]);const[type,d]=pool[Math.floor(Math.random()*pool.length)],m=(1+(this.round-1)*.18)*this.difficulty,start=this.path[0],hp=Math.floor((d.hp+p*(d.hpGrowth||0))*m);const e={type,color:d.color,size:d.size,parts:d.parts,partColors:d.partColors,speed:d.speed+p*(d.speedGrowth||0),gold:(d.gold||0)+Math.floor(p*(d.goldGrowth||0)),score:(d.score||0)+Math.floor(p*(d.scoreGrowth||0)),hp,maxHp:hp,x:(start[0]+.5)*TILE,y:(start[1]+.5)*TILE,pathIndex:0,alive:true,slowed:0,stunned:0,burning:0,burnDmg:0,poisoned:0,poisonedDuration:0,poisonedDamage:0};if(d.heals){e.heals=true;e.healAmount=(d.healAmount||3)+p*(d.healAmountGrowth||0);e.healRange=d.healRange||80}return e}
    killEnemy(e,particles=12){if(!e.alive)return;e.alive=false;this.gold+=e.gold;this.score+=e.score;this.spawnParticles(e.x,e.y,e.color,particles)}
    target(t){let best=null,progress=-1,near=Infinity,range=t.range*t.range;for(const e of this.enemies){const d=this.distSq(t,e);if(e.alive&&d<=range&&(e.pathIndex>progress||(e.pathIndex===progress&&d<near))){best=e;progress=e.pathIndex;near=d}}return best}
    shoot(t,e){const count=Math.max(1,t.projectileCount||1),spread=t.spread??.5,base=Math.atan2(e.y-t.y,e.x-t.x);for(let i=0;i<count;i++){const a=base+(i-(count-1)/2)*(count===1?0:spread/(count-1));this.projectiles.push({x:t.x,y:t.y,vx:Math.cos(a)*t.projectileSpeed,vy:Math.sin(a)*t.projectileSpeed,damage:t.damage,color:t.projectileColor,size:t.projectileSize,tower:t,target:count===1?e:null,hit:false})}t.angle=base}
    chainLightning(source,damage,count,range){if(count<=0)return;let next=null,best=range*range;for(const e of this.enemies){const d=this.distSq(source,e);if(e!==source&&e.alive&&d<best){best=d;next=e}}if(!next)return;next.hp-=damage;this.spawnParticles(next.x,next.y,'#88ccff',8);this.chains.push({x1:source.x,y1:source.y,x2:next.x,y2:next.y,life:15,maxLife:15});if(next.hp<=0)this.killEnemy(next);this.chainLightning(next,damage*.6,count-1,range)}
    finish(won){if(this.over)return;this.over=true;this.won=won;this.showEnd()}
    endButton(label,fn,cls){const b=document.createElement('button');b.className='end-btn'+(cls?' '+cls:'');b.textContent=label;b.onclick=fn;id('end-buttons').appendChild(b);return b}
    countdown(button,label,seconds,fn){let remain=seconds;button.textContent=`${label} (${remain})`;this.endTimer=setInterval(()=>{remain--;if(remain<=0){clearInterval(this.endTimer);fn()}else button.textContent=`${label} (${remain})`},1000);button.onclick=()=>{clearInterval(this.endTimer);fn()}}
    showEnd(){
      const s=this.session,title=id('end-title'),sub=id('end-sub'),extra=id('end-extra');
      id('end-screen').hidden=false;id('end-buttons').innerHTML='';extra.innerHTML='';id('end-score').textContent=`Score ${this.score}`;
      const goMenu=()=>location.href='index.html';
      const setTitle=(text,color)=>{title.textContent=text;title.style.color=color};
      if(s.mode==='normal'){
        const stage=s.stage||1;
        if(this.won&&stage<NORMAL_STAGES){
          setTitle('STAGE CLEARED','#ffdd00');sub.textContent=`Map ${stage} of ${NORMAL_STAGES} complete. Your score carries into the next map.`;
          const next=()=>{saveSession({mode:'normal',stage:stage+1,carryScore:this.score});location.reload()};
          this.countdown(this.endButton('Next map',next,'primary'),'Next map',5,next);
          this.endButton('Main menu',goMenu);
        }else if(this.won){
          setTitle('CAMPAIGN COMPLETE','#ffdd00');sub.textContent=`All ${NORMAL_STAGES} maps cleared. Final score ${this.score}.`;
          this.endButton('Play again',()=>{saveSession({mode:'normal',stage:1,carryScore:0});location.reload()},'primary');
          this.endButton('Main menu',goMenu);
        }else{
          setTitle('GAME OVER','#ff4444');sub.textContent=`Defeated on map ${stage} of ${NORMAL_STAGES} with a final score of ${this.score}. The campaign restarts from map 1.`;
          this.endButton('Restart campaign',()=>{saveSession({mode:'normal',stage:1,carryScore:0});location.reload()},'primary');
          this.endButton('Main menu',goMenu);
        }
      }else if(s.mode==='seed'){
        const charset=s.charset||'both';
        if(this.won){
          const seed=mapGen.randomSeed(charset);
          setTitle('MAP CLEARED','#ffdd00');sub.textContent=`Seed ${s.seed} defeated. Next seed: ${seed}. Your score carries over.`;
          const next=()=>{saveSession({mode:'seed',seed,charset,carryScore:this.score,mapsCleared:(s.mapsCleared||0)+1});location.reload()};
          this.countdown(this.endButton('Next map',next,'primary'),'Next map',5,next);
          this.endButton('Main menu',goMenu);
        }else{
          setTitle('GAME OVER','#ff4444');sub.textContent=`Seed ${s.seed} beat you at score ${this.score}. Type a seed or roll a random one.`;
          extra.innerHTML=`<input id="end-seed" maxlength="24" spellcheck="false" placeholder="TYPE A SEED"><div class="end-row"><button class="end-btn" id="end-rand-letters">Letters</button><button class="end-btn" id="end-rand-numbers">Numbers</button><button class="end-btn" id="end-rand-both">Both</button></div>`;
          const input=id('end-seed');input.value=mapGen.randomSeed(charset);
          const roll=k=>()=>{input.value=mapGen.randomSeed(k)};
          id('end-rand-letters').onclick=roll('letters');id('end-rand-numbers').onclick=roll('numbers');id('end-rand-both').onclick=roll('both');
          const play=()=>{const seed=mapGen.cleanSeed(input.value)||mapGen.randomSeed(charset);saveSession({mode:'seed',seed,charset,carryScore:0,mapsCleared:0});location.reload()};
          input.onkeydown=e=>{if(e.key==='Enter')play()};
          this.endButton('Play this seed',play,'primary');
          this.endButton('Retry same seed',()=>{saveSession({mode:'seed',seed:s.seed,charset,carryScore:0,mapsCleared:0});location.reload()});
          this.endButton('Main menu',goMenu);
        }
      }else{
        setTitle(this.won?'VICTORY':'GAME OVER',this.won?'#ffdd00':'#ff4444');
        sub.textContent=this.won?'You cleared the map.':'The creeps broke through.';
        this.endButton('Play again',()=>location.reload(),'primary');
        this.endButton('Main menu',goMenu);
      }
    }
    update(){
      if(this.over)return;const c=this.camera,sm=this.speed,cam=6;if(this.keys.w||this.keys.arrowup)c.vy=-cam;else if(this.keys.s||this.keys.arrowdown)c.vy=cam;else c.vy*=.85;if(this.keys.a||this.keys.arrowleft)c.vx=-cam;else if(this.keys.d||this.keys.arrowright)c.vx=cam;else c.vx*=.85;c.x+=c.vx/c.zoom;c.y+=c.vy/c.zoom;c.zoom+=(c.targetZoom-c.zoom)*.12;
      this.spawnTimer+=sm;if(this.spawnTimer>=this.spawnDelay){this.spawnTimer=0;if(this.spawned<this.waveCount()){this.enemies.push(this.createEnemy());this.spawned++}else if(!this.enemies.length){this.gold+=this.game.roundGoldBase+this.round*this.game.roundGoldGrowth;this.round++;if(this.round>this.game.waves){this.finish(true);return}this.spawned=0;this.spawnDelay=Math.max(this.game.minimumSpawnDelay,this.game.baseSpawnDelay-this.round*this.game.spawnDelayReduction)}}
      for(const e of this.enemies){if(!e.alive)continue;if(e.stunned>0){e.stunned-=sm;continue}let move=e.speed*sm;if(e.slowed>0){move*=e.slowFactor??.4;e.slowed-=sm}else e.slowFactor=undefined;if(e.pathIndex<this.path.length-1){const p=this.path[e.pathIndex+1],tx=(p[0]+.5)*TILE,ty=(p[1]+.5)*TILE,dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy);if(d<move){e.x=tx;e.y=ty;e.pathIndex++}else{e.x+=dx/d*move;e.y+=dy/d*move}}else{e.alive=false;this.lives--;this.spawnParticles(e.x,e.y,'#ff4444',15);if(this.lives<=0){this.finish(false);return}}if(e.heals&&e.alive)for(const o of this.enemies)if(o!==e&&o.alive&&this.distSq(e,o)<e.healRange*e.healRange)o.hp=Math.min(o.maxHp,o.hp+e.healAmount*sm*.016);if(e.burning>0){e.hp-=e.burnDmg*sm*.016;e.burning-=sm}if(e.poisonedDuration>0){e.hp-=e.poisonedDamage*e.poisoned*sm*.016;e.poisonedDuration-=sm;if(e.poisonedDuration<=0)e.poisoned=0}if(e.hp<=0)this.killEnemy(e)}
      compact(this.enemies,e=>e.alive);
      for(const t of this.towers){t.cooldown-=sm;if(t.cooldown<=0){const e=this.target(t);if(e){this.shoot(t,e);t.cooldown=t.fireRate}}}
      const maxX=this.map.width*TILE+200,maxY=this.map.height*TILE+200,piercing={piercing:1,laser:1,reflect:1};for(const p of this.projectiles){if(p.hit)continue;p.x+=p.vx*sm;p.y+=p.vy*sm;if(p.x<-200||p.y<-200||p.x>maxX||p.y>maxY){p.hit=true;continue}if(p.tower.effect==='trail')this.trails.push({x:p.x,y:p.y,color:p.color,size:3+Math.random()*2,life:12,maxLife:12});let hit=null;if(p.target?.alive&&!p.hitList?.has(p.target)&&this.distSq(p,p.target)<256)hit=p.target;else if(!p.target||piercing[p.tower.effect])for(const e of this.enemies)if(e.alive&&!p.hitList?.has(e)&&this.distSq(p,e)<196){hit=e;break}if(hit){if(piercing[p.tower.effect]){p.hitList=p.hitList||new Set();p.hitList.add(hit);if(p.hitList.size>=(p.tower.pierceCount||3))p.hit=true}else p.hit=true;effects.apply[p.tower.effect]?.(this,p,hit)}}compact(this.projectiles,p=>!p.hit);
      for(const z of this.aoeZones){z.duration-=sm;z.tickTimer-=sm;if(z.effect==='radiation'&&z.radius<z.maxRadius)z.radius=Math.min(z.maxRadius,z.radius+z.expandRate*sm);if(z.tickTimer<=0){z.tickTimer=z.tickInterval||30;for(const e of this.enemies)if(e.alive&&this.distSq(z,e)<z.radius*z.radius){if(z.effect==='web'){e.slowed=Math.max(e.slowed,40);if(z.slowAmount)e.slowFactor=Math.min(e.slowFactor??1,1-z.slowAmount)}else{e.hp-=z.damage;e.burning=60;e.burnDmg=Math.floor(z.damage*.3);this.spawnParticles(e.x,e.y,'#ff4422',3);if(e.hp<=0)this.killEnemy(e)}}}}compact(this.aoeZones,z=>z.duration>0);
      for(const p of this.particles){p.x+=p.vx*sm;p.y+=p.vy*sm;p.life-=sm}compact(this.particles,p=>p.life>0);for(const p of this.trails)p.life-=sm;compact(this.trails,p=>p.life>0);for(const p of this.chains)p.life-=sm;compact(this.chains,p=>p.life>0);for(const p of this.starEffects)p.life-=sm;compact(this.starEffects,p=>p.life>0);this.speed=this.game.speedBase+(this.round-1)*this.game.speedGrowth
    }
    tile(c,r,x,y,s){const v=this.map.tiles[r][c];if(v===TILES.PATH||v===TILES.START||v===TILES.END){ctx.fillStyle='#5a4a3a';ctx.fillRect(x,y,s,s);ctx.fillStyle='#6b5b4b';ctx.fillRect(x+2,y+2,s-4,s-4);ctx.fillStyle='#3a2a1a';ctx.fillRect(x,y+s-3,s,3);ctx.fillStyle='#7a6a5a';ctx.fillRect(x,y,s,2)}else if(v===TILES.BLOCK){ctx.fillStyle='#3a4a3a';ctx.fillRect(x,y,s,s);ctx.fillStyle='#5a5a4a';ctx.fillRect(x+4,y+4,s-8,s-8);ctx.fillStyle='#6a6a5a';ctx.fillRect(x+6,y+6,s-12,s-12)}else{ctx.fillStyle=(c+r)%2?'#335533':'#3a5533';ctx.fillRect(x,y,s,s);ctx.strokeStyle='#ffffff0a';ctx.strokeRect(x,y,s,s)}}
    draw(){
      ctx.fillStyle='#0a0a15';ctx.fillRect(0,0,canvas.width,canvas.height);const z=this.camera.zoom,s=TILE*z,a=this.world(0,0),b=this.world(canvas.width,canvas.height);for(let r=Math.max(0,Math.floor(a.y/TILE)-1);r<=Math.min(this.map.height-1,Math.ceil(b.y/TILE)+1);r++)for(let c=Math.max(0,Math.floor(a.x/TILE)-1);c<=Math.min(this.map.width-1,Math.ceil(b.x/TILE)+1);c++){const p=this.screen(c*TILE,r*TILE);this.tile(c,r,p.x,p.y,s)}
      for(const zone of this.aoeZones){const p=this.screen(zone.x,zone.y),r=zone.radius*z,alpha=zone.duration/zone.maxDuration*.5,g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,`rgba(255,100,30,${alpha})`);g.addColorStop(.7,`rgba(255,60,10,${alpha*.5})`);g.addColorStop(1,'rgba(255,20,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.fill()}
      for(const e of this.chains){const a=this.screen(e.x1,e.y1),b=this.screen(e.x2,e.y2);ctx.strokeStyle=`rgba(136,204,255,${e.life/e.maxLife})`;ctx.lineWidth=2*z;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo((a.x+b.x)/2+(Math.random()-.5)*20*z,(a.y+b.y)/2+(Math.random()-.5)*20*z,b.x,b.y);ctx.stroke()}
      for(const e of this.starEffects){const p=this.screen(e.x,e.y),alpha=e.life/e.maxLife;ctx.strokeStyle=`rgba(255,230,120,${alpha})`;ctx.beginPath();for(let i=0;i<10;i++){const r=(i%2?11:22)*z,a=-Math.PI/2+i*Math.PI/5,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.stroke()}
      for(const t of this.towers){const p=this.screen(t.x,t.y),sz=TILE*z;window.NimTD.towerModels.render(ctx,p,sz,t);if(t===this.selectedTower){ctx.strokeStyle='#ffffff66';ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(p.x,p.y,t.range*z,0,TAU);ctx.stroke();ctx.setLineDash([])}}
      for(const e of this.enemies){const p=this.screen(e.x,e.y),sz=e.size*z;ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(p.x,p.y+sz*.3,sz*.8,sz*.3,0,0,TAU);ctx.fill();window.NimTD.enemyModels.render(ctx,p,sz,e);ctx.fillStyle='#333';ctx.fillRect(p.x-sz*.6,p.y-sz*1.15,sz*1.2,4*z);ctx.fillStyle='#55ee66';ctx.fillRect(p.x-sz*.6,p.y-sz*1.15,sz*1.2*Math.max(0,e.hp/e.maxHp),4*z)}
      for(const p of this.projectiles){const q=this.screen(p.x,p.y),sz=p.size*z;ctx.drawImage(projectileSprite(p.color),q.x-sz*2,q.y-sz*2,sz*4,sz*4)}for(const p of [...this.trails,...this.particles]){const q=this.screen(p.x,p.y),sz=p.size*z;ctx.globalAlpha=p.life/p.maxLife;ctx.drawImage(particleSprite(p.color),q.x-sz,q.y-sz,sz*2,sz*2)}ctx.globalAlpha=1;
      if(this.selectedType&&this.inside(this.mouse.col,this.mouse.row)){const p=this.screen(this.mouse.col*TILE,this.mouse.row*TILE);ctx.fillStyle=this.canBuild(this.mouse.col,this.mouse.row)?'#00ff6444':'#ff000055';ctx.fillRect(p.x,p.y,s,s)}
      const afford=Object.values(this.defs).map(d=>this.gold>=d.cost?1:0).join('')+(this.selectedTower?(this.selectedTower.level<4&&this.gold>=this.defs[this.selectedTower.type].upgradeCosts[this.selectedTower.level]?'u':'n'):'');
      if(afford!==this.affordKey){this.affordKey=afford;this.panel()}
      id('lives').textContent=`Lives ${this.lives}`;id('score').textContent=`Score ${this.score}`;id('gold').textContent=`Gold ${this.gold}`;id('round-info').textContent=`${this.map.name||'Map'} | Round ${Math.min(this.round,this.game.waves)}/${this.game.waves}`;id('speed-indicator').textContent=`Speed ${this.speed.toFixed(1)}x`;
      if(this.over){ctx.fillStyle='#000b';ctx.fillRect(0,0,canvas.width,canvas.height)}
    }
    loop(){this.update();this.draw();requestAnimationFrame(()=>this.loop())}
  }
  const session=getSession();
  if(session.mode==='normal'&&!(session.stage>=1&&session.stage<=NORMAL_STAGES))session.stage=1;
  if(session.mode==='seed'&&!session.seed)session.seed=mapGen.randomSeed(session.charset||'both');
  window.NimTD.game=new Game(getConfig(session),session);
})();
