const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const startScreen = document.getElementById("startScreen");
const deathScreen = document.getElementById("deathScreen");
const winScreen = document.getElementById("winScreen");

const playButton = document.getElementById("play");
const restartButton = document.getElementById("restart");
const againButton = document.getElementById("again");

const progressBar = document.getElementById("progress");
const percentText = document.getElementById("percent");
const deathPercent = document.getElementById("deathPercent");


/* =====================================================
   CANVAS
===================================================== */

let W = 0;
let H = 0;

function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
}

window.addEventListener("resize", resize);

resize();


/* =====================================================
   GAME SETTINGS
===================================================== */

const GROUND_HEIGHT = 110;

const PLAYER_SIZE = 48;

const GRAVITY = 1900;

const JUMP_FORCE = -720;

// Скорость специально небольшая
const GAME_SPEED = 300;

const LEVEL_LENGTH = 10500;


/* =====================================================
   GAME STATE
===================================================== */

let playing = false;

let gameTime = 0;

let lastTime = 0;

let worldX = 0;

let cameraX = 0;

let particles = [];

let obstacles = [];

let platforms = [];

let coins = [];


/* =====================================================
   PLAYER
===================================================== */

const player = {
    x: 220,
    y: 0,

    velocityY: 0,

    rotation: 0,

    grounded: false,

    coyote: 0
};


/* =====================================================
   LEVEL
===================================================== */

function createLevel() {

    obstacles = [];
    platforms = [];
    coins = [];


    // Простые препятствия

    addSpike(800);

    addSpike(1250);

    addSpike(1700);
    addSpike(1760);

    addSpike(2250);

    addSpike(2700);
    addSpike(2760);

    addSpike(3250);

    addSpike(3700);
    addSpike(3760);

    addSpike(3820);

    addSpike(4400);

    addSpike(4900);
    addSpike(4960);

    addSpike(5550);

    addSpike(6100);
    addSpike(6160);

    addSpike(6800);

    addSpike(7350);
    addSpike(7410);

    addSpike(8100);
    addSpike(8160);
    addSpike(8220);

    addSpike(9000);

    addSpike(9500);
    addSpike(9560);

    addSpike(10100);


    // Платформы

    addPlatform(1450, 190, 180);

    addPlatform(3000, 210, 220);

    addPlatform(4000, 180, 200);

    addPlatform(5200, 210, 200);

    addPlatform(7000, 180, 220);

    addPlatform(8600, 210, 220);

    addPlatform(9800, 190, 220);


    // Монеты

    addCoin(1500, 130);

    addCoin(3050, 150);

    addCoin(4050, 120);

    addCoin(5250, 150);

    addCoin(7050, 120);

    addCoin(8650, 150);

    addCoin(9850, 130);
}


function addSpike(x) {

    obstacles.push({
        x,
        width: 46,
        height: 55
    });
}


function addPlatform(x, height, width) {

    platforms.push({
        x,
        y: H - GROUND_HEIGHT - height,
        width,
        height: 28
    });
}


function addCoin(x, height) {

    coins.push({
        x,
        y: H - GROUND_HEIGHT - height,
        collected: false,
        rotation: 0
    });
}


/* =====================================================
   RESET
===================================================== */

function resetGame() {

    worldX = 0;

    cameraX = 0;

    gameTime = 0;

    particles = [];

    player.x = 220;

    player.y =
        H - GROUND_HEIGHT - PLAYER_SIZE;

    player.velocityY = 0;

    player.rotation = 0;

    player.grounded = true;

    player.coyote = 0;

    createLevel();

    updateHUD();
}


/* =====================================================
   START
===================================================== */

function startGame() {

    resetGame();

    playing = true;

    startScreen.classList.add("hidden");
    deathScreen.classList.add("hidden");
    winScreen.classList.add("hidden");

    lastTime = performance.now();

    requestAnimationFrame(loop);
}


/* =====================================================
   JUMP
===================================================== */

function jump() {

    if (!playing) return;

    if (
        player.grounded ||
        player.coyote > 0
    ) {

        player.velocityY = JUMP_FORCE;

        player.grounded = false;

        player.coyote = 0;

        createJumpParticles();

    }
}


/* =====================================================
   CONTROLS
===================================================== */

document.addEventListener("keydown", e => {

    if (e.code === "Space") {

        e.preventDefault();

        jump();
    }
});


canvas.addEventListener("mousedown", jump);

canvas.addEventListener("touchstart", e => {

    e.preventDefault();

    jump();
});


/* =====================================================
   UPDATE
===================================================== */

function update(dt) {

    gameTime += dt;


    // Мир движется вправо

    worldX += GAME_SPEED * dt;

    cameraX = worldX;


    // Гравитация

    player.velocityY += GRAVITY * dt;

    player.y += player.velocityY * dt;


    const groundY =
        H -
        GROUND_HEIGHT -
        PLAYER_SIZE;


    let wasGrounded = player.grounded;

    player.grounded = false;


    // Земля

    if (player.y >= groundY) {

        player.y = groundY;

        player.velocityY = 0;

        player.grounded = true;

        player.rotation = 0;

    }


    // Платформы

    checkPlatforms();


    // Coyote time

    if (!player.grounded && wasGrounded) {

        player.coyote = 0.09;

    } else {

        player.coyote -= dt;

    }


    // Вращение

    if (!player.grounded) {

        player.rotation += 7 * dt;

    }


    // Монеты

    checkCoins();


    // Столкновения

    checkObstacles();


    // Частицы

    updateParticles(dt);


    // Победа

    if (worldX >= LEVEL_LENGTH) {

        win();

    }


    updateHUD();
}


/* =====================================================
   PLATFORMS
===================================================== */

function checkPlatforms() {

    const previousBottom =
        player.y -
        player.velocityY * 0.016 +
        PLAYER_SIZE;

    const currentBottom =
        player.y +
        PLAYER_SIZE;


    for (const platform of platforms) {

        const screenX =
            platform.x - worldX + player.x;


        const platformTop =
            platform.y;


        const horizontal =
            player.x + PLAYER_SIZE > screenX &&
            player.x < screenX + platform.width;


        const falling =
            player.velocityY >= 0;


        if (
            horizontal &&
            falling &&
            previousBottom <= platformTop &&
            currentBottom >= platformTop
        ) {

            player.y =
                platformTop - PLAYER_SIZE;

            player.velocityY = 0;

            player.grounded = true;

            player.rotation = 0;
        }
    }
}


/* =====================================================
   SPIKE COLLISION
===================================================== */

function checkObstacles() {

    for (const spike of obstacles) {

        const x =
            spike.x - worldX + player.x;


        const spikeLeft = x;

        const spikeRight =
            x + spike.width;

        const spikeTop =
            H -
            GROUND_HEIGHT -
            spike.height;


        const playerLeft =
            player.x + 7;

        const playerRight =
            player.x +
            PLAYER_SIZE -
            7;

        const playerBottom =
            player.y +
            PLAYER_SIZE;


        if (
            playerRight > spikeLeft &&
            playerLeft < spikeRight &&
            playerBottom > spikeTop
        ) {

            die();

            return;
        }
    }
}


/* =====================================================
   COINS
===================================================== */

function checkCoins() {

    for (const coin of coins) {

        if (coin.collected) continue;


        const x =
            coin.x - worldX + player.x;


        const dx =
            player.x +
            PLAYER_SIZE / 2 -
            x;

        const dy =
            player.y +
            PLAYER_SIZE / 2 -
            coin.y;


        const distance =
            Math.sqrt(dx * dx + dy * dy);


        if (distance < 38) {

            coin.collected = true;

            createCoinParticles(
                x,
                coin.y
            );
        }


        coin.rotation += 4 * 0.016;
    }
}


/* =====================================================
   HUD
===================================================== */

function updateHUD() {

    const progress =
        Math.min(
            worldX / LEVEL_LENGTH,
            1
        );


    const percent =
        Math.floor(progress * 100);


    progressBar.style.width =
        `${percent}%`;

    percentText.textContent =
        `${percent}%`;
}


/* =====================================================
   DRAW BACKGROUND
===================================================== */

function drawBackground() {

    const gradient =
        ctx.createLinearGradient(
            0,
            0,
            0,
            H
        );


    gradient.addColorStop(
        0,
        "#111936"
    );

    gradient.addColorStop(
        1,
        "#060813"
    );


    ctx.fillStyle = gradient;

    ctx.fillRect(
        0,
        0,
        W,
        H
    );


    // Дальний слой

    drawGrid(
        90,
        0.15,
        "rgba(0,234,255,0.035)"
    );


    // Ближний слой

    drawGrid(
        45,
        0.35,
        "rgba(0,234,255,0.045)"
    );


    // Светящиеся полосы

    ctx.strokeStyle =
        "rgba(123,92,255,0.12)";

    ctx.lineWidth = 2;


    for (
        let i = 0;
        i < 7;
        i++
    ) {

        const x =
            ((i * 280) -
            worldX * 0.12)
            % (W + 400);

        ctx.beginPath();

        ctx.moveTo(
            x,
            100
        );

        ctx.lineTo(
            x - 250,
            H - 150
        );

        ctx.stroke();
    }
}


function drawGrid(size, parallax, color) {

    const offset =
        -(worldX * parallax) % size;


    ctx.strokeStyle = color;

    ctx.lineWidth = 1;


    for (
        let x = offset;
        x < W;
        x += size
    ) {

        ctx.beginPath();

        ctx.moveTo(
            x,
            100
        );

        ctx.lineTo(
            x,
            H - GROUND_HEIGHT
        );

        ctx.stroke();
    }


    for (
        let y = 110;
        y < H - GROUND_HEIGHT;
        y += size
    ) {

        ctx.beginPath();

        ctx.moveTo(
            0,
            y
        );

        ctx.lineTo(
            W,
            y
        );

        ctx.stroke();
    }
}


/* =====================================================
   GROUND
===================================================== */

function drawGround() {

    const y =
        H - GROUND_HEIGHT;


    ctx.fillStyle =
        "#080d20";

    ctx.fillRect(
        0,
        y,
        W,
        GROUND_HEIGHT
    );


    // Светящаяся граница

    ctx.save();

    ctx.shadowBlur = 18;

    ctx.shadowColor =
        "#00eaff";

    ctx.strokeStyle =
        "#00eaff";

    ctx.lineWidth = 3;


    ctx.beginPath();

    ctx.moveTo(
        0,
        y
    );

    ctx.lineTo(
        W,
        y
    );

    ctx.stroke();

    ctx.restore();


    // Полосы

    const offset =
        -(worldX % 80);


    ctx.strokeStyle =
        "rgba(0,234,255,0.12)";

    ctx.lineWidth = 2;


    for (
        let x = offset;
        x < W;
        x += 80
    ) {

        ctx.beginPath();

        ctx.moveTo(
            x,
            y + 25
        );

        ctx.lineTo(
            x + 40,
            y + 65
        );

        ctx.stroke();
    }
}


/* =====================================================
   SPIKES
===================================================== */

function drawSpikes() {

    for (const spike of obstacles) {

        const x =
            spike.x - worldX + player.x;


        if (
            x < -100 ||
            x > W + 100
        ) continue;


        const ground =
            H - GROUND_HEIGHT;


        ctx.save();


        ctx.shadowBlur = 18;

        ctx.shadowColor =
            "#ff3d81";


        const gradient =
            ctx.createLinearGradient(
                x,
                ground,
                x,
                ground - spike.height
            );


        gradient.addColorStop(
            0,
            "#ff286e"
        );

        gradient.addColorStop(
            1,
            "#ff8ab2"
        );


        ctx.fillStyle = gradient;


        ctx.beginPath();

        ctx.moveTo(
            x,
            ground
        );

        ctx.lineTo(
            x + spike.width / 2,
            ground - spike.height
        );

        ctx.lineTo(
            x + spike.width,
            ground
        );

        ctx.closePath();

        ctx.fill();


        ctx.strokeStyle =
            "rgba(255,255,255,0.9)";

        ctx.lineWidth = 2;

        ctx.stroke();


        ctx.restore();
    }
}


/* =====================================================
   PLATFORMS DRAW
===================================================== */

function drawPlatforms() {

    for (const platform of platforms) {

        const x =
            platform.x - worldX + player.x;


        if (
            x + platform.width < 0 ||
            x > W
        ) continue;


        ctx.save();


        ctx.shadowBlur = 15;

        ctx.shadowColor =
            "#705cff";


        const gradient =
            ctx.createLinearGradient(
                x,
                platform.y,
                x,
                platform.y + platform.height
            );


        gradient.addColorStop(
            0,
            "#8c75ff"
        );

        gradient.addColorStop(
            1,
            "#34246b"
        );


        ctx.fillStyle = gradient;


        ctx.fillRect(
            x,
            platform.y,
            platform.width,
            platform.height
        );


        ctx.strokeStyle =
            "#ffffff";

        ctx.lineWidth = 2;


        ctx.strokeRect(
            x,
            platform.y,
            platform.width,
            platform.height
        );


        ctx.restore();
    }
}


/* =====================================================
   COINS DRAW
===================================================== */

function drawCoins() {

    for (const coin of coins) {

        if (coin.collected) continue;


        const x =
            coin.x - worldX + player.x;


        if (
            x < -50 ||
            x > W + 50
        ) continue;


        ctx.save();

        ctx.translate(
            x,
            coin.y
        );


        ctx.rotate(
            Math.sin(gameTime * 5) * 0.15
        );


        ctx.shadowBlur = 20;

        ctx.shadowColor =
            "#ffe600";


        ctx.fillStyle =
            "#ffe600";


        ctx.beginPath();

        ctx.arc(
            0,
            0,
            16,
            0,
            Math.PI * 2
        );

        ctx.fill();


        ctx.strokeStyle =
            "#fff8a0";

        ctx.lineWidth = 3;

        ctx.stroke();


        ctx.fillStyle =
            "#9d7e00";

        ctx.font =
            "bold 15px Arial";

        ctx.textAlign =
            "center";

        ctx.textBaseline =
            "middle";

        ctx.fillText(
            "★",
            0,
            1
        );


        ctx.restore();
    }
}


/* =====================================================
   PLAYER
===================================================== */

function drawPlayer() {

    const x = player.x;

    const y = player.y;


    // След

    for (let i = 0; i < 6; i++) {

        ctx.globalAlpha =
            0.08 - i * 0.01;

        ctx.fillStyle =
            "#00eaff";


        ctx.fillRect(
            x - i * 9,
            y + 8,
            PLAYER_SIZE,
            PLAYER_SIZE - 16
        );
    }


    ctx.globalAlpha = 1;


    ctx.save();


    ctx.translate(
        x + PLAYER_SIZE / 2,
        y + PLAYER_SIZE / 2
    );


    ctx.rotate(
        player.rotation
    );


    // Glow

    ctx.shadowBlur = 28;

    ctx.shadowColor =
        "#00eaff";


    // Куб

    const gradient =
        ctx.createLinearGradient(
            -24,
            -24,
            24,
            24
        );


    gradient.addColorStop(
        0,
        "#8cffff"
    );

    gradient.addColorStop(
        0.45,
        "#00eaff"
    );

    gradient.addColorStop(
        1,
        "#4169ff"
    );


    ctx.fillStyle =
        gradient;


    ctx.fillRect(
        -24,
        -24,
        48,
        48
    );


    ctx.shadowBlur = 0;


    // Внутренний фон

    ctx.fillStyle =
        "rgba(4,15,40,0.72)";


    ctx.fillRect(
        -17,
        -17,
        34,
        34
    );


    // Глаза

    ctx.fillStyle =
        "#ffffff";


    ctx.fillRect(
        -13,
        -10,
        9,
        9
    );


    ctx.fillRect(
        4,
        -10,
        9,
        9
    );


    // Зрачки

    ctx.fillStyle =
        "#081226";


    ctx.fillRect(
        -10,
        -7,
        5,
        5
    );


    ctx.fillRect(
        7,
        -7,
        5,
        5
    );


    // Рот

    ctx.strokeStyle =
        "#ffffff";

    ctx.lineWidth = 3;

    ctx.beginPath();

    ctx.moveTo(
        -11,
        9
    );

    ctx.lineTo(
        11,
        9
    );

    ctx.stroke();


    // Рамка

    ctx.strokeStyle =
        "#ffffff";

    ctx.lineWidth = 2;


    ctx.strokeRect(
        -24,
        -24,
        48,
        48
    );


    ctx.restore();
}


/* =====================================================
   PARTICLES
===================================================== */

function createJumpParticles() {

    for (let i = 0; i < 8; i++) {

        particles.push({

            x:
                player.x +
                Math.random() * 40,

            y:
                player.y +
                45,

            vx:
                -Math.random() * 100,

            vy:
                Math.random() * 80,

            life:
                0.4,

            size:
                4 + Math.random() * 5
        });
    }
}


function createCoinParticles(x, y) {

    for (let i = 0; i < 15; i++) {

        particles.push({

            x,

            y,

            vx:
                (Math.random() - 0.5) * 300,

            vy:
                (Math.random() - 0.5) * 300,

            life:
                0.6,

            size:
                3 + Math.random() * 5
        });
    }
}


function updateParticles(dt) {

    for (const p of particles) {

        p.x += p.vx * dt;

        p.y += p.vy * dt;

        p.vy += 500 * dt;

        p.life -= dt;
    }


    particles =
        particles.filter(
            p => p.life > 0
        );
}


function drawParticles() {

    for (const p of particles) {

        ctx.globalAlpha =
            Math.max(
                p.life,
                0
            );


        ctx.fillStyle =
            "#00eaff";


        ctx.fillRect(
            p.x,
            p.y,
            p.size,
            p.size
        );
    }


    ctx.globalAlpha = 1;
}


/* =====================================================
   DEATH
===================================================== */

function die() {

    if (!playing) return;


    playing = false;


    deathPercent.textContent =
        percentText.textContent;


    createCoinParticles(
        player.x,
        player.y
    );


    deathScreen.classList.remove(
        "hidden"
    );
}


/* =====================================================
   WIN
===================================================== */

function win() {

    if (!playing) return;


    playing = false;


    winScreen.classList.remove(
        "hidden"
    );
}


/* =====================================================
   DRAW
===================================================== */

function draw() {

    drawBackground();

    drawGround();

    drawPlatforms();

    drawSpikes();

    drawCoins();

    drawParticles();

    drawPlayer();
}


/* =====================================================
   GAME LOOP
===================================================== */

function loop(time) {

    if (!playing) {

        draw();

        return;
    }


    let dt =
        (time - lastTime) / 1000;


    lastTime = time;


    // Защита от огромного скачка
    // при переключении окна

    dt =
        Math.min(
            dt,
            0.033
        );


    update(dt);

    draw();


    requestAnimationFrame(loop);
}


/* =====================================================
   BUTTONS
===================================================== */

playButton.addEventListener(
    "click",
    startGame
);

restartButton.addEventListener(
    "click",
    startGame
);

againButton.addEventListener(
    "click",
    startGame
);


/* =====================================================
   INITIAL DRAW
===================================================== */

resetGame();

draw();