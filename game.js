const CONFIG = {
    spawnInterval: 900,
    gravity: 0.35,
    fruitRadius: 22,
    bombRadius: 20,
    maxTrailLen: 12,
    comboTimeout: 700
};
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

let scoreEl = document.getElementById('score');
let livesEl = document.getElementById('lives');
let menu = document.getElementById('menu');
let startBtn = document.getElementById('startBtn');

let lastTime = 0;
let spawnTimer = 0;
let gameRunning = false;
let fruits = [];
let trails = [];
let score = 0;
let lives = 3;
let difficultyMultiplier = 1;

function rand(min, max) { return Math.random()*(max-min)+min; }
function now() { return performance.now(); }
function dist(x1,y1,x2,y2){ return Math.hypot(x2-x1, y2-y1); }

class Fruit {
    constructor(x,y,vx,vy, type='fruit') {
        this.x = x; this.y = y; this.vx = vx; this.vy = vy;
        this.type = type; // 'fruit' or 'bomb'
        this.radius = (type==='fruit')? CONFIG.fruitRadius : CONFIG.bombRadius;
        this.alive = true;
        this.sliced = false;
        this.rotation = rand(-0.2,0.2);
        this.spin = rand(-0.05,0.05);
        this.spawnTime = now();
        // visual color
        if(this.type === 'fruit'){
            const colors = ['#ff4d4d','#ffd24d','#7ed957','#ff8fb1','#6ad0ff'];
            this.color = colors[Math.floor(rand(0,colors.length))];
        } else {
            this.color = '#222';
        }
    }
    update(dt) {
        this.vy += CONFIG.gravity * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.rotation += this.spin * dt;
        // out of bounds -> if not sliced, lose life
        if (this.y - this.radius > H + 50) {
            this.alive = false;
            if (!this.sliced && this.type === 'fruit') {
                loseLife();
            }
        }
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        // shadow
        ctx.beginPath();
        ctx.ellipse(0, this.radius+8, this.radius*0.9, this.radius*0.35, 0, 0, Math.PI*2);
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0,0,this.radius,0,Math.PI*2,true);
        if (this.type === 'fruit') {
            ctx.fillStyle = this.color;
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(-this.radius*0.35, -this.radius*0.35, this,radius*0.35, this.radius*0.18, 0, 0,Math.PI*2);
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fill();
        }else {
            ctx.fillStyle = '#111';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(-this.radius*0.2,0,this.radius*0.2,this.radius*0.45,Math.PI*2,);
            ctx.fillStyle = '#8b0000';
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(this.radius*0.7, -this.radius*0.9);
            ctx.lineTo(this.radius*1.4, -this.radius*1.6);
            ctx.strokeStyle = '#b8860b';
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        ctx.restore();

    }
}
let pointer = {
    down: false,
    points: []
};
function addinterPoint(x,y){
    const t =now();
    pointer.points.push({x,y,t});
    if (pointer.points.length>40) poiner.points.shift();
}
canvas.addEventListener('mousedown', e=>{
    pointer.down = true;
    pointer.points= [];
    addPointerPoint(e.offsetX,e.offsetY);
});
window.addEventListener('mouseup', e=>{
    pointer.down = false;
    setTimeout(()=>pointer.points = [],100);
});
canvas.addEventListener('mousemove', e=>{
  if(pointer.down) addPointerPoint(e.offsetX,e.offsetY);
} );
canvas.addEventListener('touchstart',  e=> {
    e.preventDefault();
    pointer.down = true;
    pointer.points =[];
    const t = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    addPointerPoint(t.clientX-rect.left, t.clientY-rect.top);

});
function lineIntersectsCircle(x1,y1,x2,y2, cx,cy,r){
    const A = {x:x1, y:y1},B = {x:x2,y:y2}, c={x:cx,y:cy};
    const ABx = B.x -A.x, ABy = B.y -A.y;
    const t = ((C.x-A.x)*ABx + (C.y-A.y)*ABy) / (ABx*ABx + ABy*ABy || 1);;
    const tt = Math.max(0, Math.min(1,t));
    const px = A.x +ABx*tt,Py = A.y +ABy*tt;
    return dist(Px,Py,C.x,C.y)<=r;

}
function spawnEntity() {
    const isBomb = Math.random() < 0.12; // 12% bombs
    const x = rand(60, W - 60);
    const y = H + 30;
    const vx = rand(-2.2, 2.2) * difficultyMultiplier;
    const vy = rand(-11.5, -14.5) * difficultyMultiplier;
    const type = isBomb ? 'bomb' : 'fruit';
    fruits.push(new Fruit(x,y,vx,vy,type));
}

function loseLife(){
    lives = Math.max(0, lives-1);
    livesEl.textContent = 'Lives: ' + lives;
    if (lives <= 0) {
        endGame();
    }
}
// Hiển thị Game Over và nút chơi lại
function endGame(){
    gameRunning = false;
    menu.style.display = 'block';
    menu.innerHTML = `<h1>Game Over</h1>
  <div class="small">Điểm của bạn: <strong>${score}</strong></div>
  <div style="margin-top:12px;"><button id="startBtn2">Chơi lại</button></div>`;
    // gắn lại sự kiện cho nút chơi lại
    document.getElementById('startBtn2').addEventListener('click', startGame);
}
// Bắt đầu game: reset trạng thái và gọi loop
function startGame(){
    menu.style.display = 'none';      // ẩn menu
    fruits = [];                      // xóa tất cả entity cũ
    pointer.points = [];              // xóa trail cũ
    score = 0; scoreEl.textContent = 'Score: 0';
    lives = 3; livesEl.textContent = 'Lives: 3';
    spawnTimer = 0;
    lastTime = now();
    gameRunning = true;
    difficultyMultiplier = 1;
    requestAnimationFrame(loop);      // bắt đầu vòng lặp
}
let lastComboTime = 0;
function processSlices() {
    if (pointer.points.length < 2) return;
    const pts = pointer.points.slice(-12);
    for (let s = 0; s < pts.length - 1; s++) {
        const A = pts[s], B = pts[s + 1];
        for (let i = fruits.length - 1; i >= 0; i--) {
            const f = fruits[i];
            if (!f.alive || f.sliced) continue; // bỏ qua đã chết/đã cắt
            if (lineIntersectsCircle(A.x, A.y, B.x, B.y, f.x, f.y, f.radius)) {
                f.sliced = true;
                f.alive = false;
                if (f.type === 'bomb') {
                    lives = Math.max(0, lives - 2);
                    livesEl.textContent = 'Lives: ' + lives;
                    spawnExplosion(f.x, f.y);
                    if (lives <= 0) endGame();
                } else {
                    const nowt = now();
                    let combo = 1;
                    if (nowt - lastComboTime < CONFIG.comboTimeout) {
                        combo = 2;
                    }
                    lastComboTime = nowt;
                    score += 10 * combo;
                    scoreEl.textContent = 'Score: ' + score;
                    spawnJuice(f.x, f.y, f.color);
                }
            }
        }
    }
}
