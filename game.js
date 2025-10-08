const CONFIG = {
    spawnInterval: 900,
    gravity: 0.35,
    fruitRadius: 22,
    bombRadius: 20,
    comboTimeout: 700
};
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const gameContainer = document.getElementById('game'); // thêm dòng này
const W = canvas.width, H = canvas.height;

let scoreEl = document.getElementById('score');
let livesEl = document.getElementById('lives');
let menu = document.getElementById('menu');
let startBtn = document.getElementById('startBtn');

let lastTime = 0, spawnTimer = 0;
let gameRunning = false;
let fruits = [], particles = [];
let pointer = { down: false, points: [] };
let score = 0, lives = 3, difficultyMultiplier = 1;
let lastComboTime = 0;

// ===================== HÀM TIỆN ÍCH =====================
function rand(min,max){return Math.random()*(max-min)+min;}
function now(){return performance.now();}
function dist(x1,y1,x2,y2){return Math.hypot(x2-x1,y2-y1);}
function hexToRGBA(hex,a){
    if(hex[0]==='#')hex=hex.slice(1);
    const r=parseInt(hex.slice(0,2),16),
        g=parseInt(hex.slice(2,4),16),
        b=parseInt(hex.slice(4,6),16);
    return `rgba(${r},${g},${b},${a})`;
}

// ===================== LỚP TRÁI CÂY / BOM =====================
class Fruit {
    constructor(x,y,vx,vy,type='fruit'){
        this.x=x;this.y=y;this.vx=vx;this.vy=vy;this.type=type;
        this.radius=(type==='fruit')?CONFIG.fruitRadius:CONFIG.bombRadius;
        this.alive=true;this.sliced=false;
        this.rotation=rand(-0.2,0.2);this.spin=rand(-0.05,0.05);
        if(type==='fruit'){
            const colors=['#ff4d4d','#ffd24d','#7ed957','#ff8fb1','#6ad0ff'];
            this.color=colors[Math.floor(rand(0,colors.length))];
        } else this.color='#222';
    }

    update(dt){
        this.vy+=CONFIG.gravity*dt;
        this.x+=this.vx*dt;this.y+=this.vy*dt;this.rotation+=this.spin*dt;
        if(this.y-this.radius>H+50){
            this.alive=false;
            if(!this.sliced && this.type==='fruit') loseLife();
        }
    }

    draw(ctx){
        ctx.save();
        ctx.translate(this.x,this.y);
        ctx.rotate(this.rotation);

        ctx.beginPath();
        ctx.ellipse(0,this.radius+8,this.radius*0.9,this.radius*0.35,0,0,Math.PI*2);
        ctx.fillStyle='rgba(0,0,0,0.15)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0,0,this.radius,0,Math.PI*2);
        if(this.type==='fruit'){
            ctx.fillStyle=this.color;ctx.fill();
            ctx.beginPath();
            ctx.ellipse(-this.radius*0.35,-this.radius*0.35,this.radius*0.35,this.radius*0.18,0,0,Math.PI*2);
            ctx.fillStyle='rgba(255,255,255,0.35)';ctx.fill();
        } else {
            ctx.fillStyle='#111';ctx.fill();
            ctx.beginPath();
            ctx.arc(-this.radius*0.2,-this.radius*0.2,this.radius*0.45,0,Math.PI*2);
            ctx.fillStyle='#8b0000';ctx.fill();
            ctx.beginPath();
            ctx.moveTo(this.radius*0.7,-this.radius*0.9);
            ctx.lineTo(this.radius*1.4,-this.radius*1.6);
            ctx.strokeStyle='#b8860b';ctx.lineWidth=3;ctx.stroke();
        }
        ctx.restore();
    }
}

// ===================== XỬ LÝ CHUỘT / CẢM ỨNG =====================
function addPointerPoint(x,y){
    const t=now();
    pointer.points.push({x,y,t});
    if(pointer.points.length>40)pointer.points.shift();
}

canvas.addEventListener('mousedown',e=>{
    pointer.down=true;pointer.points=[];addPointerPoint(e.offsetX,e.offsetY);
});
window.addEventListener('mouseup',()=>{pointer.down=false;setTimeout(()=>pointer.points=[],100);});
canvas.addEventListener('mousemove',e=>{if(pointer.down)addPointerPoint(e.offsetX,e.offsetY);});

canvas.addEventListener('touchstart',e=>{
    e.preventDefault();pointer.down=true;pointer.points=[];
    const t=e.touches[0],rect=canvas.getBoundingClientRect();
    addPointerPoint(t.clientX-rect.left,t.clientY-rect.top);
});
window.addEventListener('touchend',()=>{pointer.down=false;setTimeout(()=>pointer.points=[],100);});
canvas.addEventListener('touchmove',e=>{
    e.preventDefault();if(!pointer.down)return;
    const t=e.touches[0],rect=canvas.getBoundingClientRect();
    addPointerPoint(t.clientX-rect.left,t.clientY-rect.top);
});

// ===================== GAME LOGIC =====================
function spawnEntity(){
    const isBomb=Math.random()<0.12;
    const x=rand(60,W-60),y=H+30;
    const vx=rand(-2.2,2.2)*difficultyMultiplier;
    const vy=rand(-11.5,-14.5)*difficultyMultiplier;
    const type=isBomb?'bomb':'fruit';
    fruits.push(new Fruit(x,y,vx,vy,type));
}

function loseLife(){
    lives=Math.max(0,lives-1);
    livesEl.textContent='Lives: '+lives;
    if(lives<=0)endGame();
}

function endGame(){
    gameRunning=false;
    gameContainer.className = "state-over"; // đổi nền sang game over

    menu.style.display='block';
    menu.innerHTML=`<h1>Game Over 💥</h1>
      <div class="small">Điểm của bạn: <strong>${score}</strong></div>
      <div style="margin-top:12px;"><button id="startBtn2">Chơi lại</button></div>`;
    document.getElementById('startBtn2').addEventListener('click',startGame);
}

function startGame(){
    gameContainer.className = "state-playing"; // đổi nền sang đang chơi
    menu.style.display='none';
    fruits=[];pointer.points=[];
    score=0;scoreEl.textContent='Score: 0';
    lives=3;livesEl.textContent='Lives: 3';
    lastTime=now();gameRunning=true;difficultyMultiplier=1;
    requestAnimationFrame(loop);
}

function processSlices(){
    if(pointer.points.length<2)return;
    const pts=pointer.points.slice(-12);
    for(let s=0;s<pts.length-1;s++){
        const A=pts[s],B=pts[s+1];
        for(let i=fruits.length-1;i>=0;i--){
            const f=fruits[i];
            if(!f.alive||f.sliced)continue;
            if(lineIntersectsCircle(A.x,A.y,B.x,B.y,f.x,f.y,f.radius)){
                f.sliced=true;f.alive=false;
                if(f.type==='bomb'){
                    lives=Math.max(0,lives-2);
                    livesEl.textContent='Lives: '+lives;
                    spawnExplosion(f.x,f.y);
                    if(lives<=0)endGame();
                } else {
                    const nowt=now();
                    let combo=1;
                    if(nowt-lastComboTime<CONFIG.comboTimeout)combo=2;
                    lastComboTime=nowt;
                    score+=10*combo;
                    scoreEl.textContent='Score: '+score;
                    spawnJuice(f.x,f.y,f.color);
                }
            }
        }
    }
    if(!pointer.down){
        if(pointer.points.length)pointer.points.shift();
    } else if(pointer.points.length>30){
        pointer.points=pointer.points.slice(-30);
    }
}
function lineIntersectsCircle(x1,y1,x2,y2,cx,cy,r){
    const A={x:x1,y:y1},B={x:x2,y:y2},C={x:cx,y:cy};
    const ABx=B.x-A.x,ABy=B.y-A.y;
    const t=((C.x-A.x)*ABx+(C.y-A.y)*ABy)/(ABx*ABx+ABy*ABy||1);
    const tt=Math.max(0,Math.min(1,t));
    const Px=A.x+ABx*tt,Py=A.y+ABy*tt;
    return dist(Px,Py,C.x,C.y)<=r;
}
function spawnJuice(x,y,color){
    for(let i=0;i<10;i++){
        particles.push({x,y,vx:rand(-3,3),vy:rand(-5,-1),life:rand(400,900),born:now(),color,size:rand(3,6)});
    }
}
function spawnExplosion(x,y){
    for(let i=0;i<22;i++){
        particles.push({x,y,vx:rand(-6,6),vy:rand(-6,2),life:rand(500,1100),born:now(),color:'#ff6b6b',size:rand(4,8)});
    }
}
function loop(){
    const t=now();
    const dt=Math.min(32,t-lastTime)/16.6667;
    lastTime=t;

    if(gameRunning){
        if(!loop._lastSpawn)loop._lastSpawn=t;
        if(t-loop._lastSpawn>CONFIG.spawnInterval/difficultyMultiplier){
            loop._lastSpawn=t;
            const count=(Math.random()<0.15)?2:1;
            for(let i=0;i<count;i++)spawnEntity();
            difficultyMultiplier+=0.003;
        }
    }

    fruits.forEach(f=>f.update(dt));
    fruits=fruits.filter(f=>f.alive);
    particles=particles.filter(p=>{
        const age=t-p.born;
        if(age>p.life)return false;
        p.vy+=CONFIG.gravity*0.15;
        p.x+=p.vx*(dt*0.8);p.y+=p.vy*(dt*0.8);
        return true;
    });

    processSlices();
    ctx.clearRect(0,0,W,H);

    const g=ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'rgba(255,255,255,0.02)');
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);

    fruits.forEach(f=>f.draw(ctx));
    particles.forEach(p=>{
        const age=t-p.born;
        const alpha=1-(age/p.life);
        ctx.beginPath();
        ctx.arc(p.x,p.y,p.size,0,Math.PI*2);
        ctx.fillStyle=hexToRGBA(p.color,alpha);
        ctx.fill();
    });

    drawTrail();
    if(gameRunning)requestAnimationFrame(loop);
}

function drawTrail(){
    const pts=pointer.points;
    if(pts.length<2)return;
    ctx.lineCap='round';ctx.lineJoin='round';
    for(let i=0;i<Math.min(12,pts.length-1);i++){
        const a=pts[pts.length-2-i],b=pts[pts.length-1-i];
        const alpha=(i+1)/12;
        ctx.strokeStyle=`rgba(255,255,255,${0.12*alpha})`;
        ctx.lineWidth=5+(12-i)*1.2;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(pts[pts.length-2].x,pts[pts.length-2].y);
    ctx.lineTo(pts[pts.length-1].x,pts[pts.length-1].y);
    ctx.strokeStyle='rgba(255,255,255,0.95)';
    ctx.lineWidth=2.6;
    ctx.stroke();
}
startBtn.addEventListener('click',startGame);
gameContainer.className = "state-menu";
