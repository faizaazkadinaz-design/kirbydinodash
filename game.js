// 1. ASSET MAPPING
const ASSETS = {
    kirby: "assets/kirby.png",
    kirbyCrouch: "assets/kirby-crouch.png",
    waddleDee: "assets/waddle-dee.png",
    brontoBurt: "assets/bronto-burt.png",
    bgFull: "assets/background.png", 
    sfxJump: "assets/poyo.mp3",
    sfxDeath: "assets/death.mp3",
    sfxScore: "assets/score.mp3"
};

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const gameOverScreen = document.getElementById("game-over-screen");

// Image Preloading
const imgK = new Image(); imgK.src = ASSETS.kirby;
const imgKC = new Image(); imgKC.src = ASSETS.kirbyCrouch;
const imgWD = new Image(); imgWD.src = ASSETS.waddleDee;
const imgBB = new Image(); imgBB.src = ASSETS.brontoBurt;
const imgBG = new Image(); imgBG.src = ASSETS.bgFull;

let frames, score, gameSpeed, isGameOver, obstacles, stars, level, spawnTimer;
let bgX = 0;
let animationId; // <--- TAMBAHKAN INI DI SINI

// 2. BACKGROUND SCROLLER
function drawBackground() {
    ctx.drawImage(imgBG, bgX, 0, canvas.width, canvas.height);
    ctx.drawImage(imgBG, bgX + canvas.width, 0, canvas.width, canvas.height);
    
    // Background bergeser lebih cepat sekarang
    bgX -= gameSpeed * 0.5; 
    if (Math.abs(bgX) >= canvas.width) bgX = 0;
}

// 3. OBSTACLE CLASS
class Obstacle {
    constructor(type) {
        this.type = type; // 'ground' atau 'air'
        this.width = 40; this.height = 40;
        this.x = canvas.width;
        // Posisi Y burung agak diturunkan sedikit agar pas dengan lompatan Kirby
        this.y = (type === 'air') ? 220 : 290; 
        this.angle = 0;
    }
    update() {
        this.x -= gameSpeed; 
        if (this.type === 'air') {
            this.y += Math.sin(this.angle) * 4; // Burung meliuk lebih agresif
            this.angle += 0.2;
        }
        const img = (this.type === 'air') ? imgBB : imgWD;
        if (img.complete) ctx.drawImage(img, this.x, this.y, this.width, this.height);
    }
}

// 4. KIRBY PHYSICS (UPGRADED: FAST & SNAPPY)
const kirby = {
    x: 60, y: 280, width: 45, height: 45, dy: 0,
    gravity: 1.2,      // Gravitasi jauh lebih berat (jatuh cepat)
    jumpPower: -16,    // Lompatan jauh lebih kuat (naik cepat)
    isGrounded: true, isCrouching: false, 
    
    draw() {
        let img = this.isCrouching ? imgKC : imgK;
        let h = this.isCrouching ? 32 : 45;
        let yOffset = this.isCrouching ? 13 : 0;
        if (img.complete) ctx.drawImage(img, this.x, this.y + yOffset, this.width, h);
    },
    update() {
        this.dy += this.gravity;
        this.y += this.dy;
        if (this.y + 45 >= 330) {  
            this.y = 330 - 45; this.dy = 0; this.isGrounded = true; 
        }
        this.draw();
    }
};

// 5. GAME LOGIC
function gameLoop() {
    if (isGameOver) {
        new Audio(ASSETS.sfxDeath).play().catch(() => {});
        gameOverScreen.classList.remove("hidden");
        return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();

    ctx.fillStyle = "#5c4e4e";
    ctx.font = "12px 'Press Start 2P'";
    ctx.fillText("Level: " + level, canvas.width / 2 - 45, 30);

    kirby.update();

    // 4. SPAWN LOGIC (Rapat dan Agresif)
    spawnTimer--;
    if (spawnTimer <= 0) {
        // Burung dan Waddle Dee langsung muncul secara acak dari awal (50:50)
        let type = Math.random() > 0.5 ? 'air' : 'ground';
        obstacles.push(new Obstacle(type));

        // Jarak kemunculan musuh dipersempit agar tidak ada momen layar kosong
        let minTime = Math.max(20, 60 - (gameSpeed * 2));
        let maxTime = Math.max(45, 100 - (gameSpeed * 3));
        spawnTimer = Math.floor(Math.random() * (maxTime - minTime + 1) + minTime);
    }

    // 5. Cek Tabrakan
    obstacles.forEach((obs, i) => {
        obs.update();
        if (kirby.x + 10 < obs.x + obs.width - 10 && 
            kirby.x + kirby.width - 10 > obs.x + 10 &&
            kirby.y + 10 < obs.y + obs.height - 10 && 
            kirby.y + kirby.height - 10 > obs.y + 10) {
            isGameOver = true;
        }
        if (obs.x < -50) obstacles.splice(i, 1);
    });

    // 6. Sistem Skor
    frames++;
    if (frames % 10 === 0) {
        score++;
        document.getElementById("score").innerText = score;
        
        if (score % 100 === 0) {
            level++;
            gameSpeed += 1.5; // Peningkatan kecepatan lebih drastis tiap naik level
            new Audio(ASSETS.sfxScore).play().catch(() => {});
        }
    }
    animationId = requestAnimationFrame(gameLoop); // <--- JADI SEPERTI INI
    }

// 6. CONTROLS
window.onkeydown = (e) => {
    if ((e.code === "Space" || e.code === "ArrowUp") && kirby.isGrounded) {
        kirby.dy = kirby.jumpPower; kirby.isGrounded = false;
        new Audio(ASSETS.sfxJump).play().catch(() => {});
    }
    if (e.code === "ArrowDown") kirby.isCrouching = true;
};
window.onkeyup = (e) => { if (e.code === "ArrowDown") kirby.isCrouching = false; };

function startGame() {
    // 1. Reset status game
    isGameOver = false;
    score = 0;
    level = 1;
    gameSpeed = 10;
    frames = 0;
    spawnTimer = 20;
    bgX = 0;
    
    // 2. Kosongkan rintangan lama
    obstacles = [];
    stars = [];

    // 3. Reset tampilan UI
    document.getElementById("score").innerText = "0";
    gameOverScreen.classList.add("hidden");

    // 4. Pastikan musik berputar
    if (bgMusic && bgMusic.paused) {
        bgMusic.play().catch(e => console.log("music paused..."));
    }

    // 5. Penting: Hentikan loop lama sebelum memulai yang baru
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    gameLoop();
}

// Tombol Restart yang diperbaiki
document.getElementById("restart-btn").onclick = (e) => {
    e.preventDefault();
    startGame();
};
function gameOver() {
    // ... kode game over yang sudah ada ...
    document.getElementById("bg-music").pause(); // Hentikan musik saat kalah
    document.getElementById("bg-music").currentTime = 0; // Reset ke awal
}
// UI Triggers
// Deklarasikan variabel musik di luar agar bisa diakses di mana saja
const bgMusic = new Audio("assets/24_Melody_Town.mp3");
bgMusic.loop = true; // Agar musik berputar terus
bgMusic.volume = 0.2; // Set intensitas 50%

document.getElementById("login-btn").onclick = () => {
    const inputField = document.getElementById("access-code");
    const loginBox = document.querySelector(".login-box");

    if (inputField.value === "poyostarlight") {
        document.getElementById("login-container").classList.add("hidden");
        document.getElementById("game-container").classList.remove("hidden");
        
        // Mulai putar musik saat login berhasil
        bgMusic.play().catch(error => {
            console.log("Poyo! The browser says no-no to the music... poy?:", error);
        });
        
        startGame();
    } else {
        loginBox.classList.add("shake");
        setTimeout(() => {
            loginBox.classList.remove("shake");
        }, 500);
        alert("oopsie! try again! 🌟");
    }
};