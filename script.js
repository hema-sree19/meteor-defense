
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let level = 1;
let score = 0;
let lives = 5;
let energy = 100;
let time = 0;
let state = "menu";

let meteors = [];
let turrets = [];
let bullets = [];
let switches = [];

let spawned = 0;
let total = 5;
let spawnTimer = 0;
let lastTime = 0;

const W = 1000;
const H = 560;

function startGame(lvl = 1) {
    level = lvl;
    score = 0;
    lives = 5;
    energy = 100;
    time = 0;

    meteors = [];
    turrets = [];
    bullets = [];
    spawned = 0;

    total = level === 1 ? 5 : 7;
    spawnTimer = 1;

    switches = level === 2 ? [
        {x:250, y:450, used:false},
        {x:750, y:450, used:false}
    ] : [];

    state = "playing";

    document.getElementById("level").textContent = level;
    document.getElementById("levelTitle").textContent =
        "LEVEL " + level + " - METEOR DEFENSE";

    document.getElementById("instructions").textContent =
        "Click meteors to destroy them or place turrets to protect the city.";

    document.getElementById("overlay").classList.add("hidden");
    document.getElementById("startBtn").style.display = "inline-block";

    updateHUD();
    lastTime = performance.now();
}

function updateHUD() {
    document.getElementById("score").textContent = score;
    document.getElementById("lives").textContent = lives;
    document.getElementById("energy").textContent = energy;
    document.getElementById("timer").textContent = Math.floor(time);
}

function createMeteor() {
    let x = 80 + Math.random() * 840;
    let target = 150 + Math.random() * 700;

    meteors.push({
        x,
        y: 20,
        vx: (target - x) / 7,
        vy: 55 + Math.random() * 15,
        radius: 17
    });
}

function addTurret(x, y) {
    if (energy < 25 || y > 430 || y < 50) return;

    turrets.push({
        x,
        y,
        cooldown: 0
    });

    energy -= 25;
    updateHUD();
}

function destroyMeteor(index) {
    meteors.splice(index, 1);
    score += 100;
    updateHUD();
}

function update(dt) {
    if (state !== "playing") return;

    time += dt;
    spawnTimer -= dt;

    if (spawnTimer <= 0 && spawned < total) {
        createMeteor();
        spawned++;
        spawnTimer = 2.5;
    }

    // Meteor movement
    for (let i = meteors.length - 1; i >= 0; i--) {
        let m = meteors[i];

        m.x += m.vx * dt;
        m.y += m.vy * dt;

        if (m.y > 510) {
            meteors.splice(i, 1);
            lives--;
            updateHUD();

            if (lives <= 0) {
                endGame(false);
                return;
            }
        }
    }

    // Automatic turret shooting
    turrets.forEach(t => {
        t.cooldown -= dt;

        if (meteors.length && t.cooldown <= 0) {
            let target = meteors.reduce((a, b) =>
                Math.hypot(a.x-t.x, a.y-t.y) <
                Math.hypot(b.x-t.x, b.y-t.y) ? a : b
            );

            let dx = target.x - t.x;
            let dy = target.y - t.y;
            let d = Math.hypot(dx, dy);

            bullets.push({
                x:t.x,
                y:t.y,
                vx:dx/d*300,
                vy:dy/d*300
            });

            t.cooldown = 1;
        }
    });

    // Bullet collision
    for (let i = bullets.length - 1; i >= 0; i--) {
        let b = bullets[i];

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        let hit = false;

        for (let j = meteors.length - 1; j >= 0; j--) {
            let m = meteors[j];

            if (Math.hypot(b.x-m.x, b.y-m.y) < m.radius+8) {
                destroyMeteor(j);
                bullets.splice(i, 1);
                hit = true;
                break;
            }
        }

        if (!hit && (
            b.x < 0 || b.x > W ||
            b.y < 0 || b.y > H
        )) {
            bullets.splice(i, 1);
        }
    }

    // Level completion
    if (spawned >= total && meteors.length === 0) {
        if (level === 1) {
            endGame("next");
        } else {
            endGame(true);
        }
    }

    updateHUD();
}

function draw() {
    ctx.fillStyle = "#08152b";
    ctx.fillRect(0, 0, W, H);

    // Stars
    ctx.fillStyle = "white";
    for (let i = 0; i < 80; i++) {
        ctx.fillRect((i*137)%W, (i*83)%480, 2, 2);
    }

    // City ground
    ctx.fillStyle = "#183c4c";
    ctx.fillRect(0, 510, W, 50);

    // Buildings
    for (let i = 0; i < 12; i++) {
        let x = i*85+15;
        let h = 30+(i%4)*12;

        ctx.fillStyle = "#31516f";
        ctx.fillRect(x,510-h,55,h);

        ctx.fillStyle = "#ffe28a";

        for (let j=0;j<3;j++) {
            ctx.fillRect(x+10+j*15,520-h,5,5);
        }
    }

    // Trajectory lines
    meteors.forEach(m => {
        ctx.setLineDash([6,6]);
        ctx.strokeStyle = "#ff7777";
        ctx.beginPath();
        ctx.moveTo(m.x,m.y);
        ctx.lineTo(m.x+m.vx*2,m.y+m.vy*2);
        ctx.stroke();
        ctx.setLineDash([]);
    });

    // Meteors
    meteors.forEach(m => {
        ctx.fillStyle = "#ff703d";
        ctx.shadowBlur = 15;
        ctx.shadowColor = "orange";

        ctx.beginPath();
        ctx.arc(m.x,m.y,m.radius,0,Math.PI*2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffe1a3";
        ctx.beginPath();
        ctx.arc(m.x-5,m.y-5,5,0,Math.PI*2);
        ctx.fill();
    });

    // Turrets
    turrets.forEach(t => {
        ctx.fillStyle = "#00d9ff";

        ctx.beginPath();
        ctx.arc(t.x,t.y,18,0,Math.PI*2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(t.x-5,t.y-22,10,12);
    });

    // Bullets
    bullets.forEach(b => {
        ctx.fillStyle = "#aaffff";
        ctx.beginPath();
        ctx.arc(b.x,b.y,6,0,Math.PI*2);
        ctx.fill();
    });

    // Switches
    switches.forEach(s => {
        ctx.fillStyle = s.used ? "#555" : "#00eebb";
        ctx.beginPath();
        ctx.arc(s.x,s.y,22,0,Math.PI*2);
        ctx.fill();

        ctx.fillStyle = "white";
        ctx.font = "bold 15px Arial";
        ctx.fillText("S",s.x-5,s.y+5);
    });

    ctx.fillStyle = "white";
    ctx.font = "16px Arial";
    ctx.fillText("CLICK METEORS OR PLACE TURRETS",20,30);
}

canvas.addEventListener("click", e => {
    if (state !== "playing") return;

    let rect = canvas.getBoundingClientRect();
    let x = (e.clientX-rect.left)*W/rect.width;
    let y = (e.clientY-rect.top)*H/rect.height;

    // Click meteor to destroy
    for (let i=meteors.length-1;i>=0;i--) {
        let m=meteors[i];

        if (Math.hypot(x-m.x,y-m.y)<35) {
            destroyMeteor(i);
            return;
        }
    }

    // Level 2 switches
    for (let s of switches) {
        if (!s.used && Math.hypot(x-s.x,y-s.y)<30) {
            s.used=true;
            score+=50;
            updateHUD();
            return;
        }
    }

    addTurret(x,y);
});

function endGame(result) {
    state = "ended";

    document.getElementById("overlay").classList.remove("hidden");

    if (result === "next") {
        document.getElementById("overlayTitle").textContent =
            "LEVEL 1 COMPLETED!";
        document.getElementById("overlayMessage").textContent =
            "Great job! Ready for Level 2?";
        document.getElementById("startBtn").textContent =
            "START LEVEL 2";
    } else if (result === true) {
        document.getElementById("overlayTitle").textContent =
            "YOU WIN!";
        document.getElementById("overlayMessage").textContent =
            "Congratulations! You saved the city. Score: "+score;
        document.getElementById("startBtn").textContent =
            "PLAY AGAIN";
    } else {
        document.getElementById("overlayTitle").textContent =
            "GAME OVER!";
        document.getElementById("overlayMessage").textContent =
            "Try again! Score: "+score;
        document.getElementById("startBtn").textContent =
            "RESTART";
    }
}

document.getElementById("startBtn").onclick = () => {
    if (state==="ended" && level===1 && lives>0) {
        startGame(2);
    } else {
        startGame(1);
    }
};

document.getElementById("restartBtn").onclick = () => {
    startGame(1);
};

function loop(timestamp) {
    let dt = Math.min((timestamp-lastTime)/1000,0.04);
    lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(loop);
}

draw();
requestAnimationFrame(loop);
