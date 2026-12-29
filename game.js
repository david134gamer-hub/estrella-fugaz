const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startButton = document.getElementById("startButton");
const scoreText = document.getElementById("score");
const bestText = document.getElementById("best");
const livesText = document.getElementById("lives");
const creditsText = document.getElementById("credits");
const starsProgress = document.getElementById("starsProgress");
const starsBar = document.getElementById("starsBar");
const starsReward = document.getElementById("starsReward");
const noHitProgress = document.getElementById("noHitProgress");
const noHitBar = document.getElementById("noHitBar");
const noHitReward = document.getElementById("noHitReward");
const recordProgress = document.getElementById("recordProgress");
const recordBar = document.getElementById("recordBar");
const recordReward = document.getElementById("recordReward");
const missionCards = document.querySelectorAll(".mission");
const difficultyBadge = document.getElementById("difficultyBadge");
const powerStatus = document.getElementById("powerStatus");
const upgradeCredits = document.getElementById("upgradeCredits");
const speedUpgrade = document.getElementById("speedUpgrade");
const absorptionUpgrade = document.getElementById("absorptionUpgrade");
const speedLevel = document.getElementById("speedLevel");
const absorptionLevel = document.getElementById("absorptionLevel");
const speedCost = document.getElementById("speedCost");
const absorptionCost = document.getElementById("absorptionCost");
const coinCount = document.getElementById("coinCount");
const skinsContainer = document.getElementById("skins");
const shopTrigger = document.getElementById("shopTrigger");
const shopOverlay = document.getElementById("shopOverlay");
const shopClose = document.getElementById("shopClose");
const shopCoins = document.getElementById("shopCoins");
const turretBuy = document.getElementById("turretBuy");
const turretDescription = document.getElementById("turretDescription");
const rocketUpgrade = document.getElementById("rocketUpgrade");
const fireRateUpgrade = document.getElementById("fireRateUpgrade");
const rocketLevelText = document.getElementById("rocketLevel");
const fireRateLevelText = document.getElementById("fireRateLevel");
const rocketCostText = document.getElementById("rocketCost");
const fireRateCostText = document.getElementById("fireRateCost");
const shopHint = document.getElementById("shopHint");
const bossHud = document.getElementById("bossHud");
const bossName = document.getElementById("bossName");
const bossHealthText = document.getElementById("bossHealthText");
const bossHealthBar = document.getElementById("bossHealthBar");
const bossRewardToast = document.getElementById("bossRewardToast");

const width = canvas.width;
const height = canvas.height;
const keys = new Set();
let animationId = 0;
let running = false;
let lastTime = 0;
let score = 0;
let lives = 3;
let spawnStarTimer = 0;
let spawnMeteorTimer = 0;
let invulnerable = 0;
let best = Number(localStorage.getItem("estrella-fugaz-best") || 0);
let collectedStars = 0;
let damageTaken = 0;
let rewardCredits = Number(localStorage.getItem("estrella-fugaz-credits") || 0);
let claimedRewards = JSON.parse(localStorage.getItem("estrella-fugaz-rewards") || "{}");
let upgrades = JSON.parse(localStorage.getItem("estrella-fugaz-upgrades") || '{"speed":0,"absorption":0}');
let spawnPowerTimer = 0;
let activePower = null;
let powerTime = 0;
let spawnCoinTimer = 7;
let coinsBalance = Number(localStorage.getItem("estrella-fugaz-coins") || 0);
let unlockedSkins = JSON.parse(localStorage.getItem("estrella-fugaz-skins") || '["mint"]');
let activeSkin = localStorage.getItem("estrella-fugaz-active-skin") || "mint";
let meteorsDodged = 0;
let missionState = [];
let shopOpen = false;
let turretData = JSON.parse(localStorage.getItem("estrella-fugaz-turret") || '{"owned":false,"rockets":0,"fireRate":0}');
let boss = null;
let bossMilestone = 0;
let turretFireTimer = 0;
let turretTargetOffset = 0;
let bossRewardTimer = 0;
turretData = {
  owned: Boolean(turretData.owned),
  rockets: Math.max(0, Number(turretData.rockets) || 0),
  fireRate: Math.max(0, Number(turretData.fireRate) || 0),
};

const stars = [];
const meteors = [];
const particles = [];
const powerups = [];
const coins = [];
const rockets = [];

const player = {
  x: width / 2,
  y: height - 90,
  radius: 16,
  speed: 280,
};

const basePlayerRadius = 16;

const spaceDust = Array.from({ length: 75 }, () => ({
  x: Math.random() * width,
  y: Math.random() * height,
  radius: Math.random() * 1.4 + 0.3,
  alpha: Math.random() * 0.65 + 0.2,
}));

bestText.textContent = best;
creditsText.textContent = rewardCredits;

function setMissionProgress(card, bar, label, value, target, suffix) {
  const progress = Math.min(value, target);
  bar.style.width = `${progress / target * 100}%`;
  label.textContent = `${progress} / ${target} ${suffix}`;
  card.classList.toggle("completed", progress >= target);
}

function claimReward(name, amount, rewardElement) {
  if (claimedRewards[name]) return;
  claimedRewards[name] = true;
  rewardCredits += amount;
  localStorage.setItem("estrella-fugaz-rewards", JSON.stringify(claimedRewards));
  localStorage.setItem("estrella-fugaz-credits", String(rewardCredits));
  creditsText.textContent = rewardCredits;
  rewardElement.textContent = "COMPLETADA";
  refreshUpgradeUI();
  spawnRewardBurst();
}

function spawnRewardBurst() {
  spawnParticles(width / 2, height / 2, "#8de4d8", 30);
}

const missionNames = [
  document.getElementById("missionName0"),
  document.getElementById("missionName1"),
  document.getElementById("missionName2"),
];
const missionBars = [starsBar, noHitBar, recordBar];
const missionLabels = [starsProgress, noHitProgress, recordProgress];
const missionRewards = [starsReward, noHitReward, recordReward];

const missionTemplates = [
  { kind: "stars", title: "Recolector", suffix: "estrellas", icon: "★", base: 8, step: 4 },
  { kind: "points", title: "Puntuación", suffix: "puntos", icon: "♛", base: 80, step: 50 },
  { kind: "no-hit", title: "Nave intacta", suffix: "puntos", icon: "◆", base: 40, step: 30 },
  { kind: "dodges", title: "Esquiva meteoritos", suffix: "meteoritos", icon: "↯", base: 4, step: 3 },
  { kind: "coins", title: "Cazador de monedas", suffix: "monedas", icon: "●", base: 2, step: 1 },
];

function createMission(index, previousKind) {
  const level = getDifficultyLevel();
  const choices = missionTemplates.filter((template) => template.kind !== previousKind);
  const template = choices[Math.floor(Math.random() * choices.length)];
  const target = template.base + template.step * (level - 1) + index * 2;
  const reward = 25 + level * 20 + target * 2;
  const coinReward = 1 + Math.floor(level / 3);
  return { ...template, target, reward, coinReward, progress: 0, completed: false };
}

function missionProgress(mission) {
  if (mission.kind === "stars") return collectedStars;
  if (mission.kind === "points") return score;
  if (mission.kind === "no-hit") return damageTaken === 0 ? score : 0;
  if (mission.kind === "dodges") return meteorsDodged;
  if (mission.kind === "coins") return mission.runCoins || 0;
  return 0;
}

function completeMission(index) {
  const mission = missionState[index];
  if (!mission || mission.completed) return;
  mission.completed = true;
  rewardCredits += mission.reward;
  coinsBalance += mission.coinReward;
  localStorage.setItem("estrella-fugaz-credits", String(rewardCredits));
  localStorage.setItem("estrella-fugaz-coins", String(coinsBalance));
  missionRewards[index].textContent = `+${mission.reward} ✦ +${mission.coinReward} ●`;
  missionCards[index].classList.add("completed");
  spawnRewardBurst();
  refreshUpgradeUI();
  refreshCoinsUI();

  setTimeout(() => {
    if (!running) return;
    missionState[index] = createMission(index, mission.kind);
    updateMissions();
  }, 2200);
}

function updateMissions() {
  missionState.forEach((mission, index) => {
    if (!mission.completed) mission.progress = missionProgress(mission);
    missionNames[index].textContent = mission.title;
    missionLabels[index].textContent = `${Math.min(mission.progress, mission.target)} / ${mission.target} ${mission.suffix}`;
    missionBars[index].style.width = `${Math.min(mission.progress / mission.target, 1) * 100}%`;
    missionRewards[index].textContent = `+${mission.reward} ✦ +${mission.coinReward} ●`;
    missionCards[index].classList.toggle("completed", mission.progress >= mission.target);

    if (mission.progress >= mission.target) completeMission(index);
  });
}

coinCount.textContent = coinsBalance;

function refreshCoinsUI() {
  coinCount.textContent = coinsBalance;
  shopCoins.textContent = coinsBalance;
  refreshSkinButtons();
  refreshTurretUI();
}

function setShopOpen(open) {
  shopOpen = open;
  shopOverlay.hidden = !open;
  keys.clear();
  if (open) refreshCoinsUI();
}

function getTurretPrice(type) {
  if (type === "buy") return 12;
  if (type === "rockets") return 8 + turretData.rockets * 5;
  return 8 + turretData.fireRate * 5;
}

function refreshTurretUI() {
  if (!turretBuy) return;
  const rocketPrice = getTurretPrice("rockets");
  const fireRatePrice = getTurretPrice("fireRate");
  turretBuy.textContent = turretData.owned ? "Torreta instalada" : `Comprar · ${getTurretPrice("buy")} ●`;
  turretBuy.disabled = turretData.owned || coinsBalance < getTurretPrice("buy");
  turretDescription.textContent = turretData.owned
    ? "Dispara automáticamente a los jefes y destruye meteoritos."
    : "Compra una torreta automática que ataca meteoritos y jefes.";
  shopHint.textContent = turretData.owned
    ? "Torreta instalada: mejora sus cohetes y rapidez aquí. Recoge monedas doradas durante la partida."
    : coinsBalance < getTurretPrice("buy")
      ? `Te faltan ${getTurretPrice("buy") - coinsBalance} monedas para la torreta. Recoge las monedas doradas que caen durante la partida.`
      : "Ya puedes comprar la torreta. Después, mejora sus cohetes y rapidez con más monedas.";
  rocketLevelText.textContent = `Nv. ${turretData.rockets}`;
  fireRateLevelText.textContent = `Nv. ${turretData.fireRate}`;
  rocketCostText.textContent = turretData.rockets >= 4 ? "MAX" : `${rocketPrice} ●`;
  fireRateCostText.textContent = turretData.fireRate >= 7 ? "MAX" : `${fireRatePrice} ●`;
  rocketUpgrade.disabled = !turretData.owned || turretData.rockets >= 4 || coinsBalance < rocketPrice;
  fireRateUpgrade.disabled = !turretData.owned || turretData.fireRate >= 7 || coinsBalance < fireRatePrice;
}

function saveTurret() {
  localStorage.setItem("estrella-fugaz-turret", JSON.stringify(turretData));
  refreshCoinsUI();
}

function purchaseTurretUpgrade(type) {
  if (!turretData.owned || (type === "rockets" && turretData.rockets >= 4) || (type === "fireRate" && turretData.fireRate >= 7)) return;
  const price = getTurretPrice(type);
  if (coinsBalance < price) return;
  coinsBalance -= price;
  turretData[type]++;
  saveTurret();
}

turretBuy.addEventListener("click", () => {
  const price = getTurretPrice("buy");
  if (turretData.owned || coinsBalance < price) return;
  coinsBalance -= price;
  turretData.owned = true;
  saveTurret();
});
rocketUpgrade.addEventListener("click", () => purchaseTurretUpgrade("rockets"));
fireRateUpgrade.addEventListener("click", () => purchaseTurretUpgrade("fireRate"));
shopTrigger.addEventListener("click", () => setShopOpen(true));
shopClose.addEventListener("click", () => setShopOpen(false));
shopOverlay.addEventListener("click", (event) => {
  if (event.target === shopOverlay) setShopOpen(false);
});

const skinPrices = { mint: 0, pink: 8, gold: 15, violet: 25 };

function refreshSkinButtons() {
  document.querySelectorAll(".skin").forEach((button) => {
    const skin = button.dataset.skin;
    const unlocked = skin === "mint" || unlockedSkins.includes(skin);
    const price = skinPrices[skin];
    button.classList.toggle("selected", skin === activeSkin);
    button.disabled = !unlocked && coinsBalance < price;
    button.title = unlocked ? "Equipar este aspecto" : `Cuesta ${price} monedas`;
    const label = button.querySelector("b");
    if (label) label.textContent = unlocked ? (skin === activeSkin ? "Activo" : "Equipar") : String(price);
  });
}

skinsContainer.addEventListener("click", (event) => {
  const button = event.target.closest(".skin");
  if (!button) return;
  const skin = button.dataset.skin;
  const unlocked = skin === "mint" || unlockedSkins.includes(skin);

  if (unlocked) {
    activeSkin = skin;
  } else {
    const price = skinPrices[skin];
    if (coinsBalance < price) return;
    coinsBalance -= price;
    unlockedSkins.push(skin);
    activeSkin = skin;
    localStorage.setItem("estrella-fugaz-coins", String(coinsBalance));
    localStorage.setItem("estrella-fugaz-skins", JSON.stringify(unlockedSkins));
  }

  localStorage.setItem("estrella-fugaz-active-skin", activeSkin);
  refreshCoinsUI();
});

missionState = [
  createMission(0, ""),
  createMission(1, ""),
  createMission(2, ""),
];
updateMissions();
refreshCoinsUI();

function getUpgradeCost(type) {
  return type === "speed"
    ? 80 + upgrades.speed * 40
    : 100 + upgrades.absorption * 50;
}

function refreshUpgradeUI() {
  const speedPrice = getUpgradeCost("speed");
  const absorptionPrice = getUpgradeCost("absorption");
  speedLevel.textContent = `Nv. ${upgrades.speed}`;
  absorptionLevel.textContent = `Nv. ${upgrades.absorption}`;
  speedCost.textContent = `${speedPrice} ✦`;
  absorptionCost.textContent = `${absorptionPrice} ✦`;
  upgradeCredits.textContent = `${rewardCredits} créditos`;
  speedUpgrade.disabled = rewardCredits < speedPrice;
  absorptionUpgrade.disabled = rewardCredits < absorptionPrice;
  creditsText.textContent = rewardCredits;
}

function buyUpgrade(type) {
  const cost = getUpgradeCost(type);
  if (rewardCredits < cost) return;
  rewardCredits -= cost;
  upgrades[type]++;
  localStorage.setItem("estrella-fugaz-credits", String(rewardCredits));
  localStorage.setItem("estrella-fugaz-upgrades", JSON.stringify(upgrades));
  spawnParticles(width / 2, height - 90, "#8de4d8", 20);
  refreshUpgradeUI();
}

refreshUpgradeUI();
speedUpgrade.addEventListener("click", () => buyUpgrade("speed"));
absorptionUpgrade.addEventListener("click", () => buyUpgrade("absorption"));

function resetGame() {
  score = 0;
  lives = 3;
  spawnStarTimer = 0;
  spawnMeteorTimer = 0;
  invulnerable = 0;
  player.x = width / 2;
  player.y = height - 90;
  stars.length = 0;
  meteors.length = 0;
  particles.length = 0;
  powerups.length = 0;
  coins.length = 0;
  rockets.length = 0;
  boss = null;
  bossMilestone = 0;
  turretFireTimer = 0;
  turretTargetOffset = 0;
  window.clearTimeout(bossRewardTimer);
  bossRewardToast.classList.remove("visible");
  bossHud.classList.remove("active");
  activePower = null;
  powerTime = 0;
  spawnPowerTimer = 7;
  spawnCoinTimer = 5 + Math.random() * 5;
  player.radius = basePlayerRadius;
  player.speed = 280;
  collectedStars = 0;
  damageTaken = 0;
  meteorsDodged = 0;
  missionState.forEach((mission) => {
    mission.progress = 0;
    mission.runCoins = 0;
    mission.completed = false;
  });
  scoreText.textContent = "0";
  livesText.textContent = "❤ ❤ ❤";
  powerStatus.className = "power-status";
  powerStatus.textContent = "";
  difficultyBadge.textContent = "NIVEL 1";
  updateMissions();
}

function startGame() {
  resetGame();
  running = true;
  overlay.classList.add("hidden");
  lastTime = performance.now();
  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(gameLoop);
}

function endGame() {
  running = false;
  if (score > best) {
    best = score;
    localStorage.setItem("estrella-fugaz-best", String(best));
    bestText.textContent = best;
  }
  overlayTitle.textContent = "Misión completada";
  overlayText.textContent = `Conseguiste ${score} puntos. ${score >= best && score > 0 ? "¡Nuevo récord!" : "Vuelve a intentarlo."}`;
  startButton.textContent = "Reintentar";
  overlay.classList.remove("hidden");
}

function spawnStar() {
  const difficultyBoost = 1 + getDifficultyProgress() * 0.025;
  stars.push({
    x: 30 + Math.random() * (width - 60),
    y: -25,
    radius: 13,
    speed: (80 + Math.random() * 80 + getDifficultyProgress() * 12) * difficultyBoost,
    rotation: Math.random() * Math.PI,
  });
}

function spawnMeteor() {
  const radius = 16 + Math.random() * 16;
  const difficultyBoost = 1 + getDifficultyProgress() * 0.025;
  meteors.push({
    x: radius + Math.random() * (width - radius * 2),
    y: -radius,
    radius,
    speed: (110 + Math.random() * 120 + getDifficultyProgress() * 18) * difficultyBoost,
    rotation: Math.random() * Math.PI,
  });
}

function spawnParticles(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 120;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + Math.random() * 0.45,
      maxLife: 0.8,
      color,
    });
  }
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function getDifficultyLevel() {
  return Math.floor(getDifficultyProgress()) + 1;
}

function getDifficultyProgress() {
  return score / 200;
}

function getMeteorSpawnInterval(difficultyProgress, difficultyBoost) {
  const currentInterval = Math.max(0.75, 1.45 - difficultyProgress * 0.032) / difficultyBoost;
  const previousDifficultyBoost = 1 + Math.floor(score / 100) * 0.12;
  const previousInterval = Math.max(0.48, 1.25 - score * 0.012) / previousDifficultyBoost;
  const ramp = Math.max(0, Math.min(1, (difficultyProgress - 1.5) / 2.5));
  return currentInterval + (previousInterval - currentInterval) * ramp;
}

function maybeSpawnBoss() {
  const reachedMilestone = Math.floor(getDifficultyLevel() / 5) * 5;
  if (boss || reachedMilestone <= bossMilestone) return;

  bossMilestone = reachedMilestone;
  boss = {
    x: width / 2,
    y: 105,
    radius: 38,
    health: 50 + reachedMilestone * 8,
    maxHealth: 50 + reachedMilestone * 8,
    level: reachedMilestone,
    phase: 0,
    touchCooldown: 0,
    lookX: 0,
    lookY: 1,
  };
  bossHud.classList.add("active");
  bossName.textContent = `ALIEN · NIVEL ${reachedMilestone}`;
  updateBossHealth();
}

function updateBossHealth() {
  if (!boss) return;
  bossHealthBar.style.width = `${Math.max(0, boss.health / boss.maxHealth) * 100}%`;
  bossHealthText.textContent = `${Math.max(0, Math.ceil(boss.health))} / ${boss.maxHealth}`;
}

function damageBoss(amount) {
  if (!boss) return;
  boss.health -= amount;
  spawnParticles(boss.x, boss.y + boss.radius * 0.5, "#ff729d", 5);
  if (boss.health <= 0) {
    const defeatedBoss = boss;
    boss = null;
    bossHud.classList.remove("active");
    spawnParticles(defeatedBoss.x, defeatedBoss.y, "#ffd166", 55);
    score += 100;
    rewardCredits += 100;
    coinsBalance += 5;
    scoreText.textContent = score;
    localStorage.setItem("estrella-fugaz-credits", String(rewardCredits));
    localStorage.setItem("estrella-fugaz-coins", String(coinsBalance));
    refreshUpgradeUI();
    refreshCoinsUI();
    showBossReward();
    updateMissions();
    maybeSpawnBoss();
  } else {
    updateBossHealth();
  }
}

function showBossReward() {
  bossRewardToast.textContent = "ALIEN DERROTADO · +100 CRÉDITOS · +5 MONEDAS";
  bossRewardToast.classList.add("visible");
  window.clearTimeout(bossRewardTimer);
  bossRewardTimer = window.setTimeout(() => bossRewardToast.classList.remove("visible"), 3200);
}

function fireTurret() {
  if (!turretData.owned || turretFireTimer > 0) return;
  const rocketCount = 1 + turretData.rockets;
  const nearestMeteors = [...meteors]
    .sort((a, b) => distance(player, a) - distance(player, b));
  const targets = boss && nearestMeteors.length
    ? nearestMeteors.slice(0, Math.max(1, rocketCount - 1)).concat(boss)
    : nearestMeteors.slice(0, rocketCount);
  if (boss && targets.length === 0) targets.push(boss);
  if (!targets.length) return;

  const spread = Math.min(rocketCount - 1, 4) * 8;
  for (let i = 0; i < rocketCount; i++) {
    rockets.push({
      x: width / 2 + (i - (rocketCount - 1) / 2) * spread,
      y: height - 38,
      target: targets[(i + turretTargetOffset) % targets.length],
      speed: 390,
      damage: 18,
      rotation: -Math.PI / 2,
    });
  }
  turretTargetOffset = (turretTargetOffset + 1) % targets.length;
  turretFireTimer = Math.max(0.24, 1.15 - turretData.fireRate * 0.12);
}

function updateBoss(delta) {
  if (!boss) return;
  boss.phase += delta;
  boss.touchCooldown = Math.max(0, boss.touchCooldown - delta);
  const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
  boss.lookX = Math.cos(angle);
  boss.lookY = Math.sin(angle);
  const chaseSpeed = 55 + boss.level * 5;
  boss.x += boss.lookX * chaseSpeed * delta;
  boss.y += boss.lookY * chaseSpeed * delta;
  boss.x = Math.max(boss.radius, Math.min(width - boss.radius, boss.x));
  boss.y = Math.max(boss.radius, Math.min(height - boss.radius, boss.y));

  if (distance(player, boss) < player.radius + boss.radius && boss.touchCooldown <= 0) {
    lives--;
    damageTaken++;
    boss.touchCooldown = 1.5;
    invulnerable = Math.max(invulnerable, 0.8);
    livesText.textContent = lives > 0 ? "❤ ".repeat(lives).trim() : "";
    spawnParticles(player.x, player.y, "#ff729d", 28);
    boss.x = Math.max(boss.radius, Math.min(width - boss.radius, player.x - boss.lookX * (player.radius + boss.radius + 4)));
    boss.y = Math.max(boss.radius, Math.min(height - boss.radius, player.y - boss.lookY * (player.radius + boss.radius + 4)));
    if (lives <= 0) endGame();
  }
}

function updateTurret(delta) {
  turretFireTimer = Math.max(0, turretFireTimer - delta);
  fireTurret();

  for (let i = rockets.length - 1; i >= 0; i--) {
    const rocket = rockets[i];
    if (!rocket.target || (rocket.target !== boss && !meteors.includes(rocket.target))) {
      rockets.splice(i, 1);
      continue;
    }
    const angle = Math.atan2(rocket.target.y - rocket.y, rocket.target.x - rocket.x);
    rocket.rotation = angle + Math.PI / 2;
    rocket.x += Math.cos(angle) * rocket.speed * delta;
    rocket.y += Math.sin(angle) * rocket.speed * delta;

    if (distance(rocket, rocket.target) < rocket.target.radius + 7) {
      if (rocket.target === boss) {
        damageBoss(rocket.damage);
      } else {
        const meteorIndex = meteors.indexOf(rocket.target);
        if (meteorIndex !== -1) {
          const meteor = meteors[meteorIndex];
          spawnParticles(meteor.x, meteor.y, "#ff9a6b", 16);
          meteors.splice(meteorIndex, 1);
          score += 5;
          scoreText.textContent = score;
          updateMissions();
          maybeSpawnBoss();
        }
      }
      rockets.splice(i, 1);
    } else if (rocket.x < -20 || rocket.x > width + 20 || rocket.y < -20) {
      rockets.splice(i, 1);
    }
  }
}

function spawnPowerup() {
  const types = ["speed", "big", "small"];
  const type = types[Math.floor(Math.random() * types.length)];
  powerups.push({
    x: 35 + Math.random() * (width - 70),
    y: -25,
    radius: 15,
    type,
    speed: 95 + Math.random() * 35,
    rotation: 0,
  });
}

function activatePowerup(type) {
  activePower = type;
  powerTime = 7;
  powerStatus.className = "power-status active";
  if (type === "speed") powerStatus.textContent = "VELOCIDAD 7.0s";
  if (type === "big") powerStatus.textContent = "NAVE GRANDE 7.0s";
  if (type === "small") powerStatus.textContent = "NAVE PEQUEÑA 7.0s";
}

function spawnCoin() {
  coins.push({
    x: 35 + Math.random() * (width - 70),
    y: -20,
    radius: 11,
    speed: 100 + Math.random() * 45,
    rotation: 0,
  });
}

function update(delta) {
  if (shopOpen) return;

  let dx = 0;
  let dy = 0;
  if (keys.has("ArrowLeft") || keys.has("a")) dx -= 1;
  if (keys.has("ArrowRight") || keys.has("d")) dx += 1;
  if (keys.has("ArrowUp") || keys.has("w")) dy -= 1;
  if (keys.has("ArrowDown") || keys.has("s")) dy += 1;

  if (dx && dy) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }

  const difficulty = getDifficultyLevel();
  const difficultyProgress = getDifficultyProgress();
  const difficultyBoost = 1 + difficultyProgress * 0.025;
  maybeSpawnBoss();
  updateBoss(delta);
  if (!running) return;
  updateTurret(delta);
  const speedPowerBoost = activePower === "speed" ? 1.55 : 1;
  player.speed = 280 * (1 + upgrades.speed * 0.12) * speedPowerBoost;

  if (activePower === "big") player.radius = 26;
  else if (activePower === "small") player.radius = 10;
  else player.radius = basePlayerRadius;

  player.x = Math.max(player.radius, Math.min(width - player.radius, player.x + dx * player.speed * delta));
  player.y = Math.max(player.radius, Math.min(height - player.radius, player.y + dy * player.speed * delta));

  invulnerable = Math.max(0, invulnerable - delta);
  if (powerTime > 0) {
    powerTime = Math.max(0, powerTime - delta);
    if (powerTime === 0) {
      activePower = null;
      player.radius = basePlayerRadius;
      powerStatus.className = "power-status";
      powerStatus.textContent = "";
    } else if (activePower === "speed") {
      powerStatus.textContent = `VELOCIDAD ${powerTime.toFixed(1)}s`;
    } else if (activePower === "big") {
      powerStatus.textContent = `NAVE GRANDE ${powerTime.toFixed(1)}s`;
    } else if (activePower === "small") {
      powerStatus.textContent = `NAVE PEQUEÑA ${powerTime.toFixed(1)}s`;
    }
  }

  spawnStarTimer -= delta;
  spawnMeteorTimer -= delta;
  spawnPowerTimer -= delta;
  spawnCoinTimer -= delta;
  difficultyBadge.textContent = `NIVEL ${difficulty}`;

  if (spawnStarTimer <= 0) {
    spawnStar();
    spawnStarTimer = Math.max(0.7, 1.2 - difficultyProgress * 0.028) / difficultyBoost;
  }
  if (spawnMeteorTimer <= 0) {
    spawnMeteor();
    spawnMeteorTimer = getMeteorSpawnInterval(difficultyProgress, difficultyBoost);
  }
  if (spawnPowerTimer <= 0) {
    spawnPowerup();
    spawnPowerTimer = 8 + Math.random() * 7;
  }
  if (spawnCoinTimer <= 0) {
    spawnCoin();
    spawnCoinTimer = 6 + Math.random() * 7;
  }

  for (let i = stars.length - 1; i >= 0; i--) {
    const star = stars[i];
    star.y += star.speed * delta;
    star.rotation += delta * 2;

    if (distance(player, star) < player.radius + star.radius) {
      score += 10;
      collectedStars++;
      scoreText.textContent = score;
      spawnParticles(star.x, star.y, "#ffe66d", 16);
      stars.splice(i, 1);
      updateMissions();
      maybeSpawnBoss();
    } else if (star.y > height + 30) {
      stars.splice(i, 1);
    }
  }

  for (let i = powerups.length - 1; i >= 0; i--) {
    const powerup = powerups[i];
    powerup.y += powerup.speed * delta;
    powerup.rotation += delta * 3;

    if (distance(player, powerup) < player.radius + powerup.radius) {
      activatePowerup(powerup.type);
      spawnParticles(powerup.x, powerup.y, powerup.type === "speed" ? "#8de4d8" : "#ff72d7", 18);
      powerups.splice(i, 1);
    } else if (powerup.y > height + 30) {
      powerups.splice(i, 1);
    }
  }

  for (let i = coins.length - 1; i >= 0; i--) {
    const coin = coins[i];
    coin.y += coin.speed * delta;
    coin.rotation += delta * 4;

    if (distance(player, coin) < player.radius + coin.radius) {
      coinsBalance++;
      missionState.forEach((mission) => {
        if (mission.kind === "coins") mission.runCoins = (mission.runCoins || 0) + 1;
      });
      localStorage.setItem("estrella-fugaz-coins", String(coinsBalance));
      spawnParticles(coin.x, coin.y, "#ffd166", 14);
      coins.splice(i, 1);
      refreshCoinsUI();
      updateMissions();
    } else if (coin.y > height + 30) {
      coins.splice(i, 1);
    }
  }

  for (let i = meteors.length - 1; i >= 0; i--) {
    const meteor = meteors[i];
    meteor.y += meteor.speed * delta;
    meteor.rotation += delta * 1.5;

    if (distance(player, meteor) < player.radius + meteor.radius * 0.72 && invulnerable <= 0) {
      const absorptionChance = Math.min(0.5, upgrades.absorption * 0.1);
      if (Math.random() < absorptionChance) {
        invulnerable = 0.4;
        spawnParticles(player.x, player.y, "#ff729d", 10);
        meteors.splice(i, 1);
        continue;
      }
      lives--;
      damageTaken++;
      invulnerable = 1.5;
      livesText.textContent = lives > 0 ? "❤ ".repeat(lives).trim() : "";
      spawnParticles(player.x, player.y, "#ff729d", 24);
      meteors.splice(i, 1);
      if (lives <= 0) {
        endGame();
        return;
      }
    } else if (meteor.y > height + meteor.radius) {
      meteors.splice(i, 1);
      meteorsDodged++;
      updateMissions();
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    particle.life -= delta;
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.vx *= 0.98;
    particle.vy *= 0.98;
    if (particle.life <= 0) particles.splice(i, 1);
  }
}

function drawBackground() {
  ctx.fillStyle = "#10142e";
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.5, height * 0.4, 20, width * 0.5, height * 0.4, 410);
  glow.addColorStop(0, "rgba(76, 81, 145, 0.18)");
  glow.addColorStop(1, "rgba(16, 20, 46, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  for (const dust of spaceDust) {
    ctx.globalAlpha = dust.alpha;
    ctx.fillStyle = "#dfe5ff";
    ctx.beginPath();
    ctx.arc(dust.x, dust.y, dust.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayer() {
  if (invulnerable > 0 && Math.floor(invulnerable * 12) % 2 === 0) return;

  const skinColors = {
    mint: ["#8de4d8", "#dffbf7"],
    pink: ["#ff729d", "#ffe1ec"],
    gold: ["#ffd166", "#fff1b8"],
    violet: ["#b89cff", "#ece5ff"],
  };
  const colors = skinColors[activeSkin] || skinColors.mint;

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.scale(player.radius / basePlayerRadius, player.radius / basePlayerRadius);
  ctx.shadowColor = colors[0];
  ctx.shadowBlur = 18;
  ctx.fillStyle = colors[0];
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(18, 16);
  ctx.lineTo(0, 10);
  ctx.lineTo(-18, 16);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = colors[1];
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(7, 7);
  ctx.lineTo(0, 4);
  ctx.lineTo(-7, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTurret() {
  if (!turretData.owned) return;
  const nearestMeteor = meteors.length
    ? meteors.reduce((closest, meteor) => {
      return distance(player, meteor) < distance(player, closest) ? meteor : closest;
    }, meteors[0])
    : null;
  const target = nearestMeteor || boss;
  const x = width / 2;
  const y = height - 30;
  const angle = target ? Math.atan2(target.y - y, target.x - x) : -Math.PI / 2;

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#ff729d";
  ctx.shadowColor = "#ff729d";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(0, 0, 16, Math.PI, 0);
  ctx.fill();
  ctx.rotate(angle + Math.PI / 2);
  ctx.fillStyle = "#ffe1ec";
  ctx.fillRect(-4, -23, 8, 24);
  ctx.restore();
}

function drawBoss() {
  if (!boss) return;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.shadowColor = "#8de4d8";
  ctx.shadowBlur = 28;
  ctx.fillStyle = "#55c8a5";
  ctx.beginPath();
  ctx.ellipse(0, boss.radius * 0.38, boss.radius * 0.68, boss.radius * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#55c8a5";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-boss.radius * 0.52, boss.radius * 0.25);
  ctx.lineTo(-boss.radius * 0.92, boss.radius * 0.68);
  ctx.moveTo(boss.radius * 0.52, boss.radius * 0.25);
  ctx.lineTo(boss.radius * 0.92, boss.radius * 0.68);
  ctx.moveTo(-boss.radius * 0.28, boss.radius * 0.85);
  ctx.lineTo(-boss.radius * 0.38, boss.radius * 1.12);
  ctx.moveTo(boss.radius * 0.28, boss.radius * 0.85);
  ctx.lineTo(boss.radius * 0.38, boss.radius * 1.12);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -boss.radius * 0.22, boss.radius * 0.92, boss.radius * 0.76, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#a7ffe4";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-boss.radius * 0.3, -boss.radius * 0.82);
  ctx.lineTo(-boss.radius * 0.5, -boss.radius * 1.25);
  ctx.moveTo(boss.radius * 0.3, -boss.radius * 0.82);
  ctx.lineTo(boss.radius * 0.5, -boss.radius * 1.25);
  ctx.stroke();
  ctx.fillStyle = "#c3fff0";
  ctx.beginPath();
  ctx.arc(-boss.radius * 0.5, -boss.radius * 1.25, 4, 0, Math.PI * 2);
  ctx.arc(boss.radius * 0.5, -boss.radius * 1.25, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1b1937";
  ctx.beginPath();
  ctx.ellipse(-boss.radius * 0.34, -boss.radius * 0.2, 8, 13, -0.2, 0, Math.PI * 2);
  ctx.ellipse(boss.radius * 0.34, -boss.radius * 0.2, 8, 13, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(-boss.radius * 0.36 + boss.lookX * 3, -boss.radius * 0.28 + boss.lookY * 3, 2.5, 0, Math.PI * 2);
  ctx.arc(boss.radius * 0.32 + boss.lookX * 3, -boss.radius * 0.28 + boss.lookY * 3, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1b1937";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, boss.radius * 0.08, 7, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawRocket(rocket) {
  ctx.save();
  ctx.translate(rocket.x, rocket.y);
  ctx.rotate(rocket.rotation);
  ctx.shadowColor = "#8de4d8";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#c9fff5";
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(5, 6);
  ctx.lineTo(0, 3);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffb56b";
  ctx.fillRect(-2, 5, 4, 6);
  ctx.restore();
}

function drawPowerup(powerup) {
  ctx.save();
  ctx.translate(powerup.x, powerup.y);
  ctx.rotate(powerup.rotation);
  const color = powerup.type === "speed" ? "#8de4d8" : powerup.type === "big" ? "#ff72d7" : "#ffd166";
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.rect(-12, -12, 24, 24);
  ctx.fill();
  ctx.rotate(-powerup.rotation);
  ctx.fillStyle = "#10142e";
  ctx.font = "bold 13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(powerup.type === "speed" ? "»" : powerup.type === "big" ? "+" : "-", 0, 1);
  ctx.restore();
}

function drawCoin(coin) {
  ctx.save();
  ctx.translate(coin.x, coin.y);
  ctx.rotate(coin.rotation);
  ctx.shadowColor = "#ffd166";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.ellipse(0, 0, coin.radius * 0.72, coin.radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#a86f12";
  ctx.beginPath();
  ctx.ellipse(0, 0, coin.radius * 0.3, coin.radius * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStar(star) {
  ctx.save();
  ctx.translate(star.x, star.y);
  ctx.rotate(star.rotation);
  ctx.shadowColor = "#ffe66d";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ffe66d";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 === 0 ? star.radius : star.radius * 0.42;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMeteor(meteor) {
  ctx.save();
  ctx.translate(meteor.x, meteor.y);
  ctx.rotate(meteor.rotation);
  ctx.shadowColor = "#ff729d";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#b84d78";
  ctx.beginPath();
  const points = 9;
  for (let i = 0; i < points; i++) {
    const angle = i * Math.PI * 2 / points;
    const radius = meteor.radius * (0.78 + (i % 3) * 0.11);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#713655";
  ctx.beginPath();
  ctx.arc(-meteor.radius * 0.25, -meteor.radius * 0.12, meteor.radius * 0.18, 0, Math.PI * 2);
  ctx.arc(meteor.radius * 0.28, meteor.radius * 0.18, meteor.radius * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles() {
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function draw() {
  drawBackground();
  drawBoss();
  for (const star of stars) drawStar(star);
  for (const meteor of meteors) drawMeteor(meteor);
  for (const powerup of powerups) drawPowerup(powerup);
  for (const coin of coins) drawCoin(coin);
  for (const rocket of rockets) drawRocket(rocket);
  drawParticles();
  drawTurret();
  drawPlayer();
}

function gameLoop(time) {
  if (!running) {
    draw();
    return;
  }
  const delta = Math.min((time - lastTime) / 1000, 0.033);
  lastTime = time;
  update(delta);
  draw();
  if (running) animationId = requestAnimationFrame(gameLoop);
}

window.addEventListener("keydown", (event) => {
  const insideShop = shopOverlay.contains(event.target);
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "w", "a", "s", "d"].includes(event.key) || (event.code === "Space" && !insideShop)) {
    event.preventDefault();
  }
  if (event.code === "Space" && !event.repeat && !insideShop) {
    setShopOpen(!shopOpen);
    return;
  }
  if (event.key === "Escape" && shopOpen) {
    setShopOpen(false);
    return;
  }
  if (shopOpen) return;
  keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
});

canvas.addEventListener("pointermove", (event) => {
  if (!running) return;
  const rect = canvas.getBoundingClientRect();
  player.x = (event.clientX - rect.left) * width / rect.width;
  player.y = (event.clientY - rect.top) * height / rect.height;
});

startButton.addEventListener("click", startGame);
draw();
