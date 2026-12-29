const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
process.chdir(__dirname+'/..');
const THREE=require('../vendor/three.min.js');
let nodes={};
function element(){return {classList:{toggle(){},remove(){}},addEventListener(){},getBoundingClientRect(){return {width:980,height:790}},showModal(){this.open=true},close(){this.open=false},querySelector:()=>element(),append(){},replaceChildren(){},getContext(){return new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(obj,k)=>obj[k]||(()=>{})})}}}
const sandbox={console,THREE:{...THREE,WebGLRenderer:class{shadowMap={};setSize(){}setPixelRatio(){}render(s,c){s.updateMatrixWorld();c.updateMatrixWorld()}}},document:{getElementById:k=>nodes[k]??=element(),createElement:element,querySelectorAll:()=>[]},window:{addEventListener(){}},matchMedia:()=>({matches:false}),performance,requestAnimationFrame(){},innerWidth:1440,innerHeight:790,devicePixelRatio:1,assert};
vm.createContext(sandbox);
const run=s=>vm.runInContext(s,sandbox);
for(const f of ['data','models','city','simulation','game'])vm.runInContext(fs.readFileSync(f+'.js','utf8'),sandbox,{filename:f+'.js'});
run('frame(1)');
if(require.main!==module)module.exports={run,sandbox};
else run(`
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
 cfg.mission=i;cfg.sky=i%4;menu();startGame();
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
console.log('12 vehicles, 10 role/route scenarios, four cameras. Logic and geometry only.');`)
