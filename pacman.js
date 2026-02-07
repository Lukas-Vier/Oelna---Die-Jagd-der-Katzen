const GAME_STATE = {
    LOADING: "LOADING",
    READY: "READY",
    PLAYING: "PLAYING",
    GAMEOVER: "GAMEOVER"
};

let currentState = GAME_STATE.LOADING;

//board
let board;
const rowCount = 21;
const columnCount = 19;
const tileSize = 32;
const boardWidth = columnCount*tileSize;
const boardHeight = rowCount*tileSize;
let context;

const powerPellets = new Set();     
let pelletSpots = [];             

const POWER_PELLET_COUNT = 4;     
const FRIGHTENED_DURATION = 7000;
let frightenedUntil = 0;            //global timer
const RESPAWN_DELAY = 3000;

//images
let bluecatImage;
let orangecatImage;
let redcatImage;
let whitecatImage;
let scaredcatImage;
let oelnadownImage;
let oelnaleftImage;
let oelnarightImage;
let oelnaupImage;
let wall

window.onload = function () {
    startLoadingScreen();
};

function startGame() {
    board = document.getElementById("board");
    board.height = boardHeight;
    board.width = boardWidth;
    context = board.getContext("2d");

    loadImages();
    loadMap();
    loadHighscores();
    updateHUD();

for (let cat of cats.values()) {
    cat.velocityX = 0;
    cat.velocityY = 0;
}

    draw(); 
    update();
    setState(GAME_STATE.READY);
}

 const titleMap = [ 
        "XXXXXXXXXXXXXXXXXXX",
        "X        X        X",
        "X XX XXX X XXX XX X",
        "X                 X",
        "X XX X XXXXX X XX X",
        "X    X       X    X",
        "XXXX XXXX XXXX XXXX",
        "OOOX X       X XOOO",
        "XXXX X XXrXX X XXXX",
        "O       bpo       O",
        "XXXX X XXXXX X XXXX",
        "OOOX X       X XOOO",
        "XXXX X XXXXX X XXXX",
        "X        X        X",
        "X XX XXX X XXX XX X",
        "X  X     P     X  X",
        "XX X X XXXXX X X XX",
        "X    X   X   X    X",
        "X XXXXXX X XXXXXX X",
        "X                 X",
        "XXXXXXXXXXXXXXXXXXX" 
    ];

    const walls = new Set();
    const foods = new Set();
    const cats = new Set();
    let oelna;

    const directions = ['U', 'D', 'L', 'R']; //up down left right
    let score = 0;
    let lives = 3;
    let gameOver = false;

function loadImages() {
    wallImage = new Image();
    wallImage.src = "./wall.png";

    bluecatImage = new Image();
    bluecatImage.src = "./bluecat.png";
    orangecatImage = new Image();
    orangecatImage.src = "./orangecat.png";
    redcatImage = new Image();
    redcatImage.src = "./redcat.png";
    whitecatImage = new Image();
    whitecatImage.src = "./whitecat.png";

    scaredcatImage = new Image();
    scaredcatImage.src = "./scaredcat.png";
    
    oelnadownImage = new Image();
    oelnadownImage.src = "./oelnadown.png";
    oelnaleftImage = new Image();
    oelnaleftImage.src = "./oelnaleft.png";
    oelnarightImage = new Image();
    oelnarightImage.src = "./oelnaright.png";
    oelnaupImage = new Image();
    oelnaupImage.src = "./oelnaup.png";
}

function loadMap() {
    walls.clear();
    foods.clear();
    cats.clear();
    powerPellets.clear();
    pelletSpots = [];

    for (let r = 0; r < rowCount; r++) {
        for (let c = 0; c < columnCount; c++) {
            const row = titleMap[r];
            const tileMapChar = row[c];

            const x = c * tileSize;
            const y = r * tileSize;

            if (tileMapChar == 'X') {
                walls.add(new Block(wallImage, x, y, tileSize, tileSize));
            }
            else if (tileMapChar == 'b') {
                const cat = new Block(bluecatImage, x, y, tileSize, tileSize);
                cat.baseImage = bluecatImage;
                cats.add(cat);
            }
            else if (tileMapChar == 'o') {
                const cat = new Block(orangecatImage, x, y, tileSize, tileSize);
                cat.baseImage = orangecatImage;
                cats.add(cat);
            }
            else if (tileMapChar == 'p') {
                const cat = new Block(whitecatImage, x, y, tileSize, tileSize);
                cat.baseImage = whitecatImage;
                cats.add(cat);
            }
            else if (tileMapChar == 'r') {
                const cat = new Block(redcatImage, x, y, tileSize, tileSize);
                cat.baseImage = redcatImage;
                cats.add(cat);
            }
            else if (tileMapChar == 'P') {
                oelna = new Block(oelnarightImage, x, y, tileSize, tileSize);
            }
            else if (tileMapChar == ' ') {
                //normal food
                const food = new Block(null, x + 14, y + 14, 4, 4);
                foods.add(food);

                //power-pellet spot
                pelletSpots.push({ x, y, r, c });
            }
        }
    }

    spawnRandomPowerPellets(POWER_PELLET_COUNT);
}

function draw() {
    context.clearRect(0, 0, board.width, board.height);
    context.drawImage(oelna.image, oelna.x, oelna.y, oelna.width, oelna.height);
    for (let cat of cats.values()) {
        if (cat.isEaten) continue;
    context.drawImage(cat.image, cat.x, cat.y, cat.width, cat.height);
    }
    for (let wall of walls.values()) {
        context.drawImage(wall.image, wall.x, wall.y, wall.width, wall.height);
    }
    context.fillStyle = 'white'
    for (let food of foods.values()) {
        context.fillRect(food.x, food.y, food.width, food.height);
    }

    //power-pellets
        context.fillStyle = "#ffff00";
    for (let pp of powerPellets.values()) {
        context.beginPath();
        context.arc(pp.x + pp.width / 2, pp.y + pp.height / 2, pp.width / 2, 0, Math.PI * 2);
        context.fill();
    }

    //score
    context.fillStyle = "white";
    context.font= "20px sans-serif";
    if (gameOver) {
        context.fillText("Game Over: " + String(score), tileSize/2, tileSize/2);
    }
}

function move() {

    oelna.x += oelna.velocityX;
    oelna.y += oelna.velocityY;

    for (let wall of walls.values()) {
        if (collision(oelna, wall)) {
            oelna.x -= oelna.velocityX;
            oelna.y -= oelna.velocityY;
            break;
        }
    }

    //cats
    for (let cat of cats.values()) {

        if (cat.isEaten) {
            if (Date.now() >= cat.respawnAt) {
                cat.isEaten = false;

                const dir = directions[Math.floor(Math.random() * 4)];
                cat.direction = dir;
                cat.updateVelocity();

                cat.image = (Date.now() < frightenedUntil) ? scaredcatImage : cat.baseImage;
            }
            continue;
        }

        if (isCenteredOnTile(cat)) {
            const newDir = chooseRandomValidDirection(cat);
            if (newDir !== cat.direction) cat.updateDirection(newDir);
        }

        cat.x += cat.velocityX;
        cat.y += cat.velocityY;

        for (let wall of walls.values()) {
            if (
                collision(cat, wall) ||
                cat.x < 0 || cat.x + cat.width > boardWidth ||
                cat.y < 0 || cat.y + cat.height > boardHeight
            ) {
                cat.x -= cat.velocityX;
                cat.y -= cat.velocityY;

                const newDirection = directions[Math.floor(Math.random() * 4)];
                cat.updateDirection(newDirection);
            }
        }

        if (collision(cat, oelna)) {
            if (cat.isFrightened) {
                score += 200;
                updateHUD();

                cat.isEaten = true;
                cat.respawnAt = Date.now() + RESPAWN_DELAY;

                cat.reset();
                cat.velocityX = 0;
                cat.velocityY = 0;
                continue;
            }

            lives -= 1;
            if (lives === 0) {
                saveHighscore(score);
                setState(GAME_STATE.GAMEOVER);
                return;
            }
            updateHUD();
            resetPositions();
        }
    }

    let foodEaten = null;
    for (let food of foods.values()) {
        if (collision(oelna, food)) {
            foodEaten = food;
            score += 10;
            updateHUD();
            break;
        }
    }
    if (foodEaten) foods.delete(foodEaten);

    let pelletEaten = null;
    for (let pp of powerPellets.values()) {
        if (collision(oelna, pp)) {
            pelletEaten = pp;
            break;
        }
    }
    if (pelletEaten) {
        powerPellets.delete(pelletEaten);
        frightenedUntil = Date.now() + FRIGHTENED_DURATION;
        setFrightenedMode(true);
    }

    if (foods.size === 0 && powerPellets.size === 0) {
        loadMap();
        resetPositions();

        frightenedUntil = 0;
        setFrightenedMode(false);
        return;
    }
}


function moveOelna(e) {

    if (currentState !== GAME_STATE.PLAYING) return;

    if (e.code == "ArrowUp" || e.code == "KeyW") {
        oelna.updateDirection('U');
    }
    else if (e.code == "ArrowDown" || e.code == "KeyS") {
        oelna.updateDirection('D');
    }
    else if (e.code == "ArrowLeft" || e.code == "KeyA") {
        oelna.updateDirection('L');
    }
    else if (e.code == "ArrowRight" || e.code == "KeyD") {
        oelna.updateDirection('R');
    }

    //upadte oelna images
    if (oelna.direction == 'U') {
        oelna.image = oelnaupImage;
    }
    else if (oelna.direction == 'D') {
        oelna.image = oelnadownImage;
    }
    else if (oelna.direction == 'L') {
        oelna.image = oelnaleftImage;
    }
    else if (oelna.direction == 'R') {
        oelna.image = oelnarightImage;
    }
}

function collision(a, b) {
    return  a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y;
}

function isCenteredOnTile(b) {
    return (b.x % tileSize === 0) && (b.y % tileSize === 0);
}

function oppositeDir(dir) {
    if (dir === 'U') return 'D';
    if (dir === 'D') return 'U';
    if (dir === 'L') return 'R';
    return 'L';
}

function canMoveInDirection(cat, dir) {

    const test = new Block(null, cat.x, cat.y, cat.width, cat.height);
    test.direction = dir;
    test.updateVelocity();

    test.x += test.velocityX;
    test.y += test.velocityY;

    if (test.x < 0 || test.x + test.width > boardWidth) return false;
    if (test.y < 0 || test.y + test.height > boardHeight) return false;

    for (let wall of walls.values()) {
        if (collision(test, wall)) return false;
    }
    return true;
}

function chooseRandomValidDirection(cat) {
    const options = [];
    const opp = oppositeDir(cat.direction);

    for (const d of directions) {
        if (d === opp) continue; 
        if (canMoveInDirection(cat, d)) options.push(d);
    }

    if (options.length === 0) {
        if (canMoveInDirection(cat, opp)) return opp;
        return cat.direction;
    }

    return options[Math.floor(Math.random() * options.length)];
}

function resetPositions() {
    oelna.reset();
    oelna.velocityX = 0;
    oelna.velocityY = 0;
    for (let cat of cats.values()) {
        cat.reset();
        const newDirection = directions[Math.floor(Math.random()*4)];
        cat.direction = newDirection;
        cat.updateVelocity();
    }
}

class Block {
    constructor(image, x, y, width, height) {
        this.image = image;
        this.baseImage = image;
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;

        this.startX = x;
        this.startY = y;

        this.direction = 'R';
        this.velocityX = 0;
        this.velocityY = 0;

        this.isFrightened = false;
        this.isEaten = false;
        this.respawnAt = 0;
    }

    updateDirection(direction) {
        const prevDirection = this.direction;
        this.direction = direction;
        this.updateVelocity();
        this.x += this.velocityX;
        this.y += this.velocityY;

        for (let wall of walls.values()) {
            if (collision (this, wall)) {
                this.x -= this.velocityX;
                this.y -= this.velocityY;
                this.direction = prevDirection;
                this.updateVelocity();
                return;
            }
        }
    }

    updateVelocity() {
        if (this.direction == 'U') {
            this.velocityX = 0;
            this.velocityY = -tileSize/4;
        }
        else if (this.direction == 'D') {
            this.velocityX = 0;
            this.velocityY = tileSize/4;
        }
        else if (this.direction == 'L') {
            this.velocityX = -tileSize/4;
            this.velocityY = 0;
        }
        else if (this.direction == 'R') {
            this.velocityX = tileSize/4;
            this.velocityY = 0;
        }
    }

    reset() {
        this.x = this.startX;
        this.y = this.startY;
    }
}

function startLoadingScreen() {
    const bar = document.getElementById("loading-bar");
    const loadingScreen = document.getElementById("loading-screen");
    const gameWrapper = document.querySelector(".game-wrapper");

    const credits = document.getElementById("loading-credits");
    const loadingUI = document.getElementById("loading-loading");

    if (!bar || !loadingScreen || !gameWrapper || !credits || !loadingUI) {
        console.error("Loading DOM elements missing!", {
            bar,
            loadingScreen,
            gameWrapper,
            credits,
            loadingUI
        });
        return;
    }

    loadingScreen.classList.add("credits-active");
    const creditsDuration = 6000;

    setTimeout(() => {
        credits.remove();
        loadingScreen.classList.remove("credits-active");

        loadingUI.classList.remove("hidden");

        const duration = 2500;
        const startTime = Date.now();

        function animate() {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            bar.style.width = (progress * 100) + "%";

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                loadingScreen.remove();
                gameWrapper.style.display = "flex";
                startGame();
                setState(GAME_STATE.READY);
            }
        }

        animate();
    }, creditsDuration);
}

function resetGame() {
    lives = 3;
    score = 0;

    frightenedUntil = 0;

    loadMap();
    resetPositions();
    setFrightenedMode(false);

    updateHUD();
}

function startOnFirstKey(e) {
    if (currentState === GAME_STATE.GAMEOVER) {
        resetGame();
    }

    if (currentState !== GAME_STATE.READY &&
        currentState !== GAME_STATE.GAMEOVER) return;

    for (let cat of cats.values()) {
        const dir = directions[Math.floor(Math.random() * 4)];
        cat.direction = dir;
        cat.updateVelocity();
    }

    setState(GAME_STATE.PLAYING);
}

function handleKeyInput(e) {
    if (currentState === GAME_STATE.READY ||
        currentState === GAME_STATE.GAMEOVER) {
        startOnFirstKey(e);
        return;
    }

    if (currentState === GAME_STATE.PLAYING) {
        moveOelna(e);
    }
}

function loadHighscores() {
    const list = document.getElementById("highscore-list");
    list.innerHTML = "";

    const scores = JSON.parse(localStorage.getItem("highscores")) || [];

    scores.slice(0, 5).forEach((score, index) => {
        const li = document.createElement("li");
        li.setAttribute("data-rank", index + 1);
        li.textContent = score;
        list.appendChild(li);
    });
}

function saveHighscore(newScore) {
    let scores = JSON.parse(localStorage.getItem("highscores")) || [];

    scores.push(newScore);
    scores.sort((a, b) => b - a);
    scores = scores.slice(0, 5); //top 5

    localStorage.setItem("highscores", JSON.stringify(scores));
    loadHighscores();
}

function setState(newState) {
    currentState = newState;

    let overlay = document.getElementById("start-overlay");
    const gameArea = document.querySelector(".game-layer");

    if (newState === GAME_STATE.READY || newState === GAME_STATE.GAMEOVER) {
        if (!overlay) {
            overlay = document.createElement("div");
            overlay.id = "start-overlay";
            gameArea.appendChild(overlay);
        }

        if (newState === GAME_STATE.READY) {
            overlay.innerHTML = `
                <div class="overlay-main">PRESS ANY KEY</div>
            `;
        }

        if (newState === GAME_STATE.GAMEOVER) {
            overlay.innerHTML = `
                <div class="overlay-main gameover">GAME OVER</div>
                <div class="overlay-sub">PRESS ANY KEY TO RESTART THE GAME</div>
            `;
        }

    } else {
        if (overlay) overlay.remove();
    }
}

document.addEventListener("keyup", handleKeyInput);

function updateHUD() {
    document.getElementById("score").textContent = "Score: " + score;
    document.getElementById("lives").textContent = "❤️".repeat(lives);
}



function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
}

function spawnRandomPowerPellets(count) {
    powerPellets.clear();

    const spots = pelletSpots.slice();
    shuffleArray(spots);

    const chosen = spots.slice(0, Math.min(count, spots.length));

    for (const s of chosen) {

        const pellet = new Block(null, s.x + 10, s.y + 10, 12, 12);
        powerPellets.add(pellet);

        for (let food of foods) {
            if (Math.abs(food.x - (s.x + 14)) < 2 && Math.abs(food.y - (s.y + 14)) < 2) {
                foods.delete(food);
                break;
            }
        }
    }
}


function setFrightenedMode(active) {
    for (let cat of cats.values()) {
        cat.isFrightened = active;
        if (cat.isEaten) continue;
        cat.image = active ? scaredcatImage : cat.baseImage;
    }
}

function updateFrightenedTimer() {
    if (frightenedUntil > 0 && Date.now() > frightenedUntil) {
        frightenedUntil = 0;
        setFrightenedMode(false);
    }
}

function update() {
    updateFrightenedTimer();

    if (currentState === GAME_STATE.PLAYING) {
        move();
    }

    draw();
    setTimeout(update, 50);
}