// arcade-art: 그림을 다시 그린 파일. tools/setup.py 가 원본으로 덮어쓰지 않는다.
/*
    Little JS Breakout Game
    - A simple breakout game
    - Includes sound and particles
    - Control with mouse, touch, or gamepad
*/

'use strict';

// import LittleJS module
import * as LJS from '../littlejs/littlejs.esm.min.js';
import * as GameObjects from './gameObjects.js';
const {vec2} = LJS;

///////////////////////////////////////////////////////////////////////////////
// game objects
export let ball, score, brickCount, paddle;
export const levelSize = vec2(38, 20);

export function changeBrickCount(delta)
{
    brickCount += delta;

    // increase score when brick is destroyed
    if (delta < 0)
        score -= delta;
}

///////////////////////////////////////////////////////////////////////////////
// 그림 (모양만 다룬다. 규칙·충돌과는 상관없다)
// 화면은 1920×1080 고정, 1칸 = 48px. 전부 2D 캔버스에 직접 그린다.
const OUT = '#2f2a55', PI = Math.PI, W = 1920, H = 1080, U = 48;
const ROW = [['#d9b8ff','#a86cf5'], ['#a9b8ff','#6384f7'], ['#9be4f7','#3fb9e0'], ['#aef0a0','#5fcb5a'],
             ['#fff0a0','#ffcc33'], ['#ffc99a','#ff9040'], ['#ffb0c0','#ff5c80']]; // 아래 줄부터
let fxT = 0, lastT = 0, shake = 0, squash = 0, hitFlash = 0, P = [], trail = [], trailCol = '#fff7c2';
let BG, BRICK = [], GLOW, CLOUD, stars = [], clouds = [];

function mk(w, h, fn)
{
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x, w, h);
    return c;
}
function rr(x, l, t, w, h, r)
{
    x.beginPath(); x.moveTo(l+r, t); x.arcTo(l+w, t, l+w, t+h, r); x.arcTo(l+w, t+h, l, t+h, r);
    x.arcTo(l, t+h, l, t, r); x.arcTo(l, t, l+w, t, r); x.closePath();
}
function lg(x, y0, y1, a, b) { const q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
function rowOf(o) { return ROW[Math.max(0, Math.min(6, Math.round(o.pos.y) - 12))]; }

function buildArt()
{
    // 벽돌: 줄마다 한 빛깔, 얼굴 있는 것/없는 것
    for (let i = 0; i < 7; i++)
    for (let f = 0; f < 2; f++)
        BRICK[i*2+f] = mk(104, 60, x =>
        {
            rr(x, 7, 11, 90, 44, 13); x.fillStyle = 'rgba(20,16,60,.35)'; x.fill();           // 그림자
            rr(x, 7, 5, 90, 42, 13); x.fillStyle = lg(x, 5, 47, ROW[i][0], ROW[i][1]); x.fill();
            x.save(); x.clip();
            x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(0, 37, 104, 12);                        // 아래 띠
            x.fillStyle = 'rgba(255,255,255,.55)'; rr(x, 16, 10, 60, 8, 4); x.fill();           // 반짝
            x.restore();
            rr(x, 7, 5, 90, 42, 13); x.lineWidth = 4.5; x.strokeStyle = OUT; x.stroke();
            if (f)
            {
                x.fillStyle = OUT;
                x.beginPath(); x.arc(40, 27, 3.6, 0, 7); x.fill(); x.beginPath(); x.arc(64, 27, 3.6, 0, 7); x.fill();
                x.lineWidth = 3; x.beginPath(); x.arc(52, 29, 6, .15*PI, .85*PI); x.stroke();
                x.fillStyle = 'rgba(255,255,255,.5)';
                x.beginPath(); x.arc(31, 33, 4, 0, 7); x.fill(); x.beginPath(); x.arc(73, 33, 4, 0, 7); x.fill();
            }
        });
    GLOW = mk(120, 120, x =>
    {
        const q = x.createRadialGradient(60, 60, 4, 60, 60, 60);
        q.addColorStop(0, 'rgba(255,250,200,.9)'); q.addColorStop(.4, 'rgba(255,240,170,.35)'); q.addColorStop(1, 'rgba(255,240,170,0)');
        x.fillStyle = q; x.fillRect(0, 0, 120, 120);
    });
    CLOUD = mk(420, 170, x =>
    {
        const bl = [[100,110,56],[190,80,70],[290,100,60],[350,122,38],[50,126,34]];
        x.fillStyle = 'rgba(255,255,255,.9)'; for (const b of bl) { x.beginPath(); x.arc(b[0], b[1], b[2], 0, 7); x.fill(); }
        x.globalCompositeOperation = 'destination-out'; x.fillRect(0, 152, 420, 18);
    });
    // 배경: 노을 하늘·달·언덕·테두리
    BG = mk(W, H, x =>
    {
        const q = x.createLinearGradient(0, 0, 0, H);
        q.addColorStop(0, '#2f2f7a'); q.addColorStop(.45, '#6a55b8'); q.addColorStop(.8, '#d98bc4'); q.addColorStop(1, '#ffc2a8');
        x.fillStyle = q; x.fillRect(0, 0, W, H);
        // 달
        let m = x.createRadialGradient(1600, 610, 30, 1600, 610, 260); m.addColorStop(0, 'rgba(255,245,200,.5)'); m.addColorStop(1, 'rgba(255,245,200,0)');
        x.fillStyle = m; x.fillRect(1340, 350, 520, 520);
        x.beginPath(); x.arc(1600, 610, 78, 0, 7); x.fillStyle = '#fff3c4'; x.fill();
        x.fillStyle = 'rgba(230,200,140,.45)';
        for (const c of [[1570,585,16],[1628,640,11],[1622,580,8]]) { x.beginPath(); x.arc(c[0], c[1], c[2], 0, 7); x.fill(); }
        // 언덕 세 겹과 나무
        const hill = (base, amp, len, ph, col) =>
        {
            x.beginPath(); x.moveTo(0, H);
            for (let k = 0; k <= W; k += 16) x.lineTo(k, base - Math.sin(k/len+ph)*amp - Math.sin(k/len*2.3+ph*2)*amp*.35);
            x.lineTo(W, H); x.closePath(); x.fillStyle = col; x.fill();
        };
        hill(900, 60, 260, .4, '#8f6cc4'); hill(960, 46, 190, 2.1, '#6f58b0');
        for (let i = 0; i < 9; i++)
        {
            const tx = 110 + i*215 + (i%2)*60, ty = 950 - (i%3)*14, r = 30 + (i%3)*9;
            x.fillStyle = '#4a3f8a'; x.fillRect(tx-5, ty, 10, 50);
            x.beginPath(); x.arc(tx, ty - r*.5, r, 0, 7); x.fillStyle = '#5b4a9c'; x.fill();
        }
        hill(1030, 26, 140, 1.2, '#4c4391');
        // 놀이판 테두리
        x.fillStyle = 'rgba(30,26,80,.55)';
        x.beginPath(); x.rect(0, 0, W, H); rr(x, 48, 60, 1824, 1100, 36); x.fill('evenodd');
        rr(x, 48, 60, 1824, 1100, 36); x.lineWidth = 16; x.strokeStyle = OUT; x.stroke();
        x.lineWidth = 7; x.strokeStyle = '#ffd9f0'; x.stroke();
    });
    for (let i = 0; i < 46; i++) stars.push({x: 80 + Math.random()*1760, y: 80 + Math.random()*640, r: 1.5 + Math.random()*3, w: Math.random()*6});
    for (let i = 0; i < 3; i++) clouds.push({x: Math.random()*W, y: 300 + i*150, s: .5 + i*.22, v: 10 + i*7});
}

// 벽돌이 깨질 때 튀는 조각
function burst(px, py, col)
{
    P.push({k: 1, x: px, y: py, r: 40, life: .3, max: .3, col: '#fff'});
    P.push({k: 3, x: px, y: py - 10, vy: -90, life: .7, max: .7, col: col[0]});
    for (let i = 0; i < 9 && P.length < 220; i++)
    {
        const a = Math.random()*6.28, v = 150 + Math.random()*380;
        P.push({k: i%3 ? 0 : 2, x: px + Math.cos(a)*20, y: py + Math.sin(a)*10, vx: Math.cos(a)*v, vy: Math.sin(a)*v - 120,
            r: 7 + Math.random()*9, life: .5 + Math.random()*.35, max: .85, col: i%4 == 3 ? '#fff' : col[i%2], rot: a});
    }
    shake = Math.min(9, shake + 5); hitFlash = 1;
}
function starPath(x, cx, cy, R, r, n, rot)
{
    x.beginPath();
    for (let i = 0; i < n*2; i++) { const a = rot + i*PI/n, q = i%2 ? r : R; x.lineTo(cx + Math.sin(a)*q, cy - Math.cos(a)*q); }
    x.closePath();
}

// 벽돌·막대·공을 손그림으로 바꿔 그린다 (크기와 충돌은 그대로)
// gameObjects.js 와 서로 불러 쓰는 사이라, 엔진이 준비된 뒤(gameInit)에 바꿔 끼운다.
function patchArt()
{
    GameObjects.Brick.prototype.render = function()
    {
        const p = LJS.worldToScreen(this.pos), i = Math.round(this.pos.y) - 12, f = (Math.round(this.pos.x/2) + i) % 2;
        const bob = Math.sin(fxT*2.2 + this.pos.x*.35 + this.pos.y*.5)*2;
        LJS.mainContext.drawImage(BRICK[Math.max(0, Math.min(6, i))*2 + f], p.x - 52, p.y - 26 + bob);
    };
    GameObjects.Paddle.prototype.render = function()
    {
        const x = LJS.mainContext, p = LJS.worldToScreen(this.pos), w = this.size.x*U, sq = squash;
        x.save(); x.translate(p.x, p.y + sq*7); x.scale(1 + sq*.06, 1 - sq*.25);
        x.fillStyle = 'rgba(20,16,60,.35)'; rr(x, -w/2 + 6, -8, w - 4, 34, 17); x.fill();
        rr(x, -w/2, -17, w, 34, 17); x.fillStyle = lg(x, -17, 17, '#ffffff', '#bfe9ff'); x.fill();
        x.save(); x.clip();
        x.fillStyle = '#ff8fb1'; x.fillRect(-w/2, -17, 44, 34); x.fillRect(w/2 - 44, -17, 44, 34);
        x.fillStyle = 'rgba(255,255,255,.7)'; rr(x, -w/2 + 54, -11, w - 108, 7, 3.5); x.fill();
        x.restore();
        rr(x, -w/2, -17, w, 34, 17); x.lineWidth = 5; x.strokeStyle = OUT; x.stroke();
        // 얼굴
        x.fillStyle = OUT; x.beginPath(); x.arc(-14, 1, 3.6, 0, 7); x.fill(); x.beginPath(); x.arc(14, 1, 3.6, 0, 7); x.fill();
        x.lineWidth = 3; x.beginPath(); x.arc(0, 2, 6, .15*PI, .85*PI); x.stroke();
        x.restore();
    };
    GameObjects.Ball.prototype.render = function()
    {
        const x = LJS.mainContext, p = LJS.worldToScreen(this.pos), sp = Math.min(.5, this.velocity.length());
        for (let i = 0; i < trail.length; i++)
        {
            const t = trail[i], f = (i + 1)/trail.length;
            x.globalAlpha = f*.5; x.fillStyle = trailCol; x.beginPath(); x.arc(t.x, t.y, 4 + f*10, 0, 7); x.fill();
        }
        x.globalAlpha = 1;
        x.drawImage(GLOW, p.x - 60, p.y - 60);
        x.save(); x.translate(p.x, p.y); x.rotate(Math.atan2(-this.velocity.y, this.velocity.x)); x.scale(1 + sp*.5, 1 - sp*.3);
        x.beginPath(); x.arc(0, 0, 15, 0, 7);
        const q = x.createRadialGradient(-5, -6, 1, 0, 0, 16); q.addColorStop(0, '#fff'); q.addColorStop(1, '#ffe27a');
        x.fillStyle = q; x.fill(); x.lineWidth = 4; x.strokeStyle = OUT; x.stroke();
        x.restore();
    };
    // 깨질 때·막대에 튈 때 효과만 덧붙인다 (원래 처리는 그대로 부른다)
    const brickHit = GameObjects.Brick.prototype.collideWithObject;
    GameObjects.Brick.prototype.collideWithObject = function(o)
    {
        const p = LJS.worldToScreen(this.pos), col = rowOf(this);
        burst(p.x, p.y, col); trailCol = col[0];
        return brickHit.call(this, o);
    };
    const ballHit = GameObjects.Ball.prototype.collideWithObject;
    GameObjects.Ball.prototype.collideWithObject = function(o)
    {
        const down = this.velocity.y <= 0, r = ballHit.call(this, o);
        if (o == paddle && down && this.velocity.y > 0)
        {
            squash = 1;
            const p = LJS.worldToScreen(this.pos);
            P.push({k: 1, x: p.x, y: p.y + 10, r: 26, life: .25, max: .25, col: '#fff'});
        }
        return r;
    };
}

///////////////////////////////////////////////////////////////////////////////
function gameReset()
{
    // reset game objects
    LJS.engineObjectsDestroy();
    score = 0;
    brickCount = 0;

    // spawn bricks
    const pos = vec2();
    for (pos.x = 4; pos.x <= levelSize.x-4; pos.x += 2)
    for (pos.y = 12; pos.y <= levelSize.y-2; pos.y += 1)
        new GameObjects.Brick(pos);

    // create walls
    new GameObjects.Wall(vec2(-.5,levelSize.y/2),            vec2(1,100)); // left
    new GameObjects.Wall(vec2(levelSize.x+.5,levelSize.y/2), vec2(1,100)); // right
    new GameObjects.Wall(vec2(levelSize.x/2,levelSize.y+.5), vec2(100,1)); // top

    // spawn player paddle
    paddle = new GameObjects.Paddle(vec2(levelSize.x/2-12, 1));

    // reset ball
    ball = 0;
    P.length = 0; trail.length = 0; trailCol = '#fff7c2';
}

///////////////////////////////////////////////////////////////////////////////
function gameInit()
{
    LJS.setCanvasFixedSize(vec2(1920, 1080)); // 1080p
    LJS.setCameraPos(levelSize.scale(.5)); // center camera
    LJS.setCameraScale(48);

    buildArt();
    patchArt();

    // start a new game
    gameReset();
}

///////////////////////////////////////////////////////////////////////////////
function gameUpdate()
{
    // spawn ball
    if (!ball && (LJS.mouseWasPressed(0) || LJS.gamepadWasPressed(0)))
    {
        ball = new GameObjects.Ball(vec2(levelSize.x/2, levelSize.y/2));
        ball.trailEffect.emitRate = 0; // 꼬리는 아래에서 직접 그린다
        trail.length = 0;
    }

    if (ball && ball.pos.y < -1)
    {
        // destroy ball if it goes below the level
        ball.destroy();
        ball = 0;
        shake = 9;
    }

    if (LJS.keyWasPressed('KeyR'))
        gameReset();

    // 공 꼬리 자리 기억
    if (ball)
    {
        const p = LJS.worldToScreen(ball.pos);
        trail.push({x: p.x, y: p.y});
        if (trail.length > 14) trail.shift();
    }
}

///////////////////////////////////////////////////////////////////////////////
function gameUpdatePost()
{

}

///////////////////////////////////////////////////////////////////////////////
function gameRender()
{
    const x = LJS.mainContext, now = performance.now()/1000, dt = Math.min(.05, lastT ? now - lastT : 0);
    lastT = now; fxT += dt;
    shake = Math.max(0, shake - dt*30); squash = Math.max(0, squash - dt*6); hitFlash = Math.max(0, hitFlash - dt*4);

    // 배경
    x.save();
    x.drawImage(BG, 0, 0);
    x.fillStyle = '#fff';
    for (const s of stars)
    {
        x.globalAlpha = .35 + .65*Math.abs(Math.sin(fxT*1.3 + s.w));
        x.beginPath(); x.arc(s.x, s.y, s.r, 0, 7); x.fill();
    }
    for (const c of clouds)
    {
        c.x += c.v*dt; if (c.x > W) c.x = -420*c.s;
        x.globalAlpha = .16; x.drawImage(CLOUD, c.x, c.y, 420*c.s, 170*c.s);
    }
    x.globalAlpha = 1;
    // 여기부터 벽돌·막대·공이 그려진다. 흔들림은 그림에만 준다.
    if (shake > 0) x.translate((Math.random() - .5)*shake*2, (Math.random() - .5)*shake*2);
}

///////////////////////////////////////////////////////////////////////////////
function gameRenderPost()
{
    const x = LJS.mainContext, dt = 1/60;
    // 조각
    for (let i = P.length - 1; i >= 0; i--)
    {
        const p = P[i]; p.life -= dt;
        if (p.life <= 0) { P.splice(i, 1); continue; }
        const f = p.life/p.max;
        x.globalAlpha = Math.min(1, f*1.8);
        if (p.k == 1) { x.lineWidth = 9*f; x.strokeStyle = p.col; x.beginPath(); x.arc(p.x, p.y, p.r*(1.9 - f*1.3), 0, 7); x.stroke(); }
        else if (p.k == 3)
        {
            p.y += p.vy*dt;
            x.font = '900 44px system-ui,"Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
            x.lineWidth = 9; x.strokeStyle = OUT; x.strokeText('+1', p.x, p.y); x.fillStyle = p.col; x.fillText('+1', p.x, p.y);
        }
        else
        {
            p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 1100*dt; p.vx *= .985;
            x.fillStyle = p.col;
            if (p.k == 2) { starPath(x, p.x, p.y, p.r*1.5*f + 2, p.r*.6*f + 1, 4, p.rot + f*5); x.fill(); }
            else { x.save(); x.translate(p.x, p.y); x.rotate(p.rot + f*7); rr(x, -p.r*f, -p.r*f, p.r*2*f, p.r*2*f, p.r*.5*f); x.fill(); x.restore(); }
        }
    }
    x.globalAlpha = 1;
    x.restore(); // 흔들림 끝

    // 점수판
    const pop = 1 + hitFlash*.12, txt = '점수 ' + score;
    x.save(); x.translate(W/2, 97); x.scale(pop, pop);
    x.font = '900 40px system-ui,"Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const tw = Math.max(220, x.measureText(txt).width + 80);
    rr(x, -tw/2, -27, tw, 58, 29); x.fillStyle = 'rgba(20,16,60,.3)'; x.fill();
    rr(x, -tw/2, -31, tw, 58, 29); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = OUT; x.stroke();
    x.fillStyle = OUT; x.fillText(txt, 0, 0);
    x.restore();

    const msg = !brickCount ? '다 깼어요! 최고!' : !ball ? '화면을 눌러 공을 던져요' : '';
    if (msg)
    {
        const s = 1 + Math.sin(fxT*4)*.04;
        x.save(); x.translate(W/2, 780); x.scale(s, s);
        x.font = '900 84px system-ui,"Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.lineWidth = 18; x.strokeStyle = OUT; x.strokeText(msg, 0, 0);
        x.fillStyle = !brickCount ? '#ffe27a' : '#fff'; x.fillText(msg, 0, 0);
        x.restore();
    }
}

///////////////////////////////////////////////////////////////////////////////
// Startup LittleJS Engine
LJS.engineInit(gameInit, gameUpdate, gameUpdatePost, gameRender, gameRenderPost, ['tiles.png']);
