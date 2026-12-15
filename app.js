const ADMIN_TELEGRAM_ID = 8359766039;
const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#64ad3e');
  tg.setBackgroundColor('#64ad3e');
}

const currentTgUser = tg?.initDataUnsafe?.user;
const isAdmin = (currentTgUser && Number(currentTgUser.id) === ADMIN_TELEGRAM_ID) || window.location.search.includes('admin=1');
if (isAdmin) document.getElementById('adminEditGiftBtn').classList.remove('hidden');

// Load Full Pixel Valley Background Map
const valleyMapImg = new Image();
valleyMapImg.src = 'valley_map.jpg';

const SEED_TYPES = [
  { lv: 1, name: 'Golden Wheat', type: 'wheat', yield: 12, growSec: 25 },
  { lv: 2, name: 'Starfruit Berries', type: 'berry', yield: 28, growSec: 30 },
  { lv: 3, name: 'Giant Pumpkins', type: 'pumpkin', yield: 55, growSec: 35 },
  { lv: 4, name: 'Ancient Fruit', type: 'ancient', yield: 110, growSec: 40 }
];

let giftConfig = JSON.parse(localStorage.getItem('velovalley_gift_cfg')) || {
  season: 1,
  title: 'Plush Pepe NFT Gift',
  emoji: '🐸',
  imageUrl: '',
  minTrophies: 1000,
  endTime: Date.now() + (7 * 24 * 60 * 60 * 1000)
};

// 3x3 Grid positioned precisely inside the fenced garden of valley_map.jpg (normalized 0..1 map coords)
const defaultFarm = () => ({
  seedLv: 1,
  fertilizerLv: 1,
  wateredUntil: Date.now() + 3600000,
  plots: [
    { id: 0, nx: 0.34, ny: 0.59, unlocked: true, cost: 0, plantedAt: Date.now() - 25000 },
    { id: 1, nx: 0.50, ny: 0.59, unlocked: true, cost: 0, plantedAt: Date.now() - 15000 },
    { id: 2, nx: 0.66, ny: 0.59, unlocked: true, cost: 0, plantedAt: Date.now() - 5000 },
    { id: 3, nx: 0.34, ny: 0.70, unlocked: false, cost: 2, plantedAt: 0 },
    { id: 4, nx: 0.50, ny: 0.70, unlocked: false, cost: 3, plantedAt: 0 },
    { id: 5, nx: 0.66, ny: 0.70, unlocked: false, cost: 4, plantedAt: 0 },
    { id: 6, nx: 0.34, ny: 0.81, unlocked: false, cost: 5, plantedAt: 0 },
    { id: 7, nx: 0.50, ny: 0.81, unlocked: false, cost: 6, plantedAt: 0 },
    { id: 8, nx: 0.66, ny: 0.81, unlocked: false, cost: 8, plantedAt: 0 }
  ]
});

const state = {
  balance: 0.00,
  trophies: 0,
  userName: currentTgUser?.first_name || 'Farmer',
  farm: JSON.parse(localStorage.getItem('velovalley_data')) || defaultFarm()
};

const rivals = [
  { name: 'Pierre_Valley', trophies: 740 },
  { name: 'StardewMax', trophies: 560 },
  { name: 'Alex_TON', trophies: 390 },
  { name: 'MarnieFarm', trophies: 210 },
  { name: 'ClintMiner', trophies: 95 }
];

function saveFarm() { localStorage.setItem('velovalley_data', JSON.stringify(state.farm)); }
function getCurrentSeed() { return SEED_TYPES[Math.min(SEED_TYPES.length - 1, state.farm.seedLv - 1)]; }

function getPlotProgress(plot) {
  if (!plot.unlocked || !plot.plantedAt) return 0;
  const seed = getCurrentSeed();
  const speedMult = 1 + (state.farm.fertilizerLv - 1) * 0.25;
  const waterMult = Date.now() < state.farm.wateredUntil ? 1.2 : 0.7;
  const effectiveGrowMs = (seed.growSec * 1000) / (speedMult * waterMult);
  return Math.min(1, (Date.now() - plot.plantedAt) / effectiveGrowMs);
}

/* ================= MAP & ANIMATED PIXEL FARMER ENGINE ================= */
const canvas = document.getElementById('farmCanvas');
const ctx = canvas.getContext('2d');
const MAP_SIZE = 740; // Large pannable map world
let cam = { x: 0, y: -35, dragging: false, startX: 0, startY: 0, moved: false };

// Animated Pixel Farmer Character
let farmer = {
  nx: 0.50, ny: 0.45,
  targetNx: 0.50, targetNy: 0.45,
  actionTimer: 0,
  facing: 1
};

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function recenterCamera() {
  cam.x = 0; cam.y = -35;
  tg?.HapticFeedback?.impactOccurred?.('light');
}

function pxRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Draw Crisp 16-Bit Animated Farmer (Straw Hat, Blue Overalls, Red Shirt)
function drawPixelFarmer(x, y, t, isWalking, isWorking) {
  const step = isWalking ? Math.sin(t * 0.02) * 3 : 0;
  const workBounce = isWorking ? Math.abs(Math.sin(t * 0.025)) * 4 : 0;
  const fy = y - workBounce;

  // Shadow
  pxRect(x - 10, y + 12, 20, 6, 'rgba(20, 35, 10, 0.38)');
  // Boots
  pxRect(x - 7, fy + 8 + step, 6, 6, '#451a03');
  pxRect(x + 1, fy + 8 - step, 6, 6, '#451a03');
  // Blue Overalls & Red Shirt
  pxRect(x - 8, fy - 4, 16, 13, '#1d4ed8');
  pxRect(x - 8, fy - 4, 16, 4, '#dc2626');
  pxRect(x - 5, fy - 4, 3, 6, '#2563eb');
  pxRect(x + 2, fy - 4, 3, 6, '#2563eb');
  // Arms
  pxRect(x - 11, fy - 3 - step, 3, 9, '#facc15');
  pxRect(x + 8, fy - 3 + step, 3, 9, '#facc15');
  // Face
  pxRect(x - 7, fy - 14, 14, 10, '#fed7aa');
  pxRect(x - 4, fy - 10, 2, 3, '#1e293b');
  pxRect(x + 2, fy - 10, 2, 3, '#1e293b');
  // Straw Hat
  pxRect(x - 12, fy - 17, 24, 4, '#eab308');
  pxRect(x - 8, fy - 23, 16, 6, '#facc15');
  pxRect(x - 8, fy - 19, 16, 2, '#dc2626');

  // Watering Can / Tool Sparkle when working
  if (isWorking) {
    pxRect(x + 11, fy - 2, 8, 6, '#38bdf8');
    pxRect(x + 19, fy - 4, 4, 4, '#bae6fd');
  }
}

function drawPlotCrop(cx, cy, type, prog, t) {
  const bob = Math.sin(t * 0.005 + cx) > 0 ? 0 : 2;
  const spots = [[-16, -12], [6, -12], [-16, 6], [6, 6]];

  spots.forEach(([ox, oy]) => {
    const x = cx + ox, y = cy + oy;
    if (prog < 1) {
      pxRect(x + 3, y + 2, 4, 8, '#16a34a');
      pxRect(x, y + 3, 10, 4, '#4ade80');
    } else if (type === 'wheat') {
      pxRect(x + 3, y - 5 + bob, 4, 15, '#ca8a04');
      pxRect(x + 1, y - 9 + bob, 8, 9, '#facc15');
      pxRect(x + 3, y - 12 + bob, 4, 3, '#fef08a');
    } else if (type === 'berry') {
      pxRect(x, y - 2, 12, 10, '#15803d');
      pxRect(x + 2, y + 2, 4, 4, '#ef4444');
      pxRect(x + 7, y + 3, 4, 4, '#ef4444');
    } else if (type === 'pumpkin') {
      pxRect(x, y - 2, 12, 10, '#ea580c');
      pxRect(x + 4, y - 2, 4, 10, '#fb923c');
    } else {
      pxRect(x + 3, y - 3, 4, 13, '#15803d');
      pxRect(x + 1, y - 9 + bob, 9, 9, '#38bdf8');
    }
  });
}
function renderMap(t = 0) {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const mapLeft = Math.round(w / 2 - MAP_SIZE / 2 + cam.x);
  const mapTop = Math.round(h / 2 - MAP_SIZE / 2 + cam.y);

  if (valleyMapImg.complete && valleyMapImg.naturalWidth > 0) {
    ctx.drawImage(valleyMapImg, mapLeft, mapTop, MAP_SIZE, MAP_SIZE);
  } else {
    pxRect(mapLeft, mapTop, MAP_SIZE, MAP_SIZE, '#68b342');
  }

  const seed = getCurrentSeed();
  let readyCount = 0;
  const plotW = 78, plotH = 66;

  state.farm.plots.forEach(plot => {
    const cx = mapLeft + plot.nx * MAP_SIZE;
    const cy = mapTop + plot.ny * MAP_SIZE;
    const sx = cx - plotW / 2;
    const sy = cy - plotH / 2;
    plot._sx = sx; plot._sy = sy; plot._w = plotW; plot._h = plotH;

    if (!plot.unlocked) {
      pxRect(sx, sy, plotW, plotH, 'rgba(54, 27, 8, 0.45)');
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, plotW, plotH);

      pxRect(cx - 26, cy - 11, 52, 22, '#fff9e6');
      ctx.strokeStyle = '#593114';
      ctx.strokeRect(cx - 26, cy - 11, 52, 22);
      ctx.font = 'bold 11px Plus Jakarta Sans';
      ctx.fillStyle = '#361b08';
      ctx.textAlign = 'center';
      ctx.fillText(`🔒 💎${plot.cost}`, cx, cy + 4);
      return;
    }

    const prog = getPlotProgress(plot);
    const isReady = prog >= 1;
    if (isReady) readyCount++;

    // Tilled Stardew Soil Patch
    const isWatered = Date.now() < state.farm.wateredUntil;
    pxRect(sx, sy, plotW, plotH, isWatered ? '#5c3114' : '#854d27');
    for (let r = 8; r < plotH - 8; r += 11) {
      pxRect(sx + 6, sy + r, plotW - 12, 4, isWatered ? '#42200a' : '#693919');
    }
    ctx.strokeStyle = isReady ? '#facc15' : '#4d260b';
    ctx.lineWidth = isReady ? 3 : 2;
    ctx.strokeRect(sx, sy, plotW, plotH);

    if (!plot.plantedAt) {
      ctx.font = 'bold 10px Plus Jakarta Sans';
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.fillText('+ PLANT', cx, cy + 4);
    } else {
      drawPlotCrop(cx, cy, seed.type, prog, t);
      if (isReady) {
        pxRect(cx - 24, sy + plotH - 10, 48, 16, '#fef08a');
        ctx.strokeStyle = '#593114';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 24, sy + plotH - 10, 48, 16);
        ctx.fillStyle = '#361b08';
        ctx.font = 'bold 10px Plus Jakarta Sans';
        ctx.textAlign = 'center';
        ctx.fillText(`+${seed.yield} 🏆`, cx, sy + plotH + 2);
      } else {
        pxRect(sx + 10, sy + plotH - 9, plotW - 20, 5, '#2b1304');
        pxRect(sx + 10, sy + plotH - 9, (plotW - 20) * prog, 5, '#4ade80');
      }
    }
  });

  // Update & Render Animated Farmer Walking to Target Plot
  const dx = farmer.targetNx - farmer.nx;
  const dy = farmer.targetNy - farmer.ny;
  const dist = Math.hypot(dx, dy);
  const isWalking = dist > 0.005;
  if (isWalking) {
    farmer.nx += (dx / dist) * 0.006;
    farmer.ny += (dy / dist) * 0.006;
  }
  if (farmer.actionTimer > 0) farmer.actionTimer--;

  const fx = mapLeft + farmer.nx * MAP_SIZE;
  const fy = mapTop + farmer.ny * MAP_SIZE;
  drawPixelFarmer(fx, fy, t, isWalking, farmer.actionTimer > 0);

  document.getElementById('readyHarvestCount').textContent = readyCount;
  requestAnimationFrame(renderMap);
}
requestAnimationFrame(renderMap);

const viewport = document.getElementById('mapViewport');
function onPointerDown(x, y) { cam.dragging = true; cam.moved = false; cam.startX = x - cam.x; cam.startY = y - cam.y; }
function onPointerMove(x, y) {
  if (!cam.dragging) return;
  const nx = x - cam.startX, ny = y - cam.startY;
  if (Math.abs(nx - cam.x) > 5 || Math.abs(ny - cam.y) > 5) cam.moved = true;
  cam.x = Math.max(-180, Math.min(180, nx));
  cam.y = Math.max(-210, Math.min(180, ny));
}
function onPointerUp(clientX, clientY) {
  if (!cam.dragging) return;
  cam.dragging = false;
  if (!cam.moved) {
    const rect = canvas.getBoundingClientRect();
    handleMapTap(clientX - rect.left, clientY - rect.top);
  }
}

viewport.addEventListener('mousedown', e => onPointerDown(e.clientX, e.clientY));
window.addEventListener('mousemove', e => onPointerMove(e.clientX, e.clientY));
window.addEventListener('mouseup', e => onPointerUp(e.clientX, e.clientY));
viewport.addEventListener('touchstart', e => { const t = e.touches[0]; onPointerDown(t.clientX, t.clientY); }, { passive: true });
viewport.addEventListener('touchmove', e => { const t = e.touches[0]; onPointerMove(t.clientX, t.clientY); }, { passive: true });
viewport.addEventListener('touchend', e => { const t = e.changedTouches[0]; onPointerUp(t.clientX, t.clientY); });

function sendFarmerTo(nx, ny) {
  farmer.targetNx = nx;
  farmer.targetNy = ny - 0.04;
  farmer.actionTimer = 45;
}

function handleMapTap(tx, ty) {
  for (const plot of state.farm.plots) {
    if (tx >= plot._sx && tx <= plot._sx + plot._w && ty >= plot._sy && ty <= plot._sy + plot._h) {
      sendFarmerTo(plot.nx, plot.ny);
      if (!plot.unlocked) {
        if (state.balance < plot.cost) {
          switchTab('wallet');
          return tg?.showAlert?.(`Need 💎 ${plot.cost} to unlock this VIP pixel plot!`);
        }
        state.balance -= plot.cost;
        plot.unlocked = true;
        plot.plantedAt = Date.now();
        saveFarm(); syncUI();
        tg?.HapticFeedback?.notificationOccurred?.('success');
        return;
      }
      const prog = getPlotProgress(plot);
      if (!plot.plantedAt) {
        plot.plantedAt = Date.now();
        saveFarm();
        tg?.HapticFeedback?.impactOccurred?.('light');
      } else if (prog >= 1) {
        const seed = getCurrentSeed();
        state.trophies += seed.yield;
        plot.plantedAt = Date.now();
        saveFarm(); syncUI();
        tg?.HapticFeedback?.notificationOccurred?.('success');
      } else {
        plot.plantedAt -= 2500;
        saveFarm();
        tg?.HapticFeedback?.impactOccurred?.('light');
      }
      return;
    }
  }
}

function harvestAllReady() {
  let harvested = 0;
  const seed = getCurrentSeed();
  state.farm.plots.forEach(p => {
    if (p.unlocked && getPlotProgress(p) >= 1) {
      harvested += seed.yield;
      p.plantedAt = Date.now();
      sendFarmerTo(p.nx, p.ny);
    }
  });
  if (harvested === 0) return tg?.showAlert?.('Crops are still growing! Tap plots or water them to speed up.');
  state.trophies += harvested;
  saveFarm(); syncUI();
  tg?.HapticFeedback?.notificationOccurred?.('success');
}

function waterAllPlots() {
  state.farm.wateredUntil = Date.now() + 3600000;
  sendFarmerTo(0.50, 0.65);
  saveFarm(); updateWaterHUD();
  tg?.HapticFeedback?.impactOccurred?.('medium');
  tg?.showAlert?.('💧 Soil watered! +20% growth speed active.');
}

function updateWaterHUD() {
  const rem = Math.max(0, state.farm.wateredUntil - Date.now());
  const pct = Math.min(100, Math.round((rem / 3600000) * 100));
  document.getElementById('hudWaterPct').textContent = `${pct}%`;
  document.getElementById('hudSeedName').textContent = getCurrentSeed().name;
}
setInterval(updateWaterHUD, 2000);

function renderUpgrades() {
  const nextSeed = SEED_TYPES[state.farm.seedLv];
  const lockedCount = state.farm.plots.filter(p => !p.unlocked).length;

  const list = [
    {
      key: 'seedLv', icon: '🌾',
      name: nextSeed ? `Unlock ${nextSeed.name}` : 'Max Seed Unlocked',
      lv: state.farm.seedLv,
      desc: nextSeed ? `Increases harvest yield to +${nextSeed.yield} 🏆 per plot` : 'Highest yield active',
      costType: state.farm.seedLv === 1 ? 'trophies' : 'diamonds',
      cost: state.farm.seedLv === 1 ? 30 : state.farm.seedLv * 2.5,
      maxed: !nextSeed
    },
    {
      key: 'fertilizerLv', icon: '🧪', name: 'Deluxe Speed-Gro',
      lv: state.farm.fertilizerLv, desc: '+25% faster crop growth speed',
      costType: 'diamonds', cost: state.farm.fertilizerLv * 2, maxed: false
    },
    {
      key: 'unlockNextPlot', icon: '🚜', name: 'Expand Valley Land',
      lv: 9 - lockedCount, desc: lockedCount > 0 ? `Unlock next plot (${lockedCount} locked on map)` : 'All 9 plots unlocked!',
      costType: 'diamonds',
      cost: lockedCount > 0 ? state.farm.plots.find(p => !p.unlocked).cost : 0,
      maxed: lockedCount === 0
    }
  ];

  document.getElementById('upgradesList').innerHTML = list.map(u => {
    const btnText = u.maxed ? 'MAX' : (u.costType === 'trophies' ? `${u.cost} 🏆` : `💎 ${u.cost}`);
    const cls = u.costType === 'trophies' ? 'upg-btn free-upg' : 'upg-btn';
    return `
      <div class="upg-card">
        <div class="upg-left">
          <div class="upg-icon">${u.icon}</div>
          <div class="upg-info">
            <h4>${u.name} <span class="mini-tag">LV ${u.lv}</span></h4>
            <p>${u.desc}</p>
          </div>
        </div>
        <button class="${cls}" ${u.maxed ? 'disabled' : ''} onclick="buyFarmUpgrade('${u.key}', '${u.costType}', ${u.cost})">${btnText}</button>
      </div>`;
  }).join('');
}

function buyFarmUpgrade(key, costType, cost) {
  if (costType === 'trophies') {
    if (state.trophies < cost) return tg?.showAlert?.(`Need ${cost} 🏆 to upgrade seeds!`);
    state.trophies -= cost;
  } else {
    if (state.balance < cost) {
      switchTab('wallet');
      return tg?.showAlert?.(`Need 💎 ${cost} for this upgrade!`);
    }
    state.balance -= cost;
  }
  if (key === 'unlockNextPlot') {
    const nextPlot = state.farm.plots.find(p => !p.unlocked);
    if (nextPlot) { nextPlot.unlocked = true; nextPlot.plantedAt = Date.now(); }
  } else {
    state.farm[key]++;
  }
  saveFarm(); syncUI(); renderUpgrades(); updateWaterHUD();
  tg?.HapticFeedback?.notificationOccurred?.('success');
}

function renderGiftShowcase() {
  document.getElementById('seasonBadge').textContent = `SEASON ${giftConfig.season || 1}`;
  document.getElementById('giftName').textContent = giftConfig.title;
  document.getElementById('rankPrizeName').textContent = giftConfig.title;
  document.getElementById('rankMinCapText').textContent = `${giftConfig.minTrophies.toLocaleString()} 🏆`;
  const visualEl = document.getElementById('giftVisual');
  if (giftConfig.imageUrl) {
    visualEl.innerHTML = `<img src="${giftConfig.imageUrl}" alt="Gift" onerror="this.parentElement.textContent='${giftConfig.emoji || '🎁'}'" />`;
  } else {
    visualEl.textContent = giftConfig.emoji || '🎁';
  }
}

function updateCountdown() {
  const diff = Math.max(0, giftConfig.endTime - Date.now());
  const d = String(Math.floor(diff / 86400000)).padStart(2, '0');
  const h = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
  const m = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
  const s = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
  document.getElementById('miniTimerText').textContent = `${d}d ${h}h ${m}m ${s}s`;
}
setInterval(updateCountdown, 1000);
renderGiftShowcase();
updateCountdown();

let tempPresetEmoji = '🎁', tempImageUrl = '';
function openAdminGiftModal() {
  if (!isAdmin) return;
  document.getElementById('inputGiftTitle').value = giftConfig.title;
  document.getElementById('inputMinTrophies').value = giftConfig.minTrophies;
  document.getElementById('adminGiftModal').classList.remove('hidden');
}
function applyGiftPreset(title, emoji, imgUrl) {
  document.getElementById('inputGiftTitle').value = title;
  tempPresetEmoji = emoji; tempImageUrl = imgUrl;
}
function autoParseNftLink(url) {
  const match = url.trim().match(/t\.me\/nft\/([a-zA-Z0-9_-]+)/i);
  if (match && match[1]) {
    const slug = match[1];
    document.getElementById('inputGiftTitle').value = slug.replace(/([a-z])([A-Z])/g, '$1 $2').replace('-', ' #');
    tempImageUrl = `https://nft.fragment.com/gift/${slug.toLowerCase()}.medium.jpg`;
  }
}
function saveAdminGift() {
  if (!isAdmin) return;
  giftConfig = {
    ...giftConfig,
    title: document.getElementById('inputGiftTitle').value.trim() || 'Limited NFT Gift',
    emoji: tempPresetEmoji,
    imageUrl: tempImageUrl,
    minTrophies: Math.max(100, Number(document.getElementById('inputMinTrophies').value) || 1000),
    endTime: Date.now() + (Math.max(1, Number(document.getElementById('inputTimerHours').value) || 168) * 3600000)
  };
  localStorage.setItem('velovalley_gift_cfg', JSON.stringify(giftConfig));
  renderGiftShowcase(); syncUI(); closeModal('adminGiftModal');
}
function resetWeeklySeason() {
  if (!isAdmin) return;
  giftConfig.season = (giftConfig.season || 1) + 1;
  localStorage.setItem('velovalley_gift_cfg', JSON.stringify(giftConfig));
  state.trophies = 0;
  state.farm = defaultFarm();
  saveFarm(); renderGiftShowcase(); renderUpgrades(); syncUI(); updateWaterHUD();
  closeModal('adminGiftModal');
  tg?.showAlert?.(`🔄 Season ${giftConfig.season} started! Valley plots and trophies reset.`);
}

function syncUI() {
  document.getElementById('balanceAmount').textContent = state.balance.toFixed(2);
  document.getElementById('walletBigBalance').textContent = state.balance.toFixed(2);
  document.getElementById('userTrophies').textContent = state.trophies;

  const all = [...rivals, { name: `${state.userName} (You)`, trophies: state.trophies, isMe: true }]
    .sort((a, b) => b.trophies - a.trophies);
  const topScore = all[0].trophies;
  const req = giftConfig.minTrophies;
  const pct = Math.min(100, Math.round((topScore / req) * 100));

  document.getElementById('lobbyGoalText').textContent = `${topScore.toLocaleString()} / ${req.toLocaleString()} 🏆`;
  document.getElementById('lobbyGoalBar').style.width = `${pct}%`;

  const badge = document.getElementById('prizeStatusBadge');
  if (topScore >= req) {
    badge.textContent = '🔓 PRIZE UNLOCKED';
    badge.className = 'status-unlocked';
  } else {
    badge.textContent = `🔒 NEED ${(req - topScore).toLocaleString()} MORE 🏆`;
    badge.className = 'status-locked';
  }

  document.getElementById('leaderboardList').innerHTML = all.map((p, idx) => `
    <div class="rank-row ${idx === 0 ? 'top1' : (p.isMe ? 'me' : '')}">
      <div class="rank-left"><span>${idx === 0 ? '👑' : '#' + (idx + 1)}</span><span>${p.name}</span></div>
      <span class="rank-score">${p.trophies} 🏆</span>
    </div>`).join('');
}

function switchTab(tab) {
  ['farmView', 'upgradesView', 'ranksView', 'walletView'].forEach(id => document.getElementById(id).classList.add('hidden'));
  ['nav-farm', 'nav-upgrades', 'nav-ranks', 'nav-wallet'].forEach(id => document.getElementById(id).classList.remove('active'));
  document.getElementById(`${tab}View`).classList.remove('hidden');
  document.getElementById(`nav-${tab}`).classList.add('active');
  if (tab === 'upgrades') renderUpgrades();
  if (tab === 'ranks') syncUI();
  if (tab === 'farm') resizeCanvas();
}

function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
function openPayModal(diamonds, tonText, starsText) {
  document.getElementById('payTitle').textContent = `Buy 💎 ${diamonds}`;
  document.getElementById('tonPriceLabel').textContent = tonText;
  document.getElementById('starsPriceLabel').textContent = starsText;
  document.getElementById('payModal').classList.remove('hidden');
}
function processPayment(method) {
  closeModal('payModal');
  tg?.showAlert?.(`${method} payment invoice will trigger once connected to @VeloPvP_bot Python backend.`);
}

syncUI();
updateWaterHUD();
