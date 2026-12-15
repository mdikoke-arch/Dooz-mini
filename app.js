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

// Load Real PNG Pixel Art Assets from /assets/
const tex = { grass: new Image(), soil: new Image(), farmer: new Image() };
tex.grass.src = 'assets/grass.png';
tex.soil.src = 'assets/soil.png';
tex.farmer.src = 'assets/farmer.png';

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

const defaultFarm = () => ({
  seedLv: 1,
  fertilizerLv: 1,
  wateredUntil: Date.now() + 3600000,
  plots: [
    { id: 0, gx: -1, gy: 0, unlocked: true, cost: 0, plantedAt: Date.now() - 25000 },
    { id: 1, gx: 0, gy: 0, unlocked: true, cost: 0, plantedAt: Date.now() - 15000 },
    { id: 2, gx: -1, gy: 1, unlocked: true, cost: 0, plantedAt: Date.now() - 5000 },
    { id: 3, gx: 1, gy: 0, unlocked: false, cost: 2, plantedAt: 0 },
    { id: 4, gx: 0, gy: 1, unlocked: false, cost: 3, plantedAt: 0 },
    { id: 5, gx: 1, gy: 1, unlocked: false, cost: 4, plantedAt: 0 },
    { id: 6, gx: -1, gy: 2, unlocked: false, cost: 5, plantedAt: 0 },
    { id: 7, gx: 0, gy: 2, unlocked: false, cost: 6, plantedAt: 0 },
    { id: 8, gx: 1, gy: 2, unlocked: false, cost: 8, plantedAt: 0 }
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

const canvas = document.getElementById('farmCanvas');
const ctx = canvas.getContext('2d');
let cam = { x: 0, y: -15, dragging: false, startX: 0, startY: 0, moved: false };
const TILE = 86;

let farmer = { gx: 0, gy: -0.4, targetGx: 0, targetGy: -0.4, actionTimer: 0 };

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function recenterCamera() {
  cam.x = 0; cam.y = -15;
  tg?.HapticFeedback?.impactOccurred?.('light');
}

function pxRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawWoodenFence(x, y, w, h) {
  pxRect(x, y, w, 5, '#b56e35');
  pxRect(x, y + 5, w, 2, '#592e10');
  pxRect(x, y + h - 7, w, 5, '#b56e35');
  pxRect(x, y + h - 2, w, 2, '#592e10');
  for (let px = x; px <= x + w - 6; px += 20) {
    pxRect(px, y - 4, 6, h + 6, '#854b1e');
    pxRect(px + 1, y - 3, 4, 3, '#f59e0b');
  }
}

function drawStardewCabin(cx, cy) {
  pxRect(cx - 46, cy + 28, 92, 10, 'rgba(20, 40, 10, 0.35)');
  pxRect(cx - 42, cy + 16, 84, 14, '#78716c');
  pxRect(cx - 40, cy - 16, 80, 32, '#b45309');
  for (let y = -12; y < 16; y += 8) pxRect(cx - 40, cy + y, 80, 3, '#78350f');
  pxRect(cx - 10, cy - 4, 20, 24, '#451a03');
  pxRect(cx - 6, cy, 12, 20, '#92400e');
  pxRect(cx + 2, cy + 10, 3, 3, '#facc15');
  [cx - 30, cx + 18].forEach(wx => {
    pxRect(wx, cy - 6, 12, 12, '#451a03');
    pxRect(wx + 2, cy - 4, 8, 8, '#7dd3fc');
  });
  for (let row = 0; row < 6; row++) {
    const rw = 96 - row * 12;
    pxRect(cx - rw / 2, cy - 22 - row * 6, rw, 7, row % 2 === 0 ? '#dc2626' : '#b91c1c');
  }
  pxRect(cx + 22, cy - 58, 12, 18, '#78716c');
}

function drawPineTree(cx, cy) {
  pxRect(cx - 4, cy + 12, 8, 14, '#592e10');
  pxRect(cx - 18, cy - 2, 36, 16, '#166534');
  pxRect(cx - 14, cy - 14, 28, 14, '#15803d');
  pxRect(cx - 10, cy - 24, 20, 12, '#22c55e');
  pxRect(cx - 4, cy - 30, 8, 8, '#4ade80');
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

  const originX = Math.round(w / 2 + cam.x - TILE / 2);
  const originY = Math.round(h / 2 + cam.y - TILE / 2);

  // Tile Real Stardew Grass PNG Texture
  for (let gx = -4; gx <= 4; gx++) {
    for (let gy = -4; gy <= 4; gy++) {
      const sx = originX + gx * TILE;
      const sy = originY + gy * TILE;
      if (sx < -TILE || sx > w + TILE || sy < -TILE || sy > h + TILE) continue;
      if (tex.grass.complete && tex.grass.naturalWidth > 0) {
        ctx.drawImage(tex.grass, sx, sy, TILE, TILE);
      } else {
        pxRect(sx, sy, TILE, TILE, '#74c043');
      }
    }
  }

  // Dirt Path & Cabin
  for (let px = -3; px <= 3; px++) {
    pxRect(originX + px * TILE, originY - TILE + 32, TILE, 32, '#d9a773');
    pxRect(originX + px * TILE, originY - TILE + 32, TILE, 3, '#b8824a');
    pxRect(originX + px * TILE, originY - TILE + 61, TILE, 3, '#b8824a');
  }
  drawStardewCabin(originX + 10, originY - TILE * 1.15);

  // Border Pine Trees
  [[-2.1, -1.2], [-2.1, 0.6], [-2.1, 2.0], [2.1, -1.1], [2.1, 0.7], [2.1, 2.0]].forEach(([tx, ty]) => {
    drawPineTree(originX + tx * TILE + 36, originY + ty * TILE + 36);
  });

  // Render 9 Farm Plots using Real Soil PNG Texture
  const seed = getCurrentSeed();
  let readyCount = 0;

  state.farm.plots.forEach(plot => {
    const sx = originX + plot.gx * TILE + 6;
    const sy = originY + plot.gy * TILE + 6;
    const size = TILE - 12;
    plot._sx = sx; plot._sy = sy; plot._size = size;

    if (!plot.unlocked) {
      drawWoodenFence(sx + 2, sy + 2, size - 4, size - 4);
      pxRect(sx + 10, sy + size / 2 - 11, size - 20, 22, '#fff9e6');
      ctx.strokeStyle = '#593114';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + 10, sy + size / 2 - 11, size - 20, 22);
      ctx.font = 'bold 11px Plus Jakarta Sans';
      ctx.fillStyle = '#361b08';
      ctx.textAlign = 'center';
      ctx.fillText(`🔒 💎${plot.cost}`, sx + size / 2, sy + size / 2 + 4);
      return;
    }

    const prog = getPlotProgress(plot);
    const isReady = prog >= 1;
    if (isReady) readyCount++;

    if (tex.soil.complete && tex.soil.naturalWidth > 0) {
      ctx.drawImage(tex.soil, sx, sy, size, size);
    } else {
      pxRect(sx, sy, size, size, '#854d27');
    }
    ctx.strokeStyle = isReady ? '#facc15' : '#4d260b';
    ctx.lineWidth = isReady ? 3 : 2;
    ctx.strokeRect(sx, sy, size, size);

    if (!plot.plantedAt) {
      ctx.font = 'bold 10px Plus Jakarta Sans';
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.fillText('+ PLANT', sx + size / 2, sy + size / 2 + 4);
    } else {
      drawPlotCrop(sx + size / 2, sy + size / 2, seed.type, prog, t);
      if (isReady) {
        pxRect(sx + size / 2 - 24, sy + size - 10, 48, 16, '#fef08a');
        ctx.strokeStyle = '#593114';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + size / 2 - 24, sy + size - 10, 48, 16);
        ctx.fillStyle = '#361b08';
        ctx.font = 'bold 10px Plus Jakarta Sans';
        ctx.textAlign = 'center';
        ctx.fillText(`+${seed.yield} 🏆`, sx + size / 2, sy + size + 2);
      } else {
        pxRect(sx + 10, sy + size - 9, size - 20, 5, '#2b1304');
        pxRect(sx + 10, sy + size - 9, (size - 20) * prog, 5, '#4ade80');
      }
    }
  });

  // Update & Draw Animated Pixel Farmer PNG Sprite
  const dx = farmer.targetGx - farmer.gx;
  const dy = farmer.targetGy - farmer.gy;
  const dist = Math.hypot(dx, dy);
  const isWalking = dist > 0.03;
  if (isWalking) {
    farmer.gx += (dx / dist) * 0.04;
    farmer.gy += (dy / dist) * 0.04;
  }
  if (farmer.actionTimer > 0) farmer.actionTimer--;

  const bobY = (isWalking || farmer.actionTimer > 0) ? Math.abs(Math.sin(t * 0.02)) * 4 : 0;
  const fx = originX + farmer.gx * TILE + TILE / 2;
  const fy = originY + farmer.gy * TILE + TILE / 2 - bobY;

  pxRect(fx - 10, fy + 15 + bobY, 20, 5, 'rgba(20, 35, 10, 0.35)');
  if (tex.farmer.complete && tex.farmer.naturalWidth > 0) {
    ctx.drawImage(tex.farmer, fx - 16, fy - 20, 32, 38);
  }
  if (farmer.actionTimer > 0) {
    pxRect(fx + 14, fy - 4, 8, 6, '#38bdf8');
    pxRect(fx + 22, fy - 6, 4, 4, '#bae6fd');
  }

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
  cam.x = Math.max(-150, Math.min(150, nx));
  cam.y = Math.max(-130, Math.min(130, ny));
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

function sendFarmerTo(gx, gy) {
  farmer.targetGx = gx;
  farmer.targetGy = gy - 0.35;
  farmer.actionTimer = 45;
}

function handleMapTap(tx, ty) {
  for (const plot of state.farm.plots) {
    if (tx >= plot._sx && tx <= plot._sx + plot._size && ty >= plot._sy && ty <= plot._sy + plot._size) {
      sendFarmerTo(plot.gx, plot.gy);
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
      sendFarmerTo(p.gx, p.gy);
    }
  });
  if (harvested === 0) return tg?.showAlert?.('Crops are still growing! Tap plots or water them to speed up.');
  state.trophies += harvested;
  saveFarm(); syncUI();
  tg?.HapticFeedback?.notificationOccurred?.('success');
}

function waterAllPlots() {
  state.farm.wateredUntil = Date.now() + 3600000;
  sendFarmerTo(0, 0);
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
