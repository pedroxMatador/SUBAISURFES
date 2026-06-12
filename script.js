document.addEventListener('DOMContentLoaded', () => {
    // Elementos da Interface (HUD e Telas)
    const scoreEl = document.getElementById('score');
    const coinsEl = document.getElementById('coins');
    const powerupStatusEl = document.getElementById('powerup-status');
    const trackEl = document.getElementById('track');
    const playerEl = document.getElementById('player');
    const startScreen = document.getElementById('start-screen');
    const gameOverScreen = document.getElementById('game-over-screen');
    const finalScoreEl = document.getElementById('final-score');
    const finalCoinsEl = document.getElementById('final-coins');
    const startBtn = document.getElementById('start-btn');
    const restartBtn = document.getElementById('restart-btn');
    const gameContainer = document.getElementById('game-container');

    // Botões de Controle Touch (Mobile)
    const btnLeft = document.getElementById('btn-left');
    const btnUp = document.getElementById('btn-up');
    const btnDown = document.getElementById('btn-down');
    const btnRight = document.getElementById('btn-right');

    // Estados de Controle do Jogo
    let score = 0;
    let coins = 0;
    let gameActive = false;
    let currentLane = 1; // 0: Esquerda, 1: Centro, 2: Direita
    let isJumping = false;
    let isSliding = false;
    let speed = 6; // Velocidade inicial dos objetos descendo a pista
    let spawnTimer = 0;
    let spawnInterval = 90; // Intervalo de frames entre novos objetos
    let itemsArray = [];
    let popupTimer = 0;

    // Gerenciador de Power-ups ativos
    let powerups = {
        jetpack: { active: false, duration: 0, badge: null },
        magnet: { active: false, duration: 0, badge: null },
        multiplier: { active: false, duration: 0, badge: null },
        skate: { active: false, duration: 0, badge: null }
    };

    // Inicializa estruturalmente as 3 pistas dentro do container principal
    trackEl.innerHTML = `
        <div class="lane" id="lane-0"></div>
        <div class="lane" id="lane-1"></div>
        <div class="lane" id="lane-2"></div>
    `;
    const lanes = [
        document.getElementById('lane-0'),
        document.getElementById('lane-1'),
        document.getElementById('lane-2')
    ];

    // Atualiza as classes CSS do jogador de acordo com sua ação ou Power-up ativo
    function updatePlayerLane() {
        playerEl.className = '';
        playerEl.classList.add(`lane-${currentLane}`);

        if (isJumping) {
            playerEl.classList.add('jumping');
            playerEl.style.bottom = '160px'; // Força a elevação física do pulo
        } else {
            playerEl.style.bottom = '';
        }

        if (isSliding) playerEl.classList.add('sliding');
        if (powerups.jetpack.active) playerEl.classList.add('flying');
        if (powerups.skate.active) playerEl.classList.add('skating');
        if (powerups.magnet.active) playerEl.classList.add('magnet-active');
        if (powerups.multiplier.active) playerEl.classList.add('multiplier-active');
    }

    // Movimentação lateral e vertical
    function moveLeft() {
        if (!gameActive) return;
        if (currentLane > 0) { currentLane--; updatePlayerLane(); }
    }

    function moveRight() {
        if (!gameActive) return;
        if (currentLane < 2) { currentLane++; updatePlayerLane(); }
    }

    function jump() {
        if (!gameActive || isJumping || isSliding || powerups.jetpack.active) return;
        isJumping = true;
        updatePlayerLane();
        setTimeout(() => {
            isJumping = false;
            updatePlayerLane();
        }, 500); // Duração da animação de pulo
    }

    function slide() {
        if (!gameActive || isJumping || isSliding || powerups.jetpack.active) return;
        isSliding = true;
        updatePlayerLane();
        setTimeout(() => {
            isSliding = false;
            updatePlayerLane();
        }, 500); // Duração da animação de abaixar/rolar
    }

    // Captura de Teclas do Teclado
    window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', ' ', 'w', 's'].includes(e.key.toLowerCase())) e.preventDefault();
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') moveLeft();
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') moveRight();
        if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w' || e.key === ' ') jump();
        if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') slide();
    });

    // Cliques nos botões Touch Mobile
    btnLeft.addEventListener('click', moveLeft);
    btnRight.addEventListener('click', moveRight);
    btnUp.addEventListener('click', jump);
    btnDown.addEventListener('click', slide);

    // Sistema de Spawn Dinâmico de Itens
    function spawnItem() {
        const lane = Math.floor(Math.random() * 3);
        const rand = Math.random();
        let type = '';
        let subType = '';
        let htmlContent = '';

        if (rand < 0.55) {
            // Moedas comuns
            type = 'coin';
            htmlContent = `<div class="coin"></div>`;
        } else if (rand < 0.85) {
            // Obstáculos
            type = 'obstacle';
            const obsRand = Math.random();
            if (obsRand < 0.3) {
                subType = 'barrier';
                htmlContent = `<div class="obstacle-barrier"></div>`;
            } else if (obsRand < 0.6) {
                subType = 'beam';
                htmlContent = `<div class="obstacle-beam"></div>`;
            } else if (obsRand < 0.8) {
                subType = 'cone';
                htmlContent = `<div class="obstacle-cone"></div>`;
            } else {
                subType = 'train';
                htmlContent = `<div class="train"><div class="train-top"></div></div>`;
            }
        } else {
            // Power-ups
            type = 'powerup';
            const pwrRand = Math.random();
            if (pwrRand < 0.25) {
                subType = 'jetpack';
                htmlContent = `<div class="powerup powerup-jetpack">🚀</div>`;
            } else if (pwrRand < 0.5) {
                subType = 'magnet';
                htmlContent = `<div class="powerup powerup-magnet">🧲</div>`;
            } else if (pwrRand < 0.75) {
                subType = 'multiplier';
                htmlContent = `<div class="powerup powerup-multiplier">X2</div>`;
            } else {
                subType = 'skate';
                htmlContent = `<div class="powerup powerup-skate">🛹</div>`;
            }
        }

        const itemWrap = document.createElement('div');
        itemWrap.className = 'track-item';
        itemWrap.style.height = '100%';
        itemWrap.style.top = '-100%'; // Spawna escondido acima da tela
        itemWrap.innerHTML = htmlContent;

        lanes[lane].appendChild(itemWrap);

        itemsArray.push({
            element: itemWrap,
            type: type,
            subType: subType,
            lane: lane,
            topPercent: -100,
            collected: false
        });
    }

    // Ativação e renderização visual dos Badges de Power-ups no HUD
    function activatePowerUp(type) {
        powerups[type].active = true;
        powerups[type].duration = 400; // Cerca de 7 segundos a 60fps

        if (!powerups[type].badge) {
            const badge = document.createElement('div');
            badge.className = `powerup-badge badge-${type}`;
            let icon = '';
            let label = '';
            if (type === 'jetpack') { icon = '🚀'; label = 'JETPACK'; }
            if (type === 'magnet') { icon = '🧲'; label = 'ÍMÃ'; }
            if (type === 'multiplier') { icon = '✨'; label = 'X2'; }
            if (type === 'skate') { icon = '🛹'; label = 'SKATE'; }

            badge.innerHTML = `<div class="icon">${icon}</div><span>${label}</span>`;
            powerupStatusEl.appendChild(badge);
            powerups[type].badge = badge;
        }
        updatePlayerLane();
    }

    // Atualiza a duração restante de cada Power-up
    function updatePowerUps() {
        for (let type in powerups) {
            if (powerups[type].active) {
                powerups[type].duration--;
                if (powerups[type].duration <= 0) {
                    powerups[type].active = false;
                    if (powerups[type].badge) {
                        powerups[type].badge.remove();
                        powerups[type].badge = null;
                    }
                    updatePlayerLane();
                }
            }
        }
    }

    // Popups visuais periódicos de pontuação extra (+100) definidos no CSS
    function triggerScorePopup() {
        const popup = document.createElement('div');
        popup.className = 'score-popup';
        popup.textContent = '+100';
        popup.style.left = '45%';
        popup.style.top = '30%';
        trackEl.appendChild(popup);
        score += 500; 
        setTimeout(() => popup.remove(), 1000);
    }

    // Central de Processamento de Impacto e Coleta
    function handleCollision(item) {
        if (item.type === 'coin') {
            item.collected = true;
            const inner = item.element.querySelector('.coin');
            if (inner) inner.classList.add('collected');
            coins += powerups.multiplier.active ? 2 : 1;
            coinsEl.textContent = coins;
            setTimeout(() => item.element.remove(), 300);
        } 
        else if (item.type === 'powerup') {
            item.collected = true;
            const inner = item.element.querySelector('.powerup');
            if (inner) inner.classList.add('collected');
            activatePowerUp(item.subType);
            setTimeout(() => item.element.remove(), 300);
        } 
        else if (item.type === 'obstacle') {
            // Se o Jetpack estiver ativo, o jogador voa por cima de qualquer barreira com segurança
            if (powerups.jetpack.active) return;

            let hit = false;
            if (item.subType === 'barrier' || item.subType === 'cone') {
                if (!isJumping) hit = true;
            } else if (item.subType === 'beam') {
                if (!isSliding) hit = true;
            } else if (item.subType === 'train') {
                hit = true; // O trem bloqueia a pista inteira no chão
            }

            if (hit) {
                // Se estiver usando Skate, consome o item funcionando como segunda vida
                if (powerups.skate.active) {
                    powerups.skate.active = false;
                    powerups.skate.duration = 0;
                    if (powerups.skate.badge) {
                        powerups.skate.badge.remove();
                        powerups.skate.badge = null;
                    }
                    item.collected = true; // Evita multihit no mesmo obstáculo
                    updatePlayerLane();
                    
                    // Tremor de tela de feedback
                    gameContainer.classList.add('shake');
                    setTimeout(() => gameContainer.classList.remove('shake'), 300);
                } else {
                    endGame();
                }
            }
        }
    }

    // Loop Principal do Jogo (Aproximadamente 60fps)
    function gameLoop() {
        if (!gameActive) return;

        // Atualização contínua de pontuação
        score += powerups.multiplier.active ? 2 : 1;
        scoreEl.textContent = Math.floor(score / 5);

        updatePowerUps();

        // Controle de frequência de spawn e aumento de velocidade progressiva
        spawnTimer++;
        if (spawnTimer >= spawnInterval) {
            spawnItem();
            spawnTimer = 0;
            if (spawnInterval > 35) spawnInterval -= 0.4;
            if (speed < 14) speed += 0.03;
        }

        popupTimer++;
        if (popupTimer >= 500) {
            triggerScorePopup();
            popupTimer = 0;
        }

        // Movimentação e checagem de colisão de cada elemento na pista
        for (let i = itemsArray.length - 1; i >= 0; i--) {
            let item = itemsArray[i];
            item.topPercent += speed * 0.4;
            item.element.style.top = item.topPercent + '%';

            // Efeito do Ímã: Puxa moedas de outras pistas para a pista atual do jogador
            if (item.type === 'coin' && powerups.magnet.active && !item.collected) {
                if (item.topPercent > -40 && item.topPercent < 85) {
                    if (item.lane !== currentLane) {
                        item.lane = currentLane;
                        lanes[currentLane].appendChild(item.element);
                    }
                }
            }

            // Verificação matemática milimetricamente precisa baseada nos retângulos da tela (DOM Rects)
            if (!item.collected) {
                const childEl = item.element.firstElementChild;
                if (childEl) {
                    const playerRect = playerEl.getBoundingClientRect();
                    const itemRect = childEl.getBoundingClientRect();

                    if (
                        playerRect.left < itemRect.right &&
                        playerRect.right > itemRect.left &&
                        playerRect.top < itemRect.bottom &&
                        playerRect.bottom > itemRect.top
                    ) {
                        handleCollision(item);
                    }
                }
            }

            // Remove itens que saíram completamente da parte inferior da tela
            if (item.topPercent > 100) {
                item.element.remove();
                itemsArray.splice(i, 1);
            }
        }

        requestAnimationFrame(gameLoop);
    }

    // Inicializa ou Reinicializa os Status do Jogo
    function startGame() {
        score = 0;
        coins = 0;
        currentLane = 1;
        speed = 6;
        spawnInterval = 90;
        spawnTimer = 0;
        popupTimer = 0;
        itemsArray = [];
        
        trackEl.innerHTML = `
            <div class="lane" id="lane-0"></div>
            <div class="lane" id="lane-1"></div>
            <div class="lane" id="lane-2"></div>
        `;
        lanes[0] = document.getElementById('lane-0');
        lanes[1] = document.getElementById('lane-1');
        lanes[2] = document.getElementById('lane-2');

        powerupStatusEl.innerHTML = '';
        for (let type in powerups) {
            powerups[type].active = false;
            powerups[type].duration = 0;
            powerups[type].badge = null;
        }

        scoreEl.textContent = '0';
        coinsEl.textContent = '0';
        startScreen.classList.add('hidden');
        gameOverScreen.classList.add('hidden');

        gameActive = true;
        updatePlayerLane();
        requestAnimationFrame(gameLoop);
    }

    // Finaliza a rodada exibindo tela de resultados
    function endGame() {
        gameActive = false;
        gameContainer.classList.add('shake');
        setTimeout(() => gameContainer.classList.remove('shake'), 300);

        finalScoreEl.textContent = scoreEl.textContent;
        finalCoinsEl.textContent = coinsEl.textContent;
        gameOverScreen.classList.remove('hidden');
    }

    // Escutas de Cliques para iniciar e resetar
    startBtn.addEventListener('click', startGame);
    restartBtn.addEventListener('click', startGame);
});