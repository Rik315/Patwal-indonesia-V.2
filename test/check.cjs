const fs = require('fs'),
  vm = require('vm'),
  assert = require('node:assert/strict')
process.chdir(__dirname + '/..')
const THREE = require('three')
let nodes = {}
function element() {
  return {
    classList: { toggle() {}, remove() {} },
    addEventListener() {},
    getBoundingClientRect() {
      return { width: 980, height: 790 }
    },
    showModal() {
      this.open = true
    },
    close() {
      this.open = false
    },
    querySelector: () => element(),
    append() {},
    replaceChildren() {},
    getContext() {
      return new Proxy(
        {
          createRadialGradient: () => ({ addColorStop() {} }),
          createLinearGradient: () => ({ addColorStop() {} }),
        },
        { get: (obj, k) => obj[k] || (() => {}) },
      )
    },
  }
}
const sandbox = {
  console,
  THREE: {
    ...THREE,
    WebGLRenderer: class {
      shadowMap = {}
      setSize() {}
      setPixelRatio() {}
      render(s, c) {
        s.updateMatrixWorld()
        c.updateMatrixWorld()
      }
    },
  },
  document: {
    getElementById: (k) => (nodes[k] ??= element()),
    createElement: element,
    querySelectorAll: () => [],
  },
  window: { addEventListener() {} },
  matchMedia: () => ({ matches: false }),
  performance,
  requestAnimationFrame() {},
  innerWidth: 1440,
  innerHeight: 790,
  devicePixelRatio: 1,
  assert,
}
vm.createContext(sandbox)
const run = (s) => vm.runInContext(s, sandbox)
for (const f of ['data', 'models', 'city', 'district', 'simulation', 'director', 'game'])
  vm.runInContext(fs.readFileSync(f + '.js', 'utf8'), sandbox, { filename: f + '.js' })
run('frame(1)')
if (require.main !== module) module.exports = { run, sandbox }
else
  run(`
let n=0;
for(let p of [0,1]){
 chooseRole(p);
 for(let i=0;i<fleets[p].length;i++){
 cfg.car[p]=i;menu();frame(1);
 const bbox=new T.Box3().setFromObject(car);
 assert(Number.isFinite(bbox.min.x)&&bbox.max.y>1);
 }
 for(let i=0;i<6;i++){
 if(!p&&[3,4].includes(i))continue;
 cfg.mission=i;cfg.sky=i%4;menu();startGame();skipIntro();
 for(let j=0;j<4;j++){frame(last+33);assert(cam.position.length()>0);action('c')}
 if(p){for(let k of ['1','2','5','l'])action(k);assert.equal(game.siren,1)}
 else{action('x');assert.equal(game.indicator,'x')}
 if(game.free){keys.w=true;for(let f=0;f<120;f++)step(game,1/60);assert(game.z>40)}
 else {action('g');for(let f=0;f<12000&&!game.done;f++)step(game,1/60);
 assert(game.done,'gagal '+missions[i][0]);assert(dist(game,game.at(game.len))<7);finish(game)}
 console.log('OK',p,i,game.time.toFixed(1));n++;exitGame()
 }
}
assert.equal(n,10);
assert.equal(cfg.history.length,8);
cfg.timed=true;cfg.pat=1;cfg.density=12;cfg.rain=true
for (cfg.city of [0,1]) for(cfg.origin of [0,1,2]){
 changeCity()
 for(cfg.mission of [0,1,2,3,4]){
  const path=missions[cfg.mission][1]
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i], [a,b]=path[i-1]
    assert.equal(Math.abs(x-a)+Math.abs(z-b),1)
    if(i>1)assert.notDeepEqual(path[i],path[i-2])
  }
  const trip=createGame()
  assert.equal(trip.x,path[0][0]*160+3.5)
  if(cfg.city===1&&cfg.mission===1)assert(trip.path.every(p=>Math.hypot(p.x+320,p.z-320)>6.44),'GPS crosses the HI fountain')
  trip.auto=true
  for(let f=0;f<=trip.limit*60&&!trip.done;f++)step(trip,1/60)
  assert(trip.done&&!trip.failed&&trip.usedAssist,'rute '+[cfg.city,cfg.origin,cfg.mission])
  assert(dist(trip,trip.at(trip.len))<7)
 }
}
const timeout=createGame();timeout.time=timeout.limit;step(timeout,1/60);assert(timeout.failed&&timeout.done)
cfg.timed=false;cfg.mission=0
function braking(rain){
 cfg.rain=rain
 const car=createGame();car.v=14;car.traffic=[];keys[' ']=true
 for(let i=0;i<200&&car.v>0;i++)step(car,1/60)
 keys[' ']=false
 return car.z-38
}
assert(braking(true)>braking(false)*1.25,'Wet road braking distance')
menu();startGame();skipIntro();game.done=true;frame(last+20)
assert(game.arriving&&game.intro===0);frame(last+20);skipIntro();frame(last+20)
assert(game.arrived&&paused)
console.log('Wet braking and arrival OK')
console.log('30 timed routes, rain, timeout OK')
console.log('13 vehicles, 10 role/route scenarios, four cameras. Logic and geometry only.');`)
