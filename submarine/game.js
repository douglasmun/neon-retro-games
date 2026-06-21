// Game constants
const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;
const SUBMARINE_WIDTH = 60;
const SUBMARINE_HEIGHT = 20;
const TORPEDO_SPEED = 5;
const MISSILE_SPEED = 3;
const DEPTH_CHARGE_SPEED = 1;
const ENEMY_SUB_SPEED = 2;
const SURFACE_SPEED = 2;
const OXYGEN_DEPLETION_RATE = 0.04;
const FUEL_DEPLETION_RATE = 0.02;

// Game variables
let canvas, ctx;
let gameRunning = false;
let score = 0;
let level = 1;
let maxLevel = 5;
// Add these variables to track target movement:
let targetDirection = 1; // 1 for down, -1 for up
let targetOriginalY = 0; // Store initial Y position

// Player submarine
let submarine = {
    x: 100,
    y: 300,
    width: SUBMARINE_WIDTH,
    height: SUBMARINE_HEIGHT,
    depth: 200,
    speed: 3,
    oxygen: 100,
    torpedoes: 6,
    missiles: 4,
    fuel: 100,
    isSurfacing: false,
    isSubmerging: false,
    isSurfaced: false,
    surfaceTime: 0,
    invulnerable: 0,    // <-- Comma added here
    surfaceCooldown: 0,  // Prevents immediate re-surfacing
    maxDepthForSurfacing: 50  // Depth threshold for surfacing
};

// Game objects
let torpedoes = [];
let missiles = [];
let depthCharges = [];
let enemySubs = [];
let enemyShips = [];
let explosions = [];
let bubbles = [];
let ultimateTarget = null;
let sonarPulse = { active: false, radius: 0, x: 0, y: 0 };

// Game Credits
let showCredits = false;
let scrollPosition = GAME_HEIGHT;
const creditsText = [
    "MISSION ACCOMPLISHED",
    "You have saved the seas!",
    "",
    "NEON SUBMARINE COMMANDER",
    "",
    "Special Thanks To:",
    "Game Developer",
    "Douglas Mun",
    "",
    ""
];

// Level designs
const levels = [
    { 
        name: "Training Waters",
        briefing: "Prove your skills in these training waters. Destroy the target freighter to advance.",
        enemyShipCount: 2,
        enemySubCount: 1,
        depthChargeRate: 0.004,
        resupply: {
            torpedoes: 6,
            missiles: 4
        },
        ultimateTarget: { 
            x: 700, y: 300, 
            width: 50, height: 120,  // Consistent width
            health: 3,
            speed: 0,    // Stationary
            moveRange: 0
        }
    },
    { 
        name: "Enemy Convoy",
        briefing: "An enemy convoy approaches. Eliminate the flagship to disrupt their supply lines.",
        enemyShipCount: 3,
        enemySubCount: 2,
        depthChargeRate: 0.004,
        resupply: {
            torpedoes: 6,
            missiles: 4
        },
        ultimateTarget: { 
            x: 750, y: 250, 
            width: 50, height: 100,  // Same width, different height
            health: 5,
            speed: 1.0,
            moveRange: 80,
            directionChange: 0.003
        }
    },
    { 
        name: "Silent Hunt",
        briefing: "Navigate through enemy patrols and destroy the submarine tender.",
        enemyShipCount: 4,
        enemySubCount: 3,
        depthChargeRate: 0.006,
        resupply: {
            torpedoes: 6,
            missiles: 3
        },
        ultimateTarget: { 
            x: 720, y: 350, 
            width: 50, height: 80,  // Same width, slimmer profile
            health: 8,
            speed: 1.5,
            moveRange: 120,
            directionChange: 0.005,
            zigzag: true
        }
    },
    { 
        name: "Blockade Run",
        briefing: "Break through the enemy blockade and eliminate the command ship.",
        enemyShipCount: 5,
        enemySubCount: 4,
        depthChargeRate: 0.008,
        resupply: {
            torpedoes: 6,
            missiles: 2
        },
        ultimateTarget: { 
            x: 680, y: 280, 
            width: 50, height: 60,  // Same width, even slimmer
            health: 12,
            speed: 2.0,
            moveRange: 150,
            directionChange: 0.008,
            zigzag: true,
            speedBoost: 1.2
        }
    },
    { 
        name: "Final Strike",
        briefing: "The enemy's supercarrier has been located. This is our chance to end the war!",
        enemyShipCount: 6,
        enemySubCount: 5,
        depthChargeRate: 0.01,
        resupply: {
            torpedoes: 8,
            missiles: 2
        },
        ultimateTarget: { 
            x: 650, y: 320, 
            width: 50, height: 40,  // Same width, smallest height
            health: 20,
            speed: 2.5,
            moveRange: 200,
            directionChange: 0.01,
            zigzag: true,
            speedBoost: 1.5,
            escorts: 2  // Added protection
        }
    }
];


// Initialize game
function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    // Set up event listeners
    document.getElementById('startButton').addEventListener('click', startGame);
    document.getElementById('restartButton').addEventListener('click', restartGame);
    document.getElementById('nextLevelButton').addEventListener('click', startNextLevel);
    
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    
    // Draw start screen
    drawStartScreen();
}

// Draw start screen
function drawStartScreen() {
    ctx.fillStyle = '#000033';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    // Title
    ctx.fillStyle = '#00ffff';
    ctx.font = '48px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NEON SUBMARINE COMMANDER', GAME_WIDTH/2, 100);
    
    // Instructions
    ctx.font = '18px "Courier New", monospace';
    ctx.fillText('Captain! The Cold War has turned hot and our submarine is the last line of defense.', GAME_WIDTH/2, 180);
    ctx.fillText('Your mission: Destroy high-value targets while evading enemy forces.', GAME_WIDTH/2, 220);
    
    ctx.fillText('Controls:', GAME_WIDTH/2, 280);
    ctx.fillText('↑↓ - Change depth | ←→ - Move | SPACE - Fire Torpedo | M - Launch Missile | S - Surface', GAME_WIDTH/2, 320);
    
    // Start button
    ctx.fillStyle = 'rgba(0, 255, 255, 0.3)';
    ctx.fillRect(GAME_WIDTH/2 - 100, 400, 200, 50);
    ctx.fillStyle = '#00ffff';
    ctx.font = '24px "Courier New", monospace';
    ctx.fillText('BEGIN MISSION', GAME_WIDTH/2, 430);
}

// Start the game
function startGame() {
    gameRunning = true;
    score = 0;
    level = 1;
    
    resetSubmarine();
    setupLevel(level);
    
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('gameOverScreen').style.display = 'none';
    document.getElementById('levelCompleteScreen').style.display = 'none';
    
    updateUI();
    gameLoop();
}

// Restart the game - improved version
function restartGame() {
    // Reset game state variables
    gameRunning = true;
    score = 0;
    level = 1;
    showCredits = false;
    scrollPosition = GAME_HEIGHT;
    
    // Reset all game objects
    torpedoes = [];
    missiles = [];
    depthCharges = [];
    enemySubs = [];
    enemyShips = [];
    explosions = [];
    bubbles = [];
    ultimateTarget = null;
    sonarPulse = { active: false, radius: 0, x: 0, y: 0 };
    
    // Reset keys state
    keys = {};
    
    // Reset submarine
    resetSubmarine();
    
    // Setup initial level
    setupLevel(level);
    
    // Hide all UI screens
    document.getElementById('gameOverScreen').style.display = 'none';
    document.getElementById('levelCompleteScreen').style.display = 'none';
    document.getElementById('startScreen').style.display = 'none';
    
    // Update UI and start game loop
    updateUI();
    gameLoop();
}

// Start next level
function startNextLevel() {
    gameRunning = true;
    level++;
    
    if (level > maxLevel) {
        level = 1;
        score += 1000;
    }
    
    resetSubmarine();
    setupLevel(level);
    
    document.getElementById('levelCompleteScreen').style.display = 'none';
    
    updateUI();
    gameLoop();
}

// Reset submarine to initial state
function resetSubmarine() {
    submarine.x = 100;
    submarine.y = 300;
    submarine.depth = 200;
    submarine.oxygen = 100;
    submarine.fuel = 100;
    submarine.isSurfacing = false;
    submarine.isSubmerging = false;
    submarine.isSurfaced = false;
    submarine.surfaceTime = 0;
    submarine.invulnerable = 0;
    submarine.surfaceCooldown = 0;
    
    // Ensure this is getting the correct missile count
    const levelData = levels[level-1];
    submarine.torpedoes = levelData.resupply?.torpedoes || 10;
    submarine.missiles = levelData.resupply?.missiles || 4;
    console.log("Reset submarine with missiles:", submarine.missiles); // Debug
}

// Set up level
function setupLevel(levelNum) {
    // Clear all game objects
    torpedoes = [];
    missiles = [];
    depthCharges = [];
    enemySubs = [];
    enemyShips = [];
    explosions = [];
    bubbles = [];
    
    const levelData = levels[levelNum - 1];
    
    // Create enemy ships
    for (let i = 0; i < levelData.enemyShipCount; i++) {
        enemyShips.push({
            x: 300 + Math.random() * 400,
            y: 50 + Math.random() * 100,
            width: 60,
            height: 20,
            speed: 1 + Math.random() * 1,
            direction: Math.random() > 0.5 ? 1 : -1
        });
    }
    
    // Create enemy subs
    for (let i = 0; i < levelData.enemySubCount; i++) {
        enemySubs.push({
            x: 400 + Math.random() * 300,
            y: 200 + Math.random() * 200,
            width: 50,
            height: 20,
            speed: 1 + Math.random() * 1,
            direction: Math.random() > 0.5 ? 1 : -1,
            fireCooldown: 0
        });
    }
    
    // Set ultimate target
    ultimateTarget = {
        x: levelData.ultimateTarget.x,
        y: levelData.ultimateTarget.y,
        width: levelData.ultimateTarget.width,
        height: levelData.ultimateTarget.height,
        health: levelData.ultimateTarget.health,
        maxHealth: levelData.ultimateTarget.health
    };
    
    // Initialize target movement
    if (level >= 2) {
        ultimateTarget.direction = 1; // Start moving down
        ultimateTarget.originalY = levels[level-1].ultimateTarget.y;
    }

    // Update UI
    updateUI();
}

// Function to display the credits:
function drawCredits() {
    // Dark blue background
    ctx.fillStyle = '#000033';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    // Starfield effect
    ctx.fillStyle = 'white';
    for (let i = 0; i < 100; i++) {
        ctx.fillRect(
            Math.random() * GAME_WIDTH,
            (Math.random() * GAME_HEIGHT + scrollPosition) % GAME_HEIGHT,
            1, 1
        );
    }
    
    // Add pulsating title
    if (creditsText[0] === "MISSION ACCOMPLISHED") {
        const pulse = Math.sin(Date.now()/500) * 0.5 + 0.5;
        ctx.fillStyle = `rgba(0, 255, 255, ${pulse})`;
        ctx.font = '36px "Courier New", monospace';
        ctx.fillText(creditsText[0], GAME_WIDTH/2, scrollPosition);
        ctx.font = '24px "Courier New", monospace';
    }

    // Add submarine silhouette flying through stars
    ctx.fillStyle = 'rgba(0, 255, 255, 0.7)';
    const subX = GAME_WIDTH/2 + Math.sin(Date.now()/2000) * 200;
    const subY = (scrollPosition + 400) % GAME_HEIGHT;
    ctx.beginPath();
    ctx.ellipse(subX, subY, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw scrolling text
    ctx.fillStyle = '#00ffff';
    ctx.font = '24px "Courier New", monospace';
    ctx.textAlign = 'center';
    
    let yPos = scrollPosition;
    for (let line of creditsText) {
        if (yPos > -20 && yPos < GAME_HEIGHT) {
            ctx.fillText(line, GAME_WIDTH/2, yPos);
        }
        yPos += 30;
    }
    
    // Scroll upward
    scrollPosition -= 0.5;
    
    // Loop or return to title
    if (scrollPosition < -yPos) {
        scrollPosition = GAME_HEIGHT;
    }

    // Reset Submarine fuel and oxygen to reduce to zero
    submarine.oxygen = 100;
    submarine.fuel = 100;
}

// Main game loop
function gameLoop() {
    if (!gameRunning) return;
    
    update();
    render();
    
    requestAnimationFrame(gameLoop);
}

function handleUltimateTargetHit(projectile) {
    // Remove the projectile
    if (projectile.type === 'torpedo') {
        torpedoes = torpedoes.filter(t => t !== projectile);
    } else if (projectile.type === 'missile') {
        missiles = missiles.filter(m => m !== projectile);
    }
    
    // Reduce target health
    ultimateTarget.health--;
    
    // Create explosion
    explosions.push({
        x: projectile.x,
        y: projectile.y,
        radius: 30,
        life: 40
    });
    
    // Add score
    score += 50;
    
    // Check if target is destroyed
    if (ultimateTarget.health <= 0) {
        // Big explosion
        explosions.push({
            x: ultimateTarget.x + ultimateTarget.width/2,
            y: ultimateTarget.y + ultimateTarget.height/2,
            radius: 100,
            life: 60
        });
        
        // Add bonus score
        score += 500 * level;
        
        // Level complete
        levelComplete();
    }
    
    updateUI();
}

function handleEnemyHit(projectile, enemy, scoreValue) {
    // Create appropriate explosion based on projectile type
    const explosionSize = projectile.type === 'missile' ? 50 : 30;
    
    explosions.push({
        x: enemy.x + enemy.width/2,
        y: enemy.y + enemy.height/2,
        radius: explosionSize,
        life: explosionSize
    });
    
    // Remove the projectile and enemy
    if (projectile.type === 'torpedo') {
        torpedoes = torpedoes.filter(t => t !== projectile);
    } else {
        missiles = missiles.filter(m => m !== projectile);
    }
    
    // Add score
    score += scoreValue;
    updateUI();
}

function handleSubmarineHit(projectile) {
    // Remove the projectile
    torpedoes = torpedoes.filter(t => t !== projectile);
    
    // Create explosion
    explosions.push({
        x: submarine.x + submarine.width/2,
        y: submarine.y + submarine.height/2,
        radius: 30,
        life: 40
    });
    
    // Apply damage
    submarine.oxygen -= 20;
    submarine.fuel -= 10;
    submarine.invulnerable = 60;
    
    updateUI();
    
    // Check for game over
    if (submarine.oxygen <= 0 || submarine.fuel <= 0) {
        gameOver();
    }
}

function update() {
    // Update invulnerability timer
    if (submarine.invulnerable > 0) {
        submarine.invulnerable--;
    }

    // Update submarine position and depth
    updateSubmarineMovement();

    // Handle surfacing and submerging
    updateSurfacingMechanics();

    // Update resources and check game over
    if (updateResourcesAndGameOver()) return;

    // Check collisions with enemy subs
    if (checkEnemySubCollisions()) return;

    // Update all projectiles and check their collisions
    if (updateProjectiles()) return;

    // Update enemy movements and attacks
    updateEnemies();

    // Update ultimate target movement
    updateUltimateTarget();

    // Update all visual effects
    updateEffects();

    // Update UI
    updateUI();
}

// Helper functions for the main update()
function updateSubmarineMovement() {
    // Horizontal movement
    if (keys.ArrowLeft && submarine.x > 0) {
        submarine.x -= submarine.speed;
    }
    if (keys.ArrowRight && submarine.x < GAME_WIDTH - submarine.width) {
        submarine.x += submarine.speed;
    }

    // Vertical movement (only when not surfacing/surfaced)
    if (!submarine.isSurfacing && !submarine.isSurfaced && !submarine.isSubmerging) {
        if (keys.ArrowUp) {
            submarine.depth = Math.max(50, submarine.depth - 1);
            submarine.y = Math.max(100, submarine.y - 1);
        }
        if (keys.ArrowDown) {
            submarine.depth = Math.min(500, submarine.depth + 1);
            submarine.y = Math.min(450, submarine.y + 1);
        }
    }
}

function updateSurfacingMechanics() {
    // Decrement surface cooldown if active
    if (submarine.surfaceCooldown > 0) {
        submarine.surfaceCooldown--;
    }

    // Start surfacing
    if (keys.s && canSurface()) {
        submarine.isSurfacing = true;
        submarine.isSubmerging = false;
        submarine.isSurfaced = false;
    }

    // Surfacing process
    if (submarine.isSurfacing) {
        submarine.y = Math.max(50, submarine.y - SURFACE_SPEED);
        if (submarine.y <= 50) {
            submarine.isSurfacing = false;
            submarine.isSurfaced = true;
            submarine.surfaceTime = 0;
            submarine.surfaceCooldown = 180; // 3 second cooldown after surfacing
            
            // Replenish resources
            submarine.oxygen = 100;
            // submarine.fuel = 100;
            submarine.torpedoes = levels[level-1].resupply?.torpedoes || 10;
            submarine.missiles = levels[level-1].resupply?.missiles || 4;
        }
    }

    // While surfaced
    if (submarine.isSurfaced) {
        submarine.surfaceTime++;
        
        // Submerge after 3 seconds or when 's' released
        if (submarine.surfaceTime > 180 || !keys.s) {
            submarine.isSurfaced = false;
            submarine.isSubmerging = true;
        }
    }

    // Submerging process
    if (submarine.isSubmerging) {
        submarine.y = Math.min(100, submarine.y + SURFACE_SPEED);
        if (submarine.y >= 100) {
            submarine.isSubmerging = false;
        }
    }
}

function canSurface() {
    return submarine.depth <= submarine.maxDepthForSurfacing && 
           !submarine.isSurfacing && 
           !submarine.isSurfaced &&
           !submarine.isSubmerging &&
           submarine.surfaceCooldown <= 0;
}

function updateResourcesAndGameOver() {
    // Deplete resources (only when not surfaced)
    if (!submarine.isSurfaced) {
        submarine.oxygen = Math.max(0, submarine.oxygen - OXYGEN_DEPLETION_RATE);
        submarine.fuel = Math.max(0, submarine.fuel - FUEL_DEPLETION_RATE);
    }

    // Check for game over
    if (submarine.oxygen <= 0 || submarine.fuel <= 0) {
        gameOver();
        return true;
    }
    return false;
}

function checkEnemySubCollisions() {
    if (submarine.invulnerable <= 0) {
        for (let i = enemySubs.length - 1; i >= 0; i--) {
            if (checkCollision(submarine, enemySubs[i])) {
                handleSubmarineCollision(enemySubs[i]);
                enemySubs.splice(i, 1);
                
                if (submarine.oxygen <= 0 || submarine.fuel <= 0) {
                    gameOver();
                    return true;
                }
                break;
            }
        }
    }
    return false;
}

function handleSubmarineCollision(enemySub) {
    // Create explosions
    explosions.push({
        x: submarine.x + submarine.width/2,
        y: submarine.y + submarine.height/2,
        radius: 40,
        life: 40
    });
    explosions.push({
        x: enemySub.x + enemySub.width/2,
        y: enemySub.y + enemySub.height/2,
        radius: 40,
        life: 40
    });
    
    // Apply damage
    submarine.oxygen -= 30;
    submarine.fuel -= 30;
    submarine.invulnerable = 60;
    updateUI();
}

function updateProjectiles() {
    // Update torpedoes
    for (let i = torpedoes.length - 1; i >= 0; i--) {
        torpedoes[i].x += torpedoes[i].friendly ? TORPEDO_SPEED : -TORPEDO_SPEED;
        
        // Remove off-screen torpedoes
        if (torpedoes[i].x < 0 || torpedoes[i].x > GAME_WIDTH) {
            torpedoes.splice(i, 1);
            continue;
        }

        // Check collisions
        if (checkProjectileCollisions(torpedoes[i], i)) return true;
    }

    // Update missiles
    for (let i = missiles.length - 1; i >= 0; i--) {
        missiles[i].y -= MISSILE_SPEED;
        
        // Remove off-screen missiles
        if (missiles[i].y < 0) {
            missiles.splice(i, 1);
            continue;
        }

        // Check collisions
        if (checkProjectileCollisions(missiles[i], i)) return true;
    }
    return false;
}

function checkProjectileCollisions(projectile, index) {
    // Add type to projectile
    projectile.type = Array.isArray(torpedoes) && torpedoes.includes(projectile) ? 'torpedo' : 'missile';
    
    // Friendly projectiles (player's)
    if (projectile.friendly) {
        // Check enemy subs
        for (let j = enemySubs.length - 1; j >= 0; j--) {
            if (checkCollision(projectile, enemySubs[j])) {
                handleEnemyHit(projectile, enemySubs[j], 50);
                enemySubs.splice(j, 1);
                return false;
            }
        }

        // Check enemy ships (only for missiles)
        if (projectile.type === 'missile') {
            for (let j = enemyShips.length - 1; j >= 0; j--) {
                if (checkCollision(projectile, enemyShips[j])) {
                    handleEnemyHit(projectile, enemyShips[j], 30);
                    enemyShips.splice(j, 1);
                    return false;
                }
            }
        }

        // Check ultimate target
        if (ultimateTarget && checkCollision(projectile, ultimateTarget)) {
            handleUltimateTargetHit(projectile);
            return ultimateTarget.health <= 0;
        }
    } 
    // Enemy projectiles
    else if (checkCollision(projectile, submarine) && submarine.invulnerable <= 0) {
        handleSubmarineHit(projectile);
        return submarine.oxygen <= 0 || submarine.fuel <= 0;
    }
    return false;
}

function updateEnemies() {
    // Update enemy ships
    for (let ship of enemyShips) {
        ship.x += ship.speed * ship.direction;
        
        // Change direction at edges
        if (ship.x < 0 || ship.x > GAME_WIDTH - ship.width) {
            ship.direction *= -1;
        }
        
        // Drop depth charges
        if (Math.random() < levels[level-1].depthChargeRate && submarine.depth > 100) {
            depthCharges.push(createDepthCharge(ship));
        }
    }
    
    // Update enemy subs
    for (let sub of enemySubs) {
        sub.x += sub.speed * sub.direction;
        
        // Change direction at edges
        if (sub.x < 0 || sub.x > GAME_WIDTH - sub.width) {
            sub.direction *= -1;
        }
        
        // Fire torpedoes
        if (sub.fireCooldown <= 0 && shouldFireAtPlayer(sub)) {
            torpedoes.push(createEnemyTorpedo(sub));
            sub.fireCooldown = 120;
        } else {
            sub.fireCooldown--;
        }
    }
}

function updateUltimateTarget() {
    if (ultimateTarget && ultimateTarget.speed > 0) {
        // Vertical movement
        ultimateTarget.y += ultimateTarget.speed * ultimateTarget.direction;
        
        // Change direction at boundaries
        const originalY = levels[level-1].ultimateTarget.y;
        if (ultimateTarget.y > originalY + ultimateTarget.moveRange || 
            ultimateTarget.y < originalY - ultimateTarget.moveRange) {
            ultimateTarget.direction *= -1;
        }
        
        // Random direction changes
        if (ultimateTarget.directionChange && Math.random() < ultimateTarget.directionChange) {
            ultimateTarget.direction *= -1;
        }
        
        // Zigzag movement
        if (ultimateTarget.zigzag) {
            ultimateTarget.x += Math.sin(Date.now()/500) * 1.5;
        }
        
        // Speed boost when damaged
        if (ultimateTarget.speedBoost) {
            const healthPercent = ultimateTarget.health / levels[level-1].ultimateTarget.health;
            if (healthPercent < 0.5) {
                ultimateTarget.speed = levels[level-1].ultimateTarget.speed * ultimateTarget.speedBoost;
            }
        }
    }
}

function updateEffects() {
    // Update depth charges
    for (let i = depthCharges.length - 1; i >= 0; i--) {
        depthCharges[i].y += depthCharges[i].speed;
        
        // Remove off-screen charges
        if (depthCharges[i].y > GAME_HEIGHT) {
            depthCharges.splice(i, 1);
            continue;
        }
        
        // Check collision with player
        if (!submarine.isSurfaced && submarine.invulnerable <= 0 && 
            checkDepthChargeCollision(depthCharges[i])) {
            handleDepthChargeHit(depthCharges[i]);
            depthCharges.splice(i, 1);
        }
    }
    
    // Update explosions
    for (let i = explosions.length - 1; i >= 0; i--) {
        if (--explosions[i].life <= 0) {
            explosions.splice(i, 1);
        }
    }
    
    // Update bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
        bubbles[i].y -= bubbles[i].speed;
        if ((bubbles[i].radius -= 0.1) <= 0) {
            bubbles.splice(i, 1);
        }
    }
    
    // Add random bubbles
    if (Math.random() < 0.1) {
        bubbles.push(createBubble());
    }
    
    // Update sonar pulse
    if (sonarPulse.active && (sonarPulse.radius += 5) > 500) {
        sonarPulse.active = false;
    }
}

// Additional helper functions
function createDepthCharge(ship) {
    return {
        x: ship.x + ship.width/2,
        y: ship.y + ship.height,
        radius: 5,
        speed: DEPTH_CHARGE_SPEED
    };
}

function shouldFireAtPlayer(sub) {
    return Math.abs(sub.y - submarine.y) < 50 && sub.x < submarine.x;
}

function createEnemyTorpedo(sub) {
    return {
        x: sub.x,
        y: sub.y + sub.height/2,
        width: 10,
        height: 5,
        friendly: false
    };
}

function checkDepthChargeCollision(charge) {
    const chargeArea = {
        x: charge.x - charge.radius,
        y: charge.y - charge.radius,
        width: charge.radius * 2,
        height: charge.radius * 2
    };
    return checkCollision(chargeArea, submarine);
}

function handleDepthChargeHit(charge) {
    explosions.push({
        x: charge.x,
        y: charge.y,
        radius: 30,
        life: 40
    });
    submarine.oxygen -= 20;
    submarine.fuel -= 20;
    submarine.invulnerable = 60;
}

function createBubble() {
    return {
        x: submarine.x + Math.random() * submarine.width,
        y: submarine.y + submarine.height,
        radius: 2 + Math.random() * 3,
        speed: 1 + Math.random() * 2
    };
}

// Render game
function render() {
    // Clear canvas
    ctx.fillStyle = '#000033';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    // Show Credits if the Mission and Levels are completed. 
    if (showCredits) {
        drawCredits();
        return;
    }

    // Draw gradient for depth effect
    const depthGradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    depthGradient.addColorStop(0, 'rgba(0, 50, 100, 0.2)');
    depthGradient.addColorStop(1, 'rgba(0, 0, 20, 0.8)');
    ctx.fillStyle = depthGradient;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    // Draw sonar grid
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    
    for (let x = 0; x < GAME_WIDTH; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, GAME_HEIGHT);
        ctx.stroke();
    }
    
    for (let y = 0; y < GAME_HEIGHT; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(GAME_WIDTH, y);
        ctx.stroke();
    }
    
    // Draw sonar pulse
    if (sonarPulse.active) {
        ctx.beginPath();
        ctx.arc(sonarPulse.x, sonarPulse.y, sonarPulse.radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.stroke();
    }
    
    // Draw bubbles
    ctx.fillStyle = 'rgba(0, 255, 255, 0.5)';
    for (let bubble of bubbles) {
        ctx.beginPath();
        ctx.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Draw enemy ships
    ctx.fillStyle = '#ff5555';
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 2;
    for (let ship of enemyShips) {
        ctx.beginPath();
        ctx.moveTo(ship.x, ship.y);
        ctx.lineTo(ship.x + ship.width, ship.y);
        ctx.lineTo(ship.x + ship.width - 10, ship.y + ship.height);
        ctx.lineTo(ship.x + 10, ship.y + ship.height);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Draw ship lights
        ctx.fillStyle = 'rgba(255, 255, 0, 0.7)';
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(ship.x + 15 + i * 15, ship.y + 2, 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#ff5555';
    }
    
    // Draw enemy subs
    ctx.fillStyle = '#ff5555';
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 2;
    for (let sub of enemySubs) {
        // Sub body
        ctx.beginPath();
        ctx.ellipse(sub.x + sub.width/2, sub.y + sub.height/2, sub.width/2, sub.height/2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Conning tower
        ctx.fillRect(sub.x + sub.width/2 - 5, sub.y - 5, 10, 10);
        
        // Lights
        ctx.fillStyle = 'rgba(255, 0, 0, 0.7)';
        ctx.beginPath();
        ctx.arc(sub.x + 10, sub.y + sub.height/2, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff5555';
    }


    // Draw ultimate target
    if (ultimateTarget) {
        ctx.font = '12px Arial';
        ctx.fillStyle = 'gold';
        ctx.fillText(`L${level}`, ultimateTarget.x + 10, ultimateTarget.y + 20);
        ctx.strokeStyle = 'gold';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ultimateTarget.x, ultimateTarget.y);
        ctx.lineTo(ultimateTarget.x + ultimateTarget.width, ultimateTarget.y);
        ctx.lineTo(ultimateTarget.x + ultimateTarget.width, ultimateTarget.y + ultimateTarget.height);
        ctx.lineTo(ultimateTarget.x, ultimateTarget.y + ultimateTarget.height);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Draw health bar
        const healthPercent = ultimateTarget.health / ultimateTarget.maxHealth;
        ctx.fillStyle = 'red';
        ctx.fillRect(ultimateTarget.x, ultimateTarget.y - 10, ultimateTarget.width, 5);
        ctx.fillStyle = 'lime';
        ctx.fillRect(ultimateTarget.x, ultimateTarget.y - 10, ultimateTarget.width * healthPercent, 5);
        
        // Draw golden glow
        ctx.shadowColor = 'gold';
        ctx.shadowBlur = 20;
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    // Draw escort ships for final level
    if (level === 5 && ultimateTarget.escorts) {
        ctx.fillStyle = 'rgba(255, 100, 100, 0.7)';
        // Left escort
        ctx.fillRect(ultimateTarget.x - 60, ultimateTarget.y + 20, 40, 20);
        // Right escort
        ctx.fillRect(ultimateTarget.x + ultimateTarget.width + 20, ultimateTarget.y + 20, 40, 20);
    }
    
    // Draw depth charges
    ctx.fillStyle = '#ff5555';
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 2;
    for (let charge of depthCharges) {
        ctx.beginPath();
        ctx.arc(charge.x, charge.y, charge.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
    
    // Draw torpedoes
    for (let torpedo of torpedoes) {
        if (torpedo.friendly) {
            ctx.fillStyle = '#00ffff';
            ctx.strokeStyle = '#00ffff';
        } else {
            ctx.fillStyle = '#ff5555';
            ctx.strokeStyle = '#ff0000';
        }
        
        ctx.beginPath();
        ctx.moveTo(torpedo.x, torpedo.y);
        ctx.lineTo(torpedo.x + torpedo.width, torpedo.y + torpedo.height/2);
        ctx.lineTo(torpedo.x, torpedo.y + torpedo.height);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Bubble trail
        if (torpedo.friendly && Math.random() < 0.3) {
            bubbles.push({
                x: torpedo.x - 5,
                y: torpedo.y + torpedo.height/2,
                radius: 1 + Math.random() * 2,
                speed: 1 + Math.random()
            });
        }
    }
    
    // Draw missiles
    ctx.fillStyle = '#ffff00';
    ctx.strokeStyle = '#ff9900';
    ctx.lineWidth = 2;
    for (let missile of missiles) {
        // Missile body
        ctx.beginPath();
        ctx.moveTo(missile.x, missile.y + missile.height);
        ctx.lineTo(missile.x + missile.width/2, missile.y);
        ctx.lineTo(missile.x + missile.width, missile.y + missile.height);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Flame effect
        const flameSize = 10 + Math.random() * 5;
        ctx.fillStyle = `rgba(255, ${100 + Math.random() * 155}, 0, 0.7)`;
        ctx.beginPath();
        ctx.moveTo(missile.x + missile.width/4, missile.y + missile.height);
        ctx.lineTo(missile.x + missile.width*3/4, missile.y + missile.height);
        ctx.lineTo(missile.x + missile.width/2, missile.y + missile.height + flameSize);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffff00';
    }
    
    // Draw explosions
    for (let explosion of explosions) {
        const gradient = ctx.createRadialGradient(
            explosion.x, explosion.y, 0,
            explosion.x, explosion.y, explosion.radius
        );
        gradient.addColorStop(0, 'rgba(255, 255, 0, 0.8)');
        gradient.addColorStop(0.5, 'rgba(255, 100, 0, 0.5)');
        gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(explosion.x, explosion.y, explosion.radius, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Draw player submarine
    if (!submarine.isSurfaced) {
        // Submarine body underwater drawing code
        ctx.fillStyle = submarine.invulnerable > 0 && submarine.invulnerable % 10 < 5 ? '#ff0000' : '#00ffff';
        ctx.strokeStyle = submarine.invulnerable > 0 && submarine.invulnerable % 10 < 5 ? '#ff0000' : '#00ffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(
            submarine.x + submarine.width/2, 
            submarine.y + submarine.height/2, 
            submarine.width/2, 
            submarine.height/2, 
            0, 0, Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
        
        // Conning tower
        ctx.fillRect(
            submarine.x + submarine.width/2 - 5, 
            submarine.y - 10, 
            10, 
            15
        );
        
        // Propeller
        ctx.beginPath();
        ctx.moveTo(submarine.x, submarine.y + submarine.height/2 - 5);
        ctx.lineTo(submarine.x - 10, submarine.y + submarine.height/2);
        ctx.lineTo(submarine.x, submarine.y + submarine.height/2 + 5);
        ctx.closePath();
        ctx.fill();
        
        // Portholes
        ctx.fillStyle = 'rgba(0, 200, 255, 0.7)';
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(
                submarine.x + 15 + i * 15, 
                submarine.y + submarine.height/2, 
                3, 0, Math.PI * 2
            );
            ctx.fill();
        }
        
        // Sonar ping effect
        if (Math.random() < 0.05) {
            sonarPulse.active = true;
            sonarPulse.radius = 10;
            sonarPulse.x = submarine.x + submarine.width/2;
            sonarPulse.y = submarine.y + submarine.height/2;
        }
    } else {
        // Submarine when surfaced
        // Determine base color based on state
        let baseColor, strokeColor;
        
        if (submarine.invulnerable > 0) {
            // Flashing red/white during invulnerability
            baseColor = submarine.invulnerable % 20 < 10 ? '#ff0000' : '#ffffff';
            strokeColor = baseColor;
        } else {
            // Normal surfaced state with wave-like color pulsing

            // Normal surfaced state - now pure white
            baseColor = '#ffffff';  // Changed from rgba(0,200,255) to white
            strokeColor = '#ffffff'; // Changed from '#00ffff' to white
        }

        // Draw hull with enhanced visual effects
        ctx.fillStyle = baseColor;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2;
        ctx.shadowColor = baseColor;
        ctx.shadowBlur = 15;
        
        // Hull with wave-shaped bottom
        ctx.beginPath();
        ctx.moveTo(submarine.x, submarine.y + 20);
        ctx.lineTo(submarine.x + 20, submarine.y + 10);
        ctx.lineTo(submarine.x + submarine.width - 20, submarine.y + 10);
        ctx.lineTo(submarine.x + submarine.width, submarine.y + 20);
        ctx.lineTo(submarine.x + submarine.width, submarine.y + 30);
        
        // Create wave pattern along bottom
        const wavePoints = 5;
        for (let i = 0; i <= wavePoints; i++) {
            const x = submarine.x + submarine.width - (i * submarine.width/wavePoints);
            const waveOffset = Math.sin(Date.now()/300 + i) * 3;
            ctx.lineTo(x, submarine.y + 40 + waveOffset);
        }
        
        ctx.lineTo(submarine.x, submarine.y + 30);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Conning tower with surface indicator light
        ctx.fillStyle = baseColor;
        ctx.fillRect(
            submarine.x + submarine.width/2 - 8, 
            submarine.y, 
            16, 
            20
        );
        
        // Surface status light (green when safe, red when vulnerable)
        ctx.fillStyle = submarine.invulnerable > 0 ? '#ff0000' : '#00ff00';
        ctx.beginPath();
        ctx.arc(
            submarine.x + submarine.width/2 + 10,
            submarine.y + 5,
            3, 0, Math.PI * 2
        );
        ctx.fill();

        // Windows with bubble effect
        ctx.fillStyle = 'rgba(0, 200, 255, 0.7)';
        for (let i = 0; i < 2; i++) {
            const bubbleOffset = Math.sin(Date.now()/400 + i * 2) * 2;
            ctx.beginPath();
            ctx.arc(
                submarine.x + submarine.width/2 - 4 + (i * 8),
                submarine.y + 7 + bubbleOffset,
                3, 0, Math.PI * 2
            );
            ctx.fill();
        }

        // Periscope with scanning effect
        ctx.fillStyle = baseColor;
        ctx.fillRect(
            submarine.x + submarine.width/2 - 1, 
            submarine.y - 10, 
            2, 
            10
        );
        
        // Scanning light effect
        if (Date.now() % 2000 < 500) { // Blinks every 2 seconds
            ctx.fillStyle = 'rgba(255, 255, 0, 0.7)';
            ctx.beginPath();
            ctx.moveTo(submarine.x + submarine.width/2 + 1, submarine.y - 10);
            ctx.lineTo(submarine.x + submarine.width/2 + 20, submarine.y - 30);
            ctx.lineTo(submarine.x + submarine.width/2 + 40, submarine.y - 20);
            ctx.closePath();
            ctx.fill();
        }

        // Flag with wave motion
        ctx.fillStyle = 'red';
        ctx.save();
        ctx.translate(
            submarine.x + submarine.width/2,
            submarine.y - 15
        );
        ctx.rotate(Math.sin(Date.now()/500) * 0.2);
        ctx.beginPath();
        ctx.moveTo(-1, 0);
        ctx.lineTo(-1, -10);
        ctx.lineTo(10, -5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Surface ripple effect
        if (submarine.surfaceTime < 120) { // First 2 seconds of surfacing
            ctx.strokeStyle = `rgba(0, 255, 255, ${1 - submarine.surfaceTime/120})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(
                submarine.x + submarine.width/2,
                50, // Surface level
                20 + submarine.surfaceTime * 2,
                0, Math.PI * 2
            );
            ctx.stroke();
        }

    }
    
    // Draw surface line
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 60);
    ctx.lineTo(GAME_WIDTH, 60);
    ctx.stroke();

    // Draw dotted line at depth 100 (where surfacing is possible)
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.7)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 3]); // Create dotted pattern (5px dash, 3px gap)
    ctx.beginPath();
    ctx.moveTo(0, 100);
    ctx.lineTo(GAME_WIDTH, 100);
    ctx.stroke();
    ctx.setLineDash([]); // Reset line dash to solid

    // Draw depth meter
    ctx.fillStyle = 'rgba(0, 255, 255, 0.3)';
    ctx.fillRect(GAME_WIDTH - 30, 100, 20, 400);
    
    const depthY = 100 + (submarine.depth / 500) * 400;
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(GAME_WIDTH - 30, depthY - 10, 20, 20);

    // Draw oxygen meter (adjusted position)
    ctx.fillStyle = 'rgba(0, 255, 255, 0.3)'; // Background
    ctx.fillRect(10, 200, 20, 100); // Changed y from 100 to 120
    
    // Determine oxygen color
    let oxygenColor;
    if (submarine.oxygen <= 10) {
        oxygenColor = 'red';
    } else if (submarine.oxygen <= 25) {
        oxygenColor = 'orange';
    } else {
        oxygenColor = '#00ffff';
    }
    ctx.fillStyle = oxygenColor;
    ctx.fillRect(10, 200 + (100 - submarine.oxygen), 20, submarine.oxygen); // Adjusted y position

    // Add oxygen text label (adjusted position)
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px Arial';
    ctx.fillText('O₂', 12, 190); // Changed y from 90 to 110

    // Draw fuel meter (adjusted position)
    ctx.fillStyle = 'rgba(0, 255, 255, 0.3)'; // Background
    ctx.fillRect(40, 200, 20, 100); // Changed y from 100 to 120
    
    // Determine fuel color
    let fuelColor;
    if (submarine.fuel <= 10) {
        fuelColor = 'red';
    } else if (submarine.fuel <= 25) {
        fuelColor = 'orange';
    } else {
        fuelColor = '#00ffff';
    }
    ctx.fillStyle = fuelColor;
    ctx.fillRect(40, 200 + (100 - submarine.fuel), 20, submarine.fuel); // Adjusted y position

    // Add fuel text label (adjusted position)
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px Arial';
    ctx.fillText('FUEL', 38, 190); // Changed y from 90 to 110

    // Add flashing effect for critical levels (adjusted positions)
    if (submarine.oxygen <= 10 && Math.floor(Date.now() / 200) % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
        ctx.fillRect(10, 200 + (100 - submarine.oxygen), 20, submarine.oxygen);
    }

    if (submarine.fuel <= 10 && Math.floor(Date.now() / 200) % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
        ctx.fillRect(40, 200 + (100 - submarine.fuel), 20, submarine.fuel);
    }
}

// Check collision between two objects
function checkCollision(obj1, obj2) {
    return obj1.x < obj2.x + obj2.width &&
           obj1.x + obj1.width > obj2.x &&
           obj1.y < obj2.y + obj2.height &&
           obj1.y + obj1.height > obj2.y;
}

// Update UI elements
function updateUI() {
    const oxygenElement = document.getElementById('oxygen');
    const torpedoesElement = document.getElementById('torpedoes');
    const missilesElement = document.getElementById('missiles');
    const fuelElement = document.getElementById('fuel');
    const depthElement = document.getElementById('depth');
    const levelElement = document.getElementById('level');
    const scoreElement = document.getElementById('score');
    
    if (oxygenElement) oxygenElement.textContent = Math.floor(submarine.oxygen);
    if (torpedoesElement) torpedoesElement.textContent = submarine.torpedoes;
    if (missilesElement) missilesElement.textContent = submarine.missiles;
    if (fuelElement) fuelElement.textContent = Math.floor(submarine.fuel);
    if (depthElement) depthElement.textContent = Math.floor(submarine.depth);
    if (levelElement) levelElement.textContent = level;
    if (scoreElement) scoreElement.textContent = score;
}

// Game over
function gameOver() {
    gameRunning = false;
    const finalScoreElement = document.getElementById('finalScore');
    const finalLevelElement = document.getElementById('finalLevel');
    const gameOverScreen = document.getElementById('gameOverScreen');
    
    if (finalScoreElement) finalScoreElement.textContent = 'Score: ' + score;
    if (finalLevelElement) finalLevelElement.textContent = 'Level Reached: ' + level;
    if (gameOverScreen) gameOverScreen.style.display = 'flex';
}

// Level complete
function levelComplete() {
    gameRunning = false;
    const nextLevelElement = document.getElementById('nextLevel');
    const levelBriefingElement = document.getElementById('levelBriefing');
    const levelScoreElement = document.getElementById('levelScore');
    const levelCompleteScreen = document.getElementById('levelCompleteScreen');
    
    if (level >= maxLevel) {
        if (nextLevelElement) nextLevelElement.textContent = 'ALL MISSIONS COMPLETE!';
        if (levelBriefingElement) levelBriefingElement.innerHTML = 
            '<p>Congratulations Captain! You have successfully completed all missions.</p>' +
            '<p>Final Score: ' + score + '</p>';
        showCredits = true;

    } else {
        if (nextLevelElement) nextLevelElement.textContent = 'Proceeding to Level ' + (level + 1);
        if (levelBriefingElement) levelBriefingElement.innerHTML = 
            '<p>' + levels[level].name + '</p>' +
            '<p>' + levels[level].briefing + '</p>' +
            '<p>Score: ' + score + '</p>';
    }
    
    if (levelScoreElement) levelScoreElement.textContent = 'Score: ' + score;
    if (levelCompleteScreen) levelCompleteScreen.style.display = 'flex';
}

// Handle key presses
let keys = {};

function handleKeyDown(e) {
    keys[e.key] = true;

    // Fire torpedo
    if (e.key === ' ' && submarine.torpedoes > 0 && !submarine.isSurfaced) {
        torpedoes.push({
            x: submarine.x + submarine.width,
            y: submarine.y + submarine.height/2 - 2.5,
            width: 15,
            height: 5,
            friendly: true
        });
        submarine.torpedoes--;
        updateUI();
    }

    // Launch missile - removed depth restriction
    if ((e.key.toLowerCase() === 'm') && submarine.missiles > 0) {
        missiles.push({
            x: submarine.x + submarine.width/2 - 7.5,
            y: submarine.y,
            width: 15,
            height: 15,
            friendly: true
        });
        submarine.missiles--;
        updateUI();
    }
    
    // Activate sonar (debug)
    if (e.key.toLowerCase() === 'p') {
        sonarPulse.active = true;
        sonarPulse.radius = 10;
        sonarPulse.x = submarine.x + submarine.width/2;
        sonarPulse.y = submarine.y + submarine.height/2;
    }
}

function handleKeyUp(e) {
    keys[e.key] = false;
}

// Initialize the game when the page loads
window.onload = init;