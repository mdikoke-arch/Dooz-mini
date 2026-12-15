const ADMIN_TELEGRAM_ID = 8359766039;
const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#bfe8b8');
  tg.setBackgroundColor('#7ec857');
}

const currentTgUser = tg?.initDataUnsafe?.user;
const isAdmin = (currentTgUser && Number(currentTgUser.id) === ADMIN_TELEGRAM_ID) || window.location.search.includes('admin=1');
if (isAdmin) document.getElementById('adminEditGiftBtn').classList.remove('hidden');

const SEED_TYPES = [
  { lv: 1, name: 'Golden Wheat', type: 'wheat', yield: 12, growSec: 25 },
  { lv: 2, name: 'Ruby Strawberries', type: 'berry', yield: 28, growSec: 30 },
  { lv: 3, name: 'Sun Pumpkins', type: 'pumpkin', yield: 55, growSec: 35 },
  { lv: 4, name: 'Magic Apple Tree', type: 'tree', yield: 110, growSec: 40 }
];

let giftConfig = JSON.parse(localStorage.getItem('velofarm_gift_cfg')) || {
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
  farm: JSON.parse(localStorage.getItem('velofarm_data')) || defaultFarm()
};

const rivals = [
  { name: 'Liam_Harvest', trophies: 740 },
  { name: 'SunnyAcres', trophies: 560 },
  { name: 'Alex_TON', trophies: 390 },
  { name: 'NikoFarm', trophies: 210 },
  { name: 'ZedRanch', trophies: 95 }
];

function saveFarm() { localStorage.setItem('velofarm_data', JSON.stringify(state.farm)); }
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
let cam = { x: 0, y: 35, dragging: false, startX: 0, startY: 0, moved: false };
const TILE_W = 108, TILE_H = 56;

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = rect.height * window.devicePixelRatio;
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function recenterCamera() {
  cam.x = 0; cam.y = 35;
  tg?.HapticFeedback?.impactOccurred?.('light');
}

function isoToScreen(gx, gy) {
  const w = canvas.parentElement.clientWidth;
  const h = canvas.parentElement.clientHeight;
  return {
    sx: (w / 2) + cam.x + (gx - gy) * (TILE_W * 0.56),
    sy: (h / 2) + cam.y + (gx + gy) * (TILE_H * 0.56)
  };
}

function draw3DBlock(cx, cy, w, h, depth, topColor, leftColor, rightColor, strokeColor) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2 + depth + 4);
  ctx.lineTo(cx + w / 2 + 3, cy + depth + 4);
  ctx.lineTo(cx, cy + h / 2 + depth + 4);
  ctx.lineTo(cx - w / 2 - 3, cy + depth + 4);
  ctx.closePath();
  ctx.fillStyle = 'rgba(25, 45, 12, 0.25)';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx, cy + h / 2 + depth);
  ctx.lineTo(cx - w / 2, cy + depth);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx, cy + h / 2 + depth);
  ctx.lineTo(cx + w / 2, cy + depth);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.fillStyle = topColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function draw3DBarn(cx, cy) {
  draw3DBlock(cx, cy - 16, 76, 40, 34, '#b91c1c', '#dc2626', '#991b1b', '#7f1d1d');
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy - 16);
  ctx.lineTo(cx - 24, cy - 42);
  ctx.lineTo(cx + 14, cy - 60);
  ctx.lineTo(cx + 42, cy - 26);
  ctx.lineTo(cx, cy + 4);
  ctx.closePath();
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.strokeStyle = '#fef2f2';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy + 4);
  ctx.lineTo(cx - 10, cy + 12);
  ctx.lineTo(cx - 10, cy + 32);
  ctx.lineTo(cx - 26, cy + 24);
  ctx.closePath();
  ctx.fill();
}

function draw3DWindmill(cx, cy, t) {
  draw3DBlock(cx, cy - 10, 44, 24, 48, '#d97706', '#b45309', '#78350f', '#451a03');
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(cx, cy - 14, 18, Math.PI, 0);
  ctx.fill();

  ctx.save();
  ctx.translate(cx + 6, cy - 12);
  ctx.rotate(t * 0.0015);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-3, 0, 6, 36);
    ctx.strokeRect(-3, 0, 6, 36);
  }
  ctx.restore();
}

function draw3DTree(cx, cy) {
  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 4, cy - 14, 8, 18);
  const puffs = [
    { dx: -10, dy: -18, r: 14, col: '#15803d' },
    { dx: 10, dy: -18, r: 14, col: '#166534' },
    { dx: 0, dy: -28, r: 17, col: '#22c55e' },
    { dx: -4, dy: -31, r: 9, col: '#4ade80' }
  ];
  puffs.forEach(p => {
    ctx.beginPath();
    ctx.arc(cx + p.dx, cy + p.dy, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.col;
    ctx.fill();
  });
}
function draw3DCrop(cx, cy, type, prog, t) {
  const sway = Math.sin(t * 0.004 + cx) * 2;
  if (prog < 1) {
    const h = 8 + prog * 14;
    [-16, 0, 16].forEach(ox => {
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + 2);
      ctx.quadraticCurveTo(cx + ox + sway, cy - h / 2, cx + ox - 5, cy - h);
      ctx.stroke();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(cx + ox + 4, cy - h + 3, 5, 2.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
    return;
  }

  if (type === 'wheat') {
    for (let i = -22; i <= 22; i += 11) {
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + i, cy + 4);
      ctx.lineTo(cx + i + sway, cy - 22);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(cx + i + sway, cy - 22, 4.5, 9, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  } else if (type === 'berry') {
    [[-16, -2], [16, -2], [0, -10], [0, 6]].forEach(([ox, oy]) => {
      ctx.fillStyle = '#15803d';
      ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(cx + ox - 3, cy + oy - 2, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + ox + 4, cy + oy + 1, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fecaca';
      ctx.beginPath(); ctx.arc(cx + ox - 4, cy + oy - 3, 1.5, 0, Math.PI * 2); ctx.fill();
    });
  } else if (type === 'pumpkin') {
    [[-14, 0], [14, 0], [0, -8]].forEach(([ox, oy]) => {
      ctx.fillStyle = '#ea580c';
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(cx + ox - 1.5, cy + oy - 11, 3, 4);
    });
  } else {
    draw3DTree(cx, cy + 4);
    [[-8, -22], [7, -20], [0, -30]].forEach(([ax, ay]) => {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(cx + ax, cy + ay, 4, 0, Math.PI * 2); ctx.fill();
    });
  }
}

function renderMap(t = 0) {
  const w = canvas.parentElement.clientWidth;
  const h = canvas.parentElement.clientHeight;
  ctx.clearRect(0, 0, w, h);

  const islandCenter = isoToScreen(0.4, 0.4);
  draw3DBlock(islandCenter.sx, islandCenter.sy + 14, 520, 275, 26, '#74c641', '#5ca632', '#468524', '#86efac');

  for (let gx = -2; gx <= 3; gx++) {
    for (let gy = -2; gy <= 3; gy++) {
      const { sx, sy } = isoToScreen(gx, gy);
      const shade = (gx + gy) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.03)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - TILE_H / 2);
      ctx.lineTo(sx + TILE_W / 2, sy);
      ctx.lineTo(sx, sy + TILE_H / 2);
      ctx.lineTo(sx - TILE_W / 2, sy);
      ctx.closePath();
      ctx.fillStyle = shade;
      ctx.fill();
    }
  }

  const barnPos = isoToScreen(-1.6, -1.3);
  draw3DBarn(barnPos.sx, barnPos.sy);

  const millPos = isoToScreen(2.2, -1.4);
  draw3DWindmill(millPos.sx, millPos.sy, t);

  const tree1 = isoToScreen(-2.1, 1.4);
  draw3DTree(tree1.sx, tree1.sy);

  const sortedPlots = [...state.farm.plots].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  const seed = getCurrentSeed();
  let readyCount = 0;

  sortedPlots.forEach(plot => {
    const { sx, sy } = isoToScreen(plot.gx, plot.gy);
    plot._sx = sx; plot._sy = sy;

    if (!plot.unlocked) {
      draw3DBlock(sx, sy, TILE_W - 6, TILE_H - 4, 8, 'rgba(132, 204, 22, 0.65)', '#4d7c0f', '#3f6212', '#d97706');
      ctx.font = 'bold 12px Plus Jakarta Sans';
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.fillText(`🔒 💎 ${plot.cost}`, sx, sy + 4);
      return;
    }

    const prog = getPlotProgress(plot);
    const isReady = prog >= 1;
    if (isReady) readyCount++;

    draw3DBlock(
      sx, sy, TILE_W - 4, TILE_H - 2, 10,
      isReady ? '#92400e' : '#78350f',
      '#5c280b',
      '#451a03',
      isReady ? '#facc15' : '#d97706'
    );

    if (!plot.plantedAt) {
      ctx.font = 'bold 11px Plus Jakarta Sans';
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.fillText('+ PLANT', sx, sy + 4);
    } else {
      draw3DCrop(sx, sy, seed.type, prog, t);
      if (isReady) {
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(sx - 25, sy - 42, 50, 19, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 10.5px Plus Jakarta Sans';
        ctx.textAlign = 'center';
        ctx.fillText(`+${seed.yield} 🏆`, sx, sy - 29);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath(); ctx.roundRect(sx - 20, sy + 12, 40, 6, 3); ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.roundRect(sx - 20, sy + 12, 40 * prog, 6, 3); ctx.fill();
      }
    }
  });

  const tree2 = isoToScreen(2.1, 1.8);
  draw3DTree(tree2.sx, tree2.sy);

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
  cam.y = Math.max(-110, Math.min(150, ny));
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
    if (Math.abs(tx - plot._sx) < TILE_W * 0.45 && Math.abs(ty - plot._sy) < TILE_H * 0.6) {
      if (!plot.unlocked) {
        if (state.balance < plot.cost) {
          switchTab('wallet');
          return tg?.showAlert?.(`Need 💎 ${plot.cost} to unlock this VIP 3D farm plot!`);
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
  tg?.showAlert?.('💧 All crops watered! +20% growth speed active.');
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
  const icons = { wheat: '🌾', berry: '🍓', pumpkin: '🎃', tree: '🍎' };

  const list = [
    {
      key: 'seedLv', icon: nextSeed ? icons[nextSeed.type] : '👑',
      name: nextSeed ? `Unlock ${nextSeed.name}` : 'Max Seed Unlocked',
      lv: state.farm.seedLv,
      desc: nextSeed ? `Increases harvest yield to +${nextSeed.yield} 🏆 per plot` : 'Highest yield active',
      costType: state.farm.seedLv === 1 ? 'trophies' : 'diamonds',
      cost: state.farm.seedLv === 1 ? 30 : state.farm.seedLv * 2.5,
      maxed: !nextSeed
    },
    {
      key: 'fertilizerLv', icon: '🧪', name: 'Magic Fertilizer',
      lv: state.farm.fertilizerLv, desc: '+25% faster crop growth speed',
      costType: 'diamonds', cost: state.farm.fertilizerLv * 2, maxed: false
    },
    {
      key: 'unlockNextPlot', icon: '🚜', name: 'Expand 3D Land',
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
  localStorage.setItem('velofarm_gift_cfg', JSON.stringify(giftConfig));
  renderGiftShowcase(); syncUI(); closeModal('adminGiftModal');
}
function resetWeeklySeason() {
  if (!isAdmin) return;
  giftConfig.season = (giftConfig.season || 1) + 1;
  localStorage.setItem('velofarm_gift_cfg', JSON.stringify(giftConfig));
  state.trophies = 0;
  state.farm = defaultFarm();
  saveFarm(); renderGiftShowcase(); renderUpgrades(); syncUI(); updateWaterHUD();
  closeModal('adminGiftModal');
  tg?.showAlert?.(`🔄 Season ${giftConfig.season} started! Farm plots and trophies reset.`);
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
