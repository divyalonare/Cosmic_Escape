const test = require('node:test');
const assert = require('node:assert/strict');
const { GameEngine } = require('../dist/tests/engine/game-engine');
const { levelAt } = require('../dist/tests/game-config');
const { Crystal } = require('../dist/tests/entities/crystal');
const { PowerUp } = require('../dist/tests/entities/power-up');
const { Asteroid } = require('../dist/tests/entities/asteroid');

function flight() {
  // Drive game time directly, without a browser or random obstacles.
  global.requestAnimationFrame = () => 1;
  global.cancelAnimationFrame = () => {};
  const noop = () => {};
  const g = new GameEngine({}, noop, stats => g.snapshot = stats, noop, noop);
  g.start();
  g.spawner.update = g.spawner.spawnPower = g.spawner.spawnCrystal = noop;
  g.advance = ticks => { for (let n = 0; n < ticks; n++) g.update(.01); };
  g.catchPower = kind => g.pickups.push(Object.assign(new PowerUp(kind,180), {y:560}));
  g.hit = () => g.asteroids.push(Object.assign(new Asteroid(180,20,100,1), {y:560}));
  return g;
}

test('level boundaries and final cap', () => {
  for (let i=1; i<7; i++) {
    assert.equal(levelAt(i*30-.01), i);
    assert.equal(levelAt(i*30), i+1);
  }
  assert.equal(levelAt(900), 7);
});

test('damage cooldown, shield and maximum lives', () => {
  const g = flight();
  g.hit(); g.hit(); g.advance(1);
  assert.equal(g.player.lives, 2);
  g.advance(160);
  g.catchPower('shield'); g.hit(); g.advance(1);
  assert.equal(g.player.lives, 2);
  g.catchPower('life'); g.catchPower('life'); g.advance(1);
  assert.equal(g.player.lives, 3);
  g.advance(510); g.hit(); g.advance(1);
  assert.equal(g.player.lives, 2);
});

test('slow motion halves asteroid speed without slowing scoring', () => {
  const g = flight();
  g.catchPower('slow');
  const rock = new Asteroid(30,20,100,1);
  g.asteroids.push(rock);
  g.advance(100);
  assert.equal(rock.y, 30);
  assert.equal(g.snapshot.score, 10);
});

test('magnet and double score combine and expire without losing points', () => {
  const g = flight();
  g.catchPower('double'); g.catchPower('magnet');
  g.crystals.push(Object.assign(new Crystal(270,100), {y:520}));
  g.advance(101);
  assert.equal(g.snapshot.score,120);
  assert.equal(g.snapshot.crystals,1);
  g.advance(1000);
  assert.equal(g.snapshot.score,310);
  assert.deepEqual(g.snapshot.active,[]);
});

test('resume preserves a flight and restart clears it', () => {
  const g = flight();
  g.catchPower('magnet'); g.advance(220);
  const before = g.snapshot;
  g.stop(); g.resume();
  assert.equal(g.snapshot, before);
  assert.equal(g.expires.size,1);
  g.stop(); g.start();
  assert.deepEqual(g.snapshot, {score:0,seconds:0,crystals:0,level:1,active:[]});
});

const { Mission } = require('../dist/tests/mission');
test('escape requires surviving the final frame and records damage', () => {
  const g = flight();
  g.mission = new Mission(1);
  g.hit();
  g.advance(1);
  assert.equal(g.mission.damaged, true);
  g.player.lives = 0;
  g.update(20);
  assert.equal(g.mission.won, false);
  const escape = new Mission(1);
  escape.update(.01,20,{lives:1},0);
  assert.equal(escape.won,true);
});

test('missed pods allow recovery and invalidate the perfect rescue', () => {
  const g = flight();
  const m = new Mission(2);
  m.target = {x:50,y:661,radius:18};
  m.update(.01,5,g.player,0);
  assert.equal(m.missed,true);
  for (let i=1;i<=3;i++) {
    m.target = {x:g.player.x,y:g.player.y,radius:18};
    m.update(.01,5+i,g.player,0);
    assert.equal(m.won,i===3);
  }
});

test('beacon requires four crystals and expires at the deadline', () => {
  const g = flight();
  for (const time of [40,45.01]) {
    const m = new Mission(3);
    m.update(.01,30,g.player,3);
    assert.equal(m.target,undefined);
    m.update(.01,31,g.player,4);
    assert.equal(m.target.beacon,true);
    Object.assign(m.target,{x:g.player.x,y:g.player.y});
    m.update(.01,time,g.player,4);
    assert.equal(m.won,time<45);
    assert.equal(m.done,true);
  }
});

const {readProgress, canFly, chapterFinished} = require('../dist/tests/chapters');
test('legacy saves retain progress, intro and unique medals', () => {
  for (let completed = 0; completed <= 3; completed++) {
    const data = {completed, earned:[0,2,2,99], introSeen:true};
    assert.deepEqual(readProgress(JSON.stringify(data), true, 5), {...data, earned:[0,2]});
  }
});
test('campaign saves cannot skip missions or launch draft flights', () => {
  assert.equal(readProgress('{"cleared":[1,3,4]}',false,5).completed,1);
  assert.equal(readProgress('{"cleared":[1,2,3]}',false,5).completed,3);
  assert.equal(canFly(2,0),false);
  assert.equal(canFly(2,1),true);
  assert.equal(canFly(4,2),false);
  assert.equal(canFly(4,3),true);
  assert.equal(canFly(5,3),false);
  assert.equal(canFly(5,4),true);
  assert.equal(canFly(6,5),true);
  assert.equal(canFly(7,5),false);
  assert.equal(canFly(7,6),true);
  assert.equal(chapterFinished(2),false);
  assert.equal(chapterFinished(3),true);
});

test('Lunar Approach requires five cells, fuel and a surviving pilot', () => {
  for (const count of [4,5]) {
    const m = new Mission(4);
    const p = {x:180,y:555,lives:3};
    for (let i=1;i<=count;i++) {
      m.target = {x:p.x,y:p.y,radius:18,beacon:false};
      m.update(0,i,p,0);
      assert.equal(m.won,false);
    }
    assert.equal(m.fuel,100);
    m.update(.02,60.01,p,0);
    assert.equal(m.won,count===5);
    assert.equal(m.done,true);
  }
  const dry = new Mission(4);
  dry.update(40,40,{lives:3},0);
  assert.equal(dry.done,true);
  assert.equal(dry.won,false);
});

test('quick keyboard taps move once and held keys stop on release', () => {
  const g = flight();
  const x = g.player.x;
  g.beginKeyPress(-1);
  g.advance(6);
  const left = g.player.x;
  assert.ok(left < x);
  g.advance(10);
  assert.equal(g.player.x,left);
  g.beginKeyPress(1);
  g.setDirection(1);
  g.advance(10);
  g.setDirection(0);
  const right = g.player.x;
  assert.ok(right > x);
  g.advance(10);
  assert.equal(g.player.x,right);
  g.beginKeyPress(-1);
  g.cancelKeyPress();
  g.advance(10);
  assert.equal(g.player.x,right);
});

test('Silent Outpost requires scanning, recharge and five files', () => {
  const m = new Mission(5);
  const p = {x:180,y:555,lives:3};
  let time = 0;
  assert.equal(m.target,undefined);
  for (let scan=0;scan<3;scan++) {
    assert.ok(m.scan());
    assert.equal(m.scan(),false);
    for(let tick=0;tick<400 && !m.done;tick++){
      if(m.target) p.x=m.target.x;
      time+=.05;
      m.update(.05,time,p,0);
      if(tick===110) {
        assert.equal(m.target,undefined);
        assert.equal(m.scan(),false);
      }
    }
  }
  assert.equal(m.fragments,5);
  assert.ok(m.won);
  assert.equal(m.scan(),false);
});
test('a missed scan expires and timeout fails the mission',()=>{
  const m=new Mission(5);
  m.scan();
  m.update(5,5,{lives:3});
  assert.equal(m.target,undefined);
  assert.equal(m.cooldown,12);
  m.update(12,17,{lives:3});
  assert.ok(m.scan());
  m.update(.05,75,{lives:3,x:0,y:0});
  assert.ok(m.done);
  assert.equal(m.won,false);
});

test('combat auto-fire clears the patrol and all four boss phases within time', () => {
  for (const id of [6,7]) {
    const m = new Mission(id), p = flight().player, phases = new Set();
    const b=m.combat;
    for(let tick=1;tick<=m.spec.limit*20 && !m.done;tick++) {
      phases.add(b.phase);
      p.x = b.drones[0]?.x ?? b.x;
      m.update(.05,tick/20,p,0,true);
    }
    assert.ok(m.won);
    if(id===7) assert.deepEqual([...phases],[1,2,3,4]);
    else assert.equal(b.kills,15);
  }
});
test('EMP clears shots and cancels the sweep, then recharges',()=>{
  const m=new Mission(7), p=flight().player, b=m.combat;
  b.shots.push({x:p.x,y:p.y,dx:0,dy:0});
  b.beam=2;
  assert.ok(m.emp());
  assert.equal(b.shots.length,0);
  assert.equal(b.beam,0);
  m.update(.05,.05,p,0);
  assert.equal(b.time,0);
  assert.equal(m.emp(),false);
  for(let i=1;i<=361;i++)m.update(.05,i*.05,p,0,true);
  assert.ok(m.emp());
});
test('final phase rejects wing hits and enemy shots damage hull',()=>{
  const m=new Mission(7), p=flight().player, b=m.combat;
  b.hp=160;
  b.lasers.push({x:225,y:185});
  b.shots.push({x:p.x,y:p.y,dx:0,dy:0});
  m.update(.01,.01,p,0);
  assert.equal(b.hp,160);
  assert.equal(p.lives,2);
  assert.ok(m.damaged);
  m.update(.01,151,p,0);
  assert.ok(m.done && !m.won);
});

const {Assault} = require('../dist/tests/assault');
test('assault moves diagonally at constant speed and stays on the field',()=>{
  const g=new Assault();
  g.keys.add('KeyW');g.keys.add('ArrowLeft');g.update(.01);
  assert.ok(Math.abs(Math.hypot(240-g.player.x,624-g.player.y)-3.8)<.001);
  g.clearInput();g.target={x:-100,y:-100};
  for(let i=0;i<400;i++)g.update(.01);
  assert.deepEqual(g.player,{x:22,y:48});
});
test('assault cycles formations, fires, dives and limits damage during protection',()=>{
  const g=new Assault();
  g.player.x=22;
  for(const count of [7,10,15]){
    assert.equal(g.aliens.length,count);
    for(let i=0;i<440;i++)g.update(.01);
    assert.ok(g.aliens.some(a=>a.dive>0));
    assert.ok(g.bolts.length && g.shots.length);
    g.aliens=g.aliens.slice(0,1);
    const a=g.aliens[0];a.dive=0;a.hp=1;g.update(.01);
    g.bolts.push({x:a.x,y:a.y+7,vx:0,vy:-710});
    g.update(.01);assert.equal(g.aliens.length,0);
    for(let i=0;i<135;i++)g.update(.01);
    g.hp=100;
  }
  g.grace=0;g.shots=[0,1].map(()=>({...g.player,vx:0,vy:0}));
  g.update(.01);assert.equal(g.hp,80);
});
