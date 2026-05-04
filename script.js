const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 800;
canvas.height = 600;

const gravity = 0.5;

class Player {
    constructor() {
        this.position = { x: 100, y: 100 };
        this.velocity = { x: 0, y: 0 };
        this.width = 30;
        this.height = 30;
        this.speed = 5;
        this.jumpStrength = 12;
        this.color = 'red';
        this.isDead = false;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
    }

    update() {
        this.draw();
        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;

        if (this.position.y + this.height + this.velocity.y <= canvas.height) {
            this.velocity.y += gravity;
        } else {
            // Death by falling out of bounds
            if (this.position.y > canvas.height) {
                this.isDead = true;
            }
        }
    }
}

class Platform {
    constructor({ x, y, width, height, color = '#684a1e' }) { // Ground brown
        this.position = { x, y };
        this.width = width;
        this.height = height;
        this.color = color;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
    }
}

class Enemy {
    constructor({ x, y }) {
        this.position = { x, y };
        this.velocity = { x: -2, y: 0 };
        this.width = 30;
        this.height = 30;
        this.color = 'brown'; // Goomba color
        this.isDead = false;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
    }

    update() {
        this.draw();
        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;
        this.velocity.y += gravity;
    }
}

class Goal {
    constructor({ x, y }) {
        this.position = { x, y };
        this.width = 10;
        this.height = 200;
        this.color = 'green';
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
        // Flag
        ctx.fillStyle = 'yellow';
        ctx.fillRect(this.position.x - 20, this.position.y, 20, 20);
    }
}

let player = new Player();
let platforms = [];
let enemies = [];
let goal = null;
let scrollOffset = 0;
let score = 0;
let gameState = 'playing'; // playing, gameover, win

const keys = {
    right: { pressed: false },
    left: { pressed: false },
    up: { pressed: false }
};

function init() {
    player = new Player();
    platforms = [
        new Platform({ x: -10, y: 550, width: 800, height: 50 }),
        new Platform({ x: 900, y: 550, width: 600, height: 50 }),
        new Platform({ x: 300, y: 400, width: 100, height: 20 }), // block
        new Platform({ x: 500, y: 300, width: 150, height: 20 }),
        new Platform({ x: 1600, y: 550, width: 800, height: 50 }),
        new Platform({ x: 2500, y: 550, width: 1000, height: 50 }),
        // Stairs
        new Platform({ x: 2000, y: 500, width: 50, height: 50 }),
        new Platform({ x: 2050, y: 450, width: 50, height: 100 }),
        new Platform({ x: 2100, y: 400, width: 50, height: 150 })
    ];
    
    enemies = [
        new Enemy({ x: 1200, y: 500 }),
        new Enemy({ x: 1800, y: 500 }),
        new Enemy({ x: 2800, y: 500 })
    ];

    goal = new Goal({ x: 3200, y: 350 });
    
    scrollOffset = 0;
    score = 0;
    gameState = 'playing';
    document.getElementById('score-display').innerText = `Score: ${score}`;
    document.getElementById('game-over').style.display = 'none';
    document.getElementById('level-clear').style.display = 'none';
}

function checkCollisions() {
    // Player - Platform collision
    platforms.forEach((platform) => {
        if (
            player.position.y + player.height <= platform.position.y &&
            player.position.y + player.height + player.velocity.y >= platform.position.y &&
            player.position.x + player.width >= platform.position.x &&
            player.position.x <= platform.position.x + platform.width
        ) {
            player.velocity.y = 0;
            player.position.y = platform.position.y - player.height;
        }
    });

    // Enemy - Platform collision
    enemies.forEach((enemy) => {
        platforms.forEach((platform) => {
            if (
                enemy.position.y + enemy.height <= platform.position.y &&
                enemy.position.y + enemy.height + enemy.velocity.y >= platform.position.y &&
                enemy.position.x + enemy.width >= platform.position.x &&
                enemy.position.x <= platform.position.x + platform.width
            ) {
                enemy.velocity.y = 0;
                enemy.position.y = platform.position.y - enemy.height;
            }
        });
    });

    // Player - Enemy collision
    enemies.forEach((enemy, index) => {
        if (enemy.isDead) return;

        // Player stomps enemy
        if (
            player.position.y + player.height <= enemy.position.y + 10 &&
            player.position.y + player.height + player.velocity.y >= enemy.position.y &&
            player.position.x + player.width >= enemy.position.x &&
            player.position.x <= enemy.position.x + enemy.width
        ) {
            player.velocity.y = -8; // Bounce
            enemy.isDead = true;
            score += 100;
            document.getElementById('score-display').innerText = `Score: ${score}`;
            setTimeout(() => {
                enemies.splice(index, 1);
            }, 0);
        } else if (
            // Player touches enemy side
            player.position.x + player.width >= enemy.position.x &&
            player.position.x <= enemy.position.x + enemy.width &&
            player.position.y + player.height > enemy.position.y &&
            player.position.y < enemy.position.y + enemy.height
        ) {
            player.isDead = true;
        }
    });

    // Player - Goal collision
    if (
        player.position.x + player.width >= goal.position.x &&
        player.position.x <= goal.position.x + goal.width &&
        player.position.y + player.height >= goal.position.y &&
        player.position.y <= goal.position.y + goal.height
    ) {
        gameState = 'win';
    }
}

function animate() {
    requestAnimationFrame(animate);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (gameState === 'playing') {
        if (player.isDead) {
            gameState = 'gameover';
        }

        platforms.forEach(platform => platform.draw());
        if (goal) goal.draw();
        
        enemies.forEach(enemy => {
            if (!enemy.isDead) enemy.update();
        });

        player.update();
        checkCollisions();

        // Player Movement and Camera Scrolling
        if (keys.right.pressed && player.position.x < 400) {
            player.velocity.x = player.speed;
        } else if (
            (keys.left.pressed && player.position.x > 100) ||
            (keys.left.pressed && scrollOffset === 0 && player.position.x > 0)
        ) {
            player.velocity.x = -player.speed;
        } else {
            player.velocity.x = 0;

            if (keys.right.pressed) {
                scrollOffset += player.speed;
                platforms.forEach(platform => platform.position.x -= player.speed);
                enemies.forEach(enemy => enemy.position.x -= player.speed);
                if (goal) goal.position.x -= player.speed;
            } else if (keys.left.pressed && scrollOffset > 0) {
                scrollOffset -= player.speed;
                platforms.forEach(platform => platform.position.x += player.speed);
                enemies.forEach(enemy => enemy.position.x += player.speed);
                if (goal) goal.position.x += player.speed;
            }
        }
    } else {
        // Draw static frame
        platforms.forEach(platform => platform.draw());
        if (goal) goal.draw();
        enemies.forEach(enemy => enemy.draw());
        player.draw();

        if (gameState === 'gameover') {
            document.getElementById('game-over').style.display = 'block';
        } else if (gameState === 'win') {
            document.getElementById('level-clear').style.display = 'block';
        }
    }
}

init();
animate();

window.addEventListener('keydown', ({ keyCode }) => {
    if (gameState !== 'playing') {
        if (keyCode === 32) { // Space
            init();
        }
        return;
    }
    
    switch (keyCode) {
        case 65: // A
        case 37: // Left
            keys.left.pressed = true;
            break;
        case 83: // S
        case 40: // Down
            break;
        case 68: // D
        case 39: // Right
            keys.right.pressed = true;
            break;
        case 87: // W
        case 38: // Up
        case 32: // Space
            if (player.velocity.y === 0) { // Only jump if on ground
                player.velocity.y -= player.jumpStrength;
            }
            break;
    }
});

window.addEventListener('keyup', ({ keyCode }) => {
    switch (keyCode) {
        case 65:
        case 37:
            keys.left.pressed = false;
            break;
        case 83:
        case 40:
            break;
        case 68:
        case 39:
            keys.right.pressed = false;
            break;
        case 87:
        case 38:
        case 32:
            keys.up.pressed = false;
            break;
    }
});
