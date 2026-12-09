// arcade-art: 그림을 다시 그린 파일. tools/setup.py 가 원본으로 덮어쓰지 않는다.
/*
    Little Puzzle Game
    - A simple match 3 style puzzle game
    - Uses a high resolution texture
    - Tracks high score in local storage
    - Control with mouse or touch
*/

'use strict';

// import LittleJS module
import * as LJS from '../littlejs/littlejs.esm.min.js';
const {vec2, hsl, tile} = LJS;

///////////////////////////////////////////////////////////////////////////////
// do not use pixelated rendering
LJS.setCanvasPixelated(false);
LJS.setTilesPixelated(false);

const fallTime = .2;
const swapTime = .2;
const cameraOffset = vec2(0,-.5);
const backgroundColor = hsl(0,0,0,0); // 투명: 뒤의 파스텔 배경이 비친다
const minMatchCount = 3;
const highScoreKey = 'puzzleBestScore';

// sound effects
const sound_goodMove = new LJS.Sound([.4,.2,250,.04,,.04,,,1,,,,,3]);
const sound_badMove  = new LJS.Sound([,,700,,,.07,,,,3.7,,,,3,,,.1]);
const sound_fall     = new LJS.Sound([.2,,1900,,,.01,,1.4,,91,,,,,,,,,,.7]);

let level, levelSize, levelFall, fallTimer, swapTimer, swapPosA, swapPosB, swapReverse, dragStartPos, comboCount, score, bestScore;

///////////////////////////////////////////////////////////////////////////////
// 그림: 보석 조각·판·반짝 효과를 2D 캔버스에 직접 그린다 (규칙과는 상관없다)
const CELL = 150;                 // 한 칸의 화면 크기 (cameraScale 과 같다)
const BX = 60, BY = 15, BW = 1800, BH = 900;   // 판이 놓이는 자리 (1920x1080 화면 기준)
const OUTLINE = '#3d2b5e';
const gemLight = ['#ffa1ab', '#ffffff', '#ffec99', '#a9f29e', '#a3d4ff', '#dbb0ff', '#b9c3d9'];
const gemBase  = ['#ff5468', '#efeaff', '#ffcf33', '#56cf52', '#3f9fff', '#ae62ff', '#7f8cab'];
const gemDark  = ['#a3203a', '#8a80bd', '#a86f00', '#1d7f36', '#1757ad', '#6426ad', '#3c4663'];
let gems, fxList = [], lastReal = 0, twinkleWait = 0, scorePop = 0, shownScore = 0;

function roundRect(c, x, y, w, h, r)
{
    c.beginPath();
    c.moveTo(x+r, y);
    c.arcTo(x+w, y, x+w, y+h, r);
    c.arcTo(x+w, y+h, x, y+h, r);
    c.arcTo(x, y+h, x, y, r);
    c.arcTo(x, y, x+w, y, r);
    c.closePath();
}

// 조각 가운데 무늬. 색을 못 가려도 모양으로 구별된다 (네모·동그라미·세모·역세모·십자·마름모·엑스)
function iconPath(c, k)
{
    c.beginPath();
    if (k == 0) roundRect(c, -30, -30, 60, 60, 10);
    else if (k == 1) c.arc(0, 0, 33, 0, 7);
    else if (k == 2) { c.moveTo(0,-36); c.lineTo(38,30); c.lineTo(-38,30); c.closePath(); }
    else if (k == 3) { c.moveTo(0,36); c.lineTo(38,-30); c.lineTo(-38,-30); c.closePath(); }
    else if (k == 5) { c.moveTo(0,-42); c.lineTo(35,0); c.lineTo(0,42); c.lineTo(-35,0); c.closePath(); }
    else
    {
        const a = 13, b = 37;
        c.moveTo(-a,-b); c.lineTo(a,-b); c.lineTo(a,-a); c.lineTo(b,-a); c.lineTo(b,a); c.lineTo(a,a);
        c.lineTo(a,b); c.lineTo(-a,b); c.lineTo(-a,a); c.lineTo(-b,a); c.lineTo(-b,-a); c.lineTo(-a,-a);
        c.closePath();
    }
}

// 보석 조각 한 개를 미리 그려 둔다 (매 화면에서는 붙여 넣기만 한다)
function makeGem(k)
{
    const cv = document.createElement('canvas');
    cv.width = cv.height = CELL;
    const c = cv.getContext('2d'), m = 8, s = CELL - m*2;
    c.lineJoin = 'round';
    c.fillStyle = 'rgba(20,10,50,.4)';
    roundRect(c, m, m+6, s, s, 32); c.fill();
    const g = c.createLinearGradient(0, m, 0, m+s);
    g.addColorStop(0, gemLight[k]); g.addColorStop(.42, gemBase[k]); g.addColorStop(1, gemDark[k]);
    roundRect(c, m, m, s, s-3, 32);
    c.fillStyle = g; c.fill();
    c.save(); c.clip();
    c.fillStyle = 'rgba(255,255,255,.32)';
    c.beginPath(); c.ellipse(CELL/2, m+10, s*.5, 36, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,.13)';
    c.fillRect(m, m+s-24, s, 24);
    c.restore();
    roundRect(c, m, m, s, s-3, 32);
    c.lineWidth = 5; c.strokeStyle = OUTLINE; c.stroke();
    roundRect(c, m+6, m+6, s-12, s-15, 26);
    c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,.45)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath(); c.ellipse(m+27, m+24, 10, 5.5, -.6, 0, 7); c.fill();
    // 무늬: 아래 그림자 → 흰 무늬 → 테두리
    for (let pass = 0; pass < 2; pass++)
    {
        c.save();
        c.translate(CELL/2, CELL/2 + (pass ? 0 : 5));
        if (k == 6) c.rotate(Math.PI/4);
        iconPath(c, k);
        if (pass)
        {
            c.fillStyle = k == 1 ? '#b7abf0' : '#ffffff'; c.fill();
            c.lineWidth = 5; c.strokeStyle = OUTLINE; c.stroke();
        }
        else
        {
            c.fillStyle = 'rgba(30,15,60,.35)'; c.fill();
            c.lineWidth = 5; c.strokeStyle = 'rgba(30,15,60,.35)'; c.stroke();
        }
        c.restore();
    }
    return cv;
}

// 칸 번호(아래에서 위로 센다)를 화면 자리로 바꾼다
const cellX = (x)=> BX + x*CELL;
const cellY = (y)=> BY + BH - y*CELL;

function addFx(o) { if (fxList.length < 150) fxList.push(o); }

// 조각이 터질 때: 고리 하나와 별 몇 개
function popFx(x, y, k)
{
    addFx({type:0, x, y, life:.35, max:.35, color:gemLight[k]});
    for (let i = 0; i < 4; i++)
    {
        const a = Math.random()*6.283, v = 150 + Math.random()*260;
        addFx({type:1, x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v - 120, life:.6, max:.6,
            size:12 + Math.random()*14, color:i%2 ? '#ffffff' : gemLight[k], rot:Math.random()*6});
    }
}

function starPath(c, r)
{
    c.beginPath();
    for (let i = 0; i < 8; i++)
    {
        const a = i*Math.PI/4, d = i%2 ? r*.38 : r;
        c.lineTo(Math.cos(a)*d, Math.sin(a)*d);
    }
    c.closePath();
}

function drawFx(c, dt)
{
    for (let i = fxList.length; i--;)
    {
        const p = fxList[i];
        p.life -= dt;
        if (p.life <= 0) { fxList.splice(i, 1); continue; }
        const t = 1 - p.life/p.max;
        c.save();
        if (p.type == 0)
        {
            c.globalAlpha = 1 - t;
            c.lineWidth = 10*(1-t) + 2; c.strokeStyle = p.color;
            c.beginPath(); c.arc(p.x, p.y, 40 + t*70, 0, 7); c.stroke();
        }
        else if (p.type == 1)
        {
            p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 700*dt;
            c.globalAlpha = Math.min(1, p.life/p.max*2);
            c.translate(p.x, p.y); c.rotate(p.rot + t*4);
            starPath(c, p.size);
            c.fillStyle = p.color; c.fill();
            c.lineWidth = 2.5; c.strokeStyle = OUTLINE; c.stroke();
        }
        else if (p.type == 2)
        {
            // 제자리에서 반짝였다 사라지는 작은 빛
            c.globalAlpha = Math.sin(t*Math.PI);
            c.translate(p.x, p.y); c.rotate(t*1.5);
            starPath(c, p.size*Math.sin(t*Math.PI));
            c.fillStyle = '#ffffff'; c.fill();
        }
        else
        {
            // 떠오르는 글자 (점수, 콤보)
            const pop = t < .18 ? .4 + t/.18*.8 : (t < .3 ? 1.2 - (t-.18)/.12*.2 : 1);
            c.globalAlpha = Math.min(1, p.life/p.max*3);
            c.translate(p.x, p.y - t*90); c.scale(pop, pop);
            c.font = '900 ' + p.size + 'px system-ui, "Malgun Gothic", sans-serif';
            c.textAlign = 'center'; c.textBaseline = 'middle';
            c.lineWidth = p.size*.22; c.strokeStyle = OUTLINE; c.strokeText(p.text, 0, 0);
            c.lineWidth = p.size*.1; c.strokeStyle = '#ffffff'; c.strokeText(p.text, 0, 0);
            c.fillStyle = p.color; c.fillText(p.text, 0, 0);
        }
        c.restore();
    }
}

// 화면 뒤 배경: 파스텔 하늘에 모양들이 천천히 떠오른다 (캔버스 밖 여백까지 채운다)
function makeBackdrop()
{
    const css = document.createElement('style');
    css.textContent =
        '.m3-bg{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;' +
        'background:radial-gradient(rgba(255,255,255,.55) 1.5px,transparent 2px) 0 0/22px 22px,linear-gradient(#bfe6ff,#e9dcff 60%,#ffe3f1)}' +
        '.m3-bg i{position:absolute;bottom:-14vmin;width:var(--s);height:var(--s);opacity:0;border-radius:var(--b);background:var(--c);' +
        'animation:m3-drift var(--t) linear var(--d) infinite}' +
        '@keyframes m3-drift{0%{transform:translate3d(0,0,0) rotate(0deg);opacity:0}8%{opacity:var(--o)}92%{opacity:var(--o)}' +
        '100%{transform:translate3d(var(--x),-130vh,0) rotate(var(--r));opacity:0}}' +
        '.turn{color:#4b3b78!important;text-shadow:0 1px 0 #fff,0 0 6px #fff}' +
        '@media (prefers-reduced-motion:reduce){.m3-bg i{animation:none}}';
    document.head.appendChild(css);
    const bg = document.createElement('div');
    bg.className = 'm3-bg';
    const colors = ['#ff9fb4', '#ffe08a', '#a9f29e', '#a3d4ff', '#dbb0ff', '#ffffff'];
    for (let i = 0; i < 14; i++)
    {
        const e = document.createElement('i'), r = (a,b)=> a + Math.random()*(b-a);
        e.style.cssText = 'left:' + (i*7.2 + r(-2,2)).toFixed(1) + '%;--s:' + r(5,11).toFixed(1) + 'vmin;--b:' + (i%3 ? '50%' : '28%') +
            ';--c:' + colors[i%colors.length] + ';--t:' + r(16,28).toFixed(1) + 's;--d:-' + r(0,28).toFixed(1) + 's;--x:' + r(-12,12).toFixed(1) +
            'vw;--r:' + r(-200,200).toFixed(0) + 'deg;--o:' + r(.35,.6).toFixed(2);
        bg.appendChild(e);
    }
    document.body.appendChild(bg);
    document.documentElement.style.background = '#cfe6ff';
    document.body.style.background = 'none';
}

///////////////////////////////////////////////////////////////////////////////
// tiles
const tileColors = 
[
    hsl(0,1,.5),
    hsl(0,0,1),
    hsl(1/6,1,.5),
    hsl(1/3,1,.5),
    hsl(.57,1,.5),
    hsl(.8,1,.5),
    hsl(0,0,.5),
];
const tileTypeCount = tileColors.length;

const getTile = (pos)=> level[pos.x + pos.y * levelSize.x];
const setTile = (pos, data)=> level[pos.x + pos.y * levelSize.x] = data;

///////////////////////////////////////////////////////////////////////////////
function gameReset()
{
    // reset game objects
    LJS.engineObjectsDestroy();

    // randomize level
    level = [];
    const pos = vec2();
    for (pos.x = levelSize.x; pos.x--;)
    for (pos.y = levelSize.y; pos.y--;)
        setTile(pos, LJS.randInt(tileTypeCount));

    comboCount = score = 0;
    fallTimer = new LJS.Timer;
    swapTimer = new LJS.Timer;
}

///////////////////////////////////////////////////////////////////////////////
function gameInit()
{
    // setup canvas
    LJS.setCanvasFixedSize(vec2(1920, 1080)); // 1080p
    LJS.setCanvasClearColor(backgroundColor);
    makeBackdrop();
    gems = tileColors.map((c, k)=> makeGem(k));
    // load high score, storage throws where the browser blocks it
    try { bestScore = localStorage[highScoreKey] || 0; }
    catch { bestScore = 0; }

    // setup game
    levelSize = vec2(12,6);
    LJS.setCameraPos(levelSize.scale(.5).add(cameraOffset));
    LJS.setCameraScale(900/levelSize.y);
    LJS.setGravity(vec2(0,-.004));

    // start a new game
    gameReset();
}

///////////////////////////////////////////////////////////////////////////////
function gameUpdate()
{
    if (swapTimer.isSet())
    {
        // wait for swap animation to finish
        if (swapTimer.elapsed())
        {
            if (swapReverse)
            {
                // reverse animation done, nothing more to do
                swapTimer.unset();
            }
            else
            {
                // try to clear matches now that the swap is visually complete
                clearMatches();
                if (fallTimer.isSet())
                {
                    sound_goodMove.play();
                    swapTimer.unset();
                }
                else
                {
                    // no matches, undo swap and animate back
                    sound_badMove.play();
                    const a = getTile(swapPosA);
                    const b = getTile(swapPosB);
                    setTile(swapPosA, b);
                    setTile(swapPosB, a);
                    swapReverse = 1;
                    swapTimer.set(swapTime);
                }
            }
        }
    }
    else if (fallTimer.isSet())
    {
        // update falling tiles
        if (fallTimer.elapsed())
        {
            // add more blocks in the top
            for (let x = 0; x < levelSize.x; ++x)
                setTile(vec2(x,levelSize.y), LJS.randInt(tileTypeCount));
        }
        
        // allow blocks to fall
        if (!fallTimer.active())
        {
            // check if there is more to fall
            levelFall = [];
            let keepFalling = 0;
            const pos = vec2();
            for (pos.x = levelSize.x; pos.x--;)
            for (pos.y = 0; pos.y<levelSize.y; pos.y++)
            {
                const data = getTile(pos);
                const abovePos = pos.add(vec2(0,1));
                const aboveData = getTile(abovePos);
                if (data == -1 && aboveData >= 0)
                {
                    setTile(pos, aboveData);
                    setTile(abovePos, -1);
                    levelFall[pos.x+pos.y*levelSize.x] = keepFalling = 1;
                }
            }

            if (keepFalling)
            {
                const p = LJS.percent(comboCount, 9, 0);
                fallTimer.set(fallTime*p);
                sound_fall.play();
            }
            else
                fallTimer.unset();
        }
    }
    else
    {
        // try to clear matches
        clearMatches();
        if (!fallTimer.isSet())
        {
            // mouse/touch control
            const mouseTilePos = LJS.mousePos.floor();
            if (!LJS.mousePos.arrayCheck(levelSize))
            {
                // cancel drag if mouse is not in the level bounds
                dragStartPos = 0;
            }
            else if (LJS.mouseWasPressed(0) && !dragStartPos)
            {
                // start drag
                dragStartPos = mouseTilePos.copy();
            }
            else if (LJS.mouseIsDown(0) && dragStartPos)
            {
                // if dragging to a neighbor tile
                const dx = LJS.abs(dragStartPos.x - mouseTilePos.x);
                const dy = LJS.abs(dragStartPos.y - mouseTilePos.y);
                if (dx == 1 && dy == 0 || dx == 0 && dy == 1)
                {
                    const startTile = getTile(dragStartPos);
                    const endTile =   getTile(mouseTilePos);
                    if (startTile >= 0 && endTile >= 0)
                    {
                        // swap tiles and start the swap animation
                        setTile(mouseTilePos, startTile);
                        setTile(dragStartPos, endTile);
                        swapPosA = dragStartPos.copy();
                        swapPosB = mouseTilePos.copy();
                        swapReverse = 0;
                        swapTimer.set(swapTime);
                        dragStartPos = 0;
                    }
                }
            }
            else
                dragStartPos = 0;
        }
    }

    if (score > bestScore)
    {
        // update high score
        bestScore = score;
        try { localStorage[highScoreKey] = bestScore; } catch {}
    }

    if (LJS.keyWasPressed('KeyR'))
        gameReset();
}

///////////////////////////////////////////////////////////////////////////////
function gameUpdatePost()
{

}

///////////////////////////////////////////////////////////////////////////////
function gameRender()
{
    const c = LJS.mainContext, now = LJS.timeReal;
    const dt = Math.min(Math.max(now - lastReal, 0), .05);
    lastReal = now;

    // 나무 틀과 움푹한 판
    c.save();
    c.lineJoin = 'round';
    roundRect(c, BX-11, BY-5, BW+22, BH+24, 30);
    c.fillStyle = '#a86a3a'; c.fill();
    roundRect(c, BX-11, BY-11, BW+22, BH+22, 30);
    c.fillStyle = '#f2c37e'; c.fill();
    c.lineWidth = 4; c.strokeStyle = OUTLINE; c.stroke();
    roundRect(c, BX-5, BY-5, BW+10, BH+10, 24);
    c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke();
    const pg = c.createLinearGradient(0, BY, 0, BY+BH);
    pg.addColorStop(0, '#3a2c66'); pg.addColorStop(1, '#55418f');
    roundRect(c, BX, BY, BW, BH, 18);
    c.fillStyle = pg; c.fill();
    c.lineWidth = 3; c.strokeStyle = OUTLINE; c.stroke();
    c.clip();   // 위에서 내려오는 조각은 판 밖에서 안 보인다

    // 칸 무늬
    c.fillStyle = 'rgba(255,255,255,.05)';
    for (let x = levelSize.x; x--;)
    for (let y = levelSize.y; y--;)
        if ((x + y) & 1) c.fillRect(cellX(x), cellY(y+1), CELL, CELL);

    // draw the blocks
    const idle = !swapTimer.isSet() && !fallTimer.isSet();
    const front = [];
    const pos = vec2();
    for (pos.x = levelSize.x; pos.x--;)
    for (pos.y = levelSize.y; pos.y--;)
    {
        const data = getTile(pos);
        if (data == -1)
            continue;

        const drawPos = pos.add(vec2(.5));
        let scale = 1, angle = 0, onTop = 0, glow = 0;

        // highlight drag start
        if (dragStartPos && pos.x == dragStartPos.x && pos.y == dragStartPos.y)
        {
            scale = 1.1 + Math.sin(now*10)*.03;
            onTop = glow = 1;
        }

        // make pieces fall gradually
        if (fallTimer.active() && levelFall[pos.x + pos.y*levelSize.x])
            drawPos.y += 1-fallTimer.getPercent();

        // animate swapping pieces sliding past each other
        if (swapTimer.active())
        {
            const q = 1 - swapTimer.getPercent();
            const p = q*q*(3 - 2*q);   // 부드럽게 출발하고 멈춘다
            const isA = pos.x == swapPosA.x && pos.y == swapPosA.y;
            const isB = pos.x == swapPosB.x && pos.y == swapPosB.y;
            if (isA)
            {
                drawPos.x += (swapPosB.x - swapPosA.x) * p;
                drawPos.y += (swapPosB.y - swapPosA.y) * p;
            }
            else if (isB)
            {
                drawPos.x += (swapPosA.x - swapPosB.x) * p;
                drawPos.y += (swapPosA.y - swapPosB.y) * p;
            }
            if (isA || isB)
            {
                onTop = 1;
                scale = 1 + Math.sin(q*Math.PI)*.1;
                if (swapReverse) angle = Math.sin(q*Math.PI*4)*.14;   // 안 맞으면 도리도리
            }
        }

        const item = {data, x:cellX(drawPos.x), y:cellY(drawPos.y), scale, angle, glow, shine:0};
        if (idle)
        {
            // 가만히 있을 때 판 위로 빛이 한 번씩 지나간다
            const w = (now*.9 - (pos.x - pos.y)*.08) % 4.5;
            if (w > 0 && w < .2) item.shine = Math.sin(w/.2*Math.PI)*.3;
        }
        if (onTop) front.push(item); else drawGem(c, item);
    }
    front.forEach((item)=> drawGem(c, item));

    // 판 안쪽 그늘
    const sh = c.createLinearGradient(0, BY, 0, BY+34);
    sh.addColorStop(0, 'rgba(20,10,50,.45)'); sh.addColorStop(1, 'rgba(20,10,50,0)');
    c.fillStyle = sh; c.fillRect(BX, BY, BW, 34);
    c.restore();

    // 가만히 있을 때 가끔 조각 위에서 작은 빛이 반짝인다
    twinkleWait -= dt;
    if (twinkleWait <= 0)
    {
        twinkleWait = .25 + Math.random()*.35;
        addFx({type:2, x:BX + Math.random()*BW, y:BY + Math.random()*BH, life:.7, max:.7, size:14 + Math.random()*16});
    }
    drawFx(c, dt);
}

function drawGem(c, o)
{
    c.save();
    c.translate(o.x, o.y);
    if (o.angle) c.rotate(o.angle);
    if (o.scale != 1) c.scale(o.scale, o.scale);
    if (o.glow)
    {
        roundRect(c, -CELL/2+2, -CELL/2+2, CELL-4, CELL-7, 36);
        c.lineWidth = 9; c.strokeStyle = '#ffffff'; c.stroke();
        c.lineWidth = 4; c.strokeStyle = '#ffd24d'; c.stroke();
    }
    c.drawImage(gems[o.data], -CELL/2, -CELL/2);
    if (o.shine)
    {
        c.globalAlpha = o.shine;
        roundRect(c, -CELL/2+8, -CELL/2+8, CELL-16, CELL-19, 32);
        c.fillStyle = '#ffffff'; c.fill();
    }
    c.restore();
}

///////////////////////////////////////////////////////////////////////////////
function gameRenderPost()
{
    // 점수 딱지 (모든 것 위에 그린다)
    const c = LJS.mainContext;
    if (score != shownScore) { shownScore = score; scorePop = 1; }
    scorePop = Math.max(0, scorePop - .06);
    scoreChip(c, 520, 1004, '#ffd24d', '점수', score, 1 + scorePop*.18, 0);
    scoreChip(c, 1400, 1004, '#a3d4ff', '최고', bestScore, 1, 1);
}

function scoreChip(c, x, y, color, label, value, scale, crown)
{
    c.save();
    c.translate(x, y); c.scale(scale, scale);
    c.lineJoin = 'round';
    roundRect(c, -300, -46, 600, 104, 52);
    c.fillStyle = 'rgba(61,43,94,.3)'; c.fill();
    roundRect(c, -300, -54, 600, 104, 52);
    c.fillStyle = '#ffffff'; c.fill();
    c.lineWidth = 5; c.strokeStyle = OUTLINE; c.stroke();
    // 별·왕관 딱지
    c.beginPath(); c.arc(-246, -2, 40, 0, 7);
    c.fillStyle = color; c.fill(); c.lineWidth = 4; c.stroke();
    c.save();
    c.translate(-246, -2);
    if (crown)
    {
        c.beginPath();
        c.moveTo(-22, 16); c.lineTo(-24, -12); c.lineTo(-10, 0); c.lineTo(0, -18); c.lineTo(10, 0); c.lineTo(24, -12); c.lineTo(22, 16);
        c.closePath();
    }
    else
    {
        c.rotate(-.3);
        c.beginPath();
        for (let i = 0; i < 10; i++)
        {
            const a = i*Math.PI/5 - Math.PI/2, d = i%2 ? 11 : 25;
            c.lineTo(Math.cos(a)*d, Math.sin(a)*d);
        }
        c.closePath();
    }
    c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 3.5; c.stroke();
    c.restore();
    c.textBaseline = 'middle';
    c.font = '800 50px system-ui, "Malgun Gothic", sans-serif';
    c.textAlign = 'left'; c.fillStyle = '#7a6aa8';
    c.fillText(label, -190, 0);
    c.font = '900 70px system-ui, "Malgun Gothic", sans-serif';
    c.textAlign = 'right'; c.fillStyle = OUTLINE;
    c.fillText(value, 266, 1);
    c.restore();
}

///////////////////////////////////////////////////////////////////////////////
// Startup LittleJS Engine
LJS.engineInit(gameInit, gameUpdate, gameUpdatePost, gameRender, gameRenderPost, ['tiles.png']);

///////////////////////////////////////////////////////////////////////////////
// find and remove all runs of 3 or higher
function clearMatches()
{
    // horizontal match check
    const removeTiles = [], pos = vec2();
    for (pos.y = levelSize.y; pos.y--;)
    {
        let runCount, runData;
        for (pos.x = levelSize.x; pos.x--;)
        {
            const data = getTile(pos);
            if (data >= 0 && data == runData)
            {
                for (let i=++runCount; runCount >= minMatchCount && i--;)
                    removeTiles[pos.x + i + pos.y * levelSize.x] = 1;
            }
            else
            {
                runData = data;
                runCount = 1;
            }
        }
    }

    // vertical match check
    for (pos.x = levelSize.x; pos.x--;)
    {
        let runCount, runData;
        for (pos.y = levelSize.y; pos.y--;)
        {
            const data = getTile(pos);
            if (data >= 0 && data == runData)
            {
                for (let i=++runCount; runCount >= minMatchCount && i--;)
                    removeTiles[pos.x + (pos.y + i) * levelSize.x] = 1;
            }
            else
            {
                runData = data;
                runCount = 1;
            }
        }
    }

    // remove tiles all at once like this to handle shapes like L or T
    let removedCount = 0, sumX = 0, sumY = 0;
    for (pos.x = levelSize.x; pos.x--;)
    for (pos.y = levelSize.y; pos.y--;)
    {
        if (removeTiles[pos.x + pos.y * levelSize.x])
        {
            // remove tile
            ++removedCount;
            const data = getTile(pos);
            setTile(pos, -1);

            // 반짝 효과
            popFx(cellX(pos.x + .5), cellY(pos.y + .5), data);
            sumX += pos.x + .5; sumY += pos.y + .5;
        }
    }

    if (removedCount)
    {
        score += ++comboCount*removedCount;

        // 얻은 점수와 콤보를 글자로 띄운다
        const fx = Math.min(Math.max(cellX(sumX/removedCount), BX + 220), BX + BW - 220);
        const fy = Math.max(cellY(sumY/removedCount), BY + 150);
        addFx({type:3, x:fx, y:fy, life:.9, max:.9, size:70, text:'+' + comboCount*removedCount, color:'#ffd24d'});
        if (comboCount >= 2)
            addFx({type:3, x:fx, y:fy - 86, life:1.1, max:1.1, size:84, text:'콤보 ×' + comboCount + '!', color:['#ff7aa8', '#ffa23f', '#7ddc6f', '#62b6ff'][comboCount%4]});
        fallTimer.set();
        levelFall = [];
    }
    else
        comboCount = 0;
}