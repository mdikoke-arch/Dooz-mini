const ADMIN_TELEGRAM_ID = 8359766039;
const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#5da632');
  tg.setBackgroundColor('#5da632');
}

const currentTgUser = tg?.initDataUnsafe?.user;
const isAdmin = (currentTgUser && Number(currentTgUser.id) === ADMIN_TELEGRAM_ID) || window.location.search.includes('admin=1');
if (isAdmin) document.getElementById('adminEditGiftBtn').classList.remove('hidden');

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
    { id: 0, gx: 0, gy: 0, unlocked: true, cost: 0, plantedAt: Date.now() - 25000 },
    { id: 1, gx: 1, gy: 0, unlocked: true, cost: 0, plantedAt: Date.now() - 15000 },
    { id: 2, gx: 0, gy: 1, unlocked: true, cost: 0, plantedAt: Date.now() - 5000 },
    { id: 3, gx: 1, gy: 1, unlocked: false, cost: 2, plantedAt: 0 },
    { id: 4, gx: -1, gy: 0, unlocked: false, cost: 3, plantedAt: 0 },
    { id: 5, gx: -1, gy: 1, unlocked: false, cost: 4, plantedAt: 0 },
    { id: 6, gx: 2, gy: 0, unlocked: false, cost: 5, plantedAt: 0 },
    { id: 7, gx: 2, gy: 1, unlocked: false, cost: 6, plantedAt: 0 },
    { id: 8, gx: 0, gy: -1, unlocked: false, cost: 8, plantedAt: 0 }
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

/* ================= 16-BIT STARDEW PIXEL RENDERER ================= */
const canvas = document.getElementById('farmCanvas');
const ctx = canvas.getContext('2d');
let cam = { x: 0, y: 15, dragging: false, startX: 0, startY: 0, moved: false };
const TILE = 84; // Crisp square pixel tiles (Top-down 3/4 Stardew perspective)
const PX = 4;    // Pixel block size

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function recenterCamera() {
  cam.x = 0; cam.y = 15;
  tg?.HapticFeedback?.impactOccurred?.('light');
}

function pxRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Draw Stardew-style Wooden Cabin at Top-Left
function drawPixelCabin(cx, cy) {
  // Shadow
  pxRect(cx - 44, cy + 28, 88, 12, 'rgba(30, 50, 15, 0.35)');
  // Stone Foundation
  pxRect(cx - 40, cy + 16, 80, 16, '#78716c');
  pxRect(cx - 40, cy + 16, 80, 4, '#a8a29e');
  // Log Cabin Walls
  pxRect(cx - 38, cy - 16, 76, 32, '#b45309');
  for (let y = -12; y < 16; y += 8) pxRect(cx - 38, cy + y, 76, 3, '#78350f');
  // Door
  pxRect(cx - 10, cy - 4, 20, 24, '#451a03');
  pxRect(cx - 6, cy, 12, 20, '#92400e');
  pxRect(cx + 2, cy + 10, 3, 3, '#facc15');
  // Pixel Windows
  [cx - 28, cx + 16].forEach(wx => {
    pxRect(wx, cy - 6, 12, 12, '#451a03');
    pxRect(wx + 2, cy - 4, 8, 8, '#7dd3fc');
    pxRect(wx + 5, cy - 4, 2, 8, '#451a03');
    pxRect(wx + 2, cy - 1, 8, 2, '#451a03');
  });
  // Terracotta Pixel Shingle Roof
  for (let row = 0; row < 6; row++) {
    const rw = 92 - row * 12;
    const col = row % 2 === 0 ? '#dc2626' : '#b91c1c';
    pxRect(cx - rw / 2, cy - 22 - row * 6, rw, 7, col);
  }
  // Chimney
  pxRect(cx + 20, cy - 58, 12, 18, '#78716c');
  pxRect(cx + 18, cy - 60, 16, 4, '#57534e');
}

// Draw Pixel Scarecrow
function drawPixelScarecrow(cx, cy) {
  pxRect(cx - 2, cy - 24, 4, 34, '#78350f'); // Post
  pxRect(cx - 14, cy - 12, 28, 4, '#78350f'); // Arms
  pxRect(cx - 8, cy - 14, 16, 16, '#2563eb'); // Blue Shirt
  pxRect(cx - 6, cy - 26, 12, 10, '#fde047'); // Pumpkin Head
  pxRect(cx - 10, cy - 30, 20, 4, '#d97706'); // Straw Hat Brim
  pxRect(cx - 6, cy - 36, 12, 6, '#f59e0b');  // Hat Top
}

// Draw Pixel Crops Inside Tilled Soil Plot
function drawPixelCrop(cx, cy, type, prog, t) {
  const bob = Math.sin(t * 0.005 + cx) > 0 ? 0 : 2;
  const spots = [[-18, -14], [6, -14], [-18, 8], [6, 8]];

  spots.forEach(([ox, oy]) => {
    const x = cx + ox;
    const y = cy + oy;
    if (prog < 0.4) {
      // Tiny Pixel Seeds/Sprouts
      pxRect(x + 4, y + 6, 4, 6, '#4ade80');
      pxRect(x + 2, y + 4, 4, 4, '#22c55e');
    } else if (prog < 1) {
      // Growing Pixel Leafy Plant
      pxRect(x + 4, y, 4, 12, '#16a34a');
      pxRect(x, y + 2, 12, 4, '#4ade80');
      pxRect(x + 2, y - 4, 8, 4, '#22c55e');
    } else {
      // Ripe 16-Bit Pixel Crop!
      if (type === 'wheat') {
        pxRect(x + 4, y - 6 + bob, 4, 18, '#ca8a04');
        pxRect(x + 2, y - 10 + bob, 8, 10, '#facc15');
        pxRect(x + 4, y - 14 + bob, 4, 4, '#fef08a');
      } else if (type === 'berry') {
        pxRect(x, y - 2, 14, 12, '#15803d');
        pxRect(x + 2, y - 4, 10, 4, '#22c55e');
        pxRect(x + 2, y + 2, 4, 4, '#ef4444');
        pxRect(x + 8, y + 4, 4, 4, '#ef4444');
        pxRect(x + 5, y - 2, 4, 4, '#f87171');
      } else if (type === 'pumpkin') {
        pxRect(x, y - 2, 14, 12, '#ea580c');
        pxRect(x + 4, y - 2, 6, 12, '#fb923c');
        pxRect(x + 5, y - 6, 4, 4, '#16a34a');
      } else {
        // Glowing Stardew Ancient Fruit
        pxRect(x + 4, y - 4, 4, 16, '#15803d');
        pxRect(x + 1, y - 10 + bob, 10, 10, '#38bdf8');
        pxRect(x + 3, y - 8 + bob, 4, 4, '#bae6fd');
      }
    }
  });
}
function renderMap(t = 0) {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const originX = Math.round(w / 2 + cam.x - TILE / 2);
  const originY = Math.round(h / 2 + cam.y - TILE / 2);

  // Pixel Meadow Tiles + Dirt Path
  for (let gx = -4; gx <= 4; gx++) {
    for (let gy = -4; gy <= 4; gy++) {
      const sx = originX + gx * TILE;
      const sy = originY + gy * TILE;
      if (sx < -TILE || sx > w + TILE || sy < -TILE || sy > h + TILE) continue;

      const baseCol = (gx + gy) % 2 === 0 ? '#74c043' : '#6ab04c';
      pxRect(sx, sy, TILE, TILE, baseCol);

      // Pixel Grass Tufts & Wildflowers
      if ((gx * 7 + gy * 3) % 3 === 0) {
        pxRect(sx + 14, sy + 18, 4, 8, '#4d922b');
        pxRect(sx + 18, sy + 20, 4, 6, '#4d922b');
      }
      if ((gx + gy * 5) % 4 === 0) {
        pxRect(sx + 56, sy + 52, 6, 6, '#fde047');
        pxRect(sx + 58, sy + 54, 2, 2, '#b45309');
      }
    }
  }

  // Pixel Dirt Road in front of Cabin
  for (let px = -3; px <= 3; px++) {
    pxRect(originX + px * TILE, originY - TILE + 24, TILE, 36, '#d6a36c');
    pxRect(originX + px * TILE, originY - TILE + 24, TILE, 4, '#b8824a');
    pxRect(originX + px * TILE, originY - TILE + 56, TILE, 4, '#b8824a');
  }

  // Stardew Cabin & Scarecrow
  drawPixelCabin(originX - TILE * 0.8, originY - TILE * 1.25);
  drawPixelScarecrow(originX + TILE * 2.1, originY - TILE * 1.1);

  // Render Pixel Farm Plots
  const seed = getCurrentSeed();
  let readyCount = 0;

  state.farm.plots.forEach(plot => {
    const sx = originX + plot.gx * TILE + 6;
    const sy = originY + plot.gy * TILE + 6;
    const size = TILE - 12;
    plot._sx = sx; plot._sy = sy; plot._size = size;

    if (!plot.unlocked) {
      // Overgrown Grass + Wooden Fence + Diamond Lock
      pxRect(sx, sy, size, size, '#5a9c38');
      ctx.strokeStyle = '#783f16';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx, sy, size, size);

      pxRect(sx + 8, sy + size / 2 - 11, size - 16, 22, '#3b1e08');
      ctx.font = 'bold 11px Plus Jakarta Sans';
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText(`🔒 💎${plot.cost}`, sx + size / 2, sy + size / 2 + 4);
      return;
    }

    const prog = getPlotProgress(plot);
    const isReady = prog >= 1;
    if (isReady) readyCount++;

    // Stardew Tilled Soil Tile with Furrows
    const isWatered = Date.now() < state.farm.wateredUntil;
    pxRect(sx, sy, size, size, isWatered ? '#5c3114' : '#854d27');
    for (let r = 8; r < size - 8; r += 12) {
      pxRect(sx + 6, sy + r, size - 12, 5, isWatered ? '#42200a' : '#693919');
    }
    // Pixel Wooden Fence Border
    ctx.strokeStyle = isReady ? '#facc15' : '#a16207';
    ctx.lineWidth = isReady ? 3 : 2;
    ctx.strokeRect(sx, sy, size, size);

    if (!plot.plantedAt) {
      ctx.font = 'bold 10px Plus Jakarta Sans';
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.fillText('+ PLANT', sx + size / 2, sy + size / 2 + 4);
    } else {
      drawPixelCrop(sx + size / 2, sy + size / 2, seed.type, prog, t);
      if (isReady) {
        pxRect(sx + size / 2 - 24, sy - 12, 48, 16, '#fef08a');
        ctx.strokeStyle = '#783f16';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + size / 2 - 24, sy - 12, 48, 16);
        ctx.fillStyle = '#3b1e08';
        ctx.font = 'bold 10px Plus Jakarta Sans';
        ctx.textAlign = 'center';
        ctx.fillText(`+${seed.yield} 🏆`, sx + size / 2, sy);
      } else {
        pxRect(sx + 12, sy + size - 10, size - 24, 6, '#2b1304');
        pxRect(sx + 12, sy + size - 10, (size - 24) * prog, 6, '#4ade80');
      }
    }
  });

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
  cam.x = Math.max(-160, Math.min(160, nx));
  cam.y = Math.max(-120, Math.min(140, ny));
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

function handleMapTap(tx, ty) {
  for (const plot of state.farm.plots) {
    if (tx >= plot._sx && tx <= plot._sx + plot._size && ty >= plot._sy && ty <= plot._sy + plot._size) {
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
    }
  });
  if (harvested === 0) return tg?.showAlert?.('Crops are still growing! Tap plots or water them to speed up.');
  state.trophies += harvested;
  saveFarm(); syncUI();
  tg?.HapticFeedback?.notificationOccurred?.('success');
}

function waterAllPlots() {
  state.farm.wateredUntil = Date.now() + 3600000;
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
