(function () {
  // Enemy archetypes. Stats scale with wave progress p = round / waves:
  // value(p) = base + growth * p, then hp is multiplied by the round/difficulty modifier.
  // unlockRound gates when the type joins the spawn pool; bossEvery > 0 means the type
  // only spawns on rounds divisible by that number (like the classic every-5th-round boss).
  const enemies = {
    basic:{name:'Runner',color:'#ff4444',size:8,hp:30,hpGrowth:300,speed:1.2,speedGrowth:1,gold:5,goldGrowth:15,score:10,scoreGrowth:20,unlockRound:1,bossEvery:0,description:'Standard creep'},
    fast:{name:'Sprinter',color:'#ffaa00',size:6,hp:15,hpGrowth:150,speed:2.5,speedGrowth:1.8,gold:8,goldGrowth:20,score:15,scoreGrowth:25,unlockRound:3,bossEvery:0,description:'Low HP, high speed'},
    tank:{name:'Tank',color:'#8844ff',size:13,hp:120,hpGrowth:800,speed:.7,speedGrowth:.3,gold:15,goldGrowth:30,score:25,scoreGrowth:40,unlockRound:6,bossEvery:0,description:'Slow armored bruiser'},
    healer:{name:'Healer',color:'#44ff88',size:9,hp:50,hpGrowth:350,speed:1,speedGrowth:.6,gold:20,goldGrowth:35,score:30,scoreGrowth:45,unlockRound:12,bossEvery:0,heals:true,healAmount:3,healAmountGrowth:10,healRange:80,description:'Heals nearby creeps'},
    boss:{name:'Boss',color:'#ff0066',size:18,hp:500,hpGrowth:3000,speed:.5,speedGrowth:.3,gold:50,goldGrowth:100,score:100,scoreGrowth:200,unlockRound:1,bossEvery:5,description:'Appears every 5th round'}
  };
  window.NimTD = { ...(window.NimTD || {}), enemies };
})();
