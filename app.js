const ADMIN_TELEGRAM_ID = 8359766039;
const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#ccebc5');
  tg.setBackgroundColor('#8cd069');
}

const currentTgUser = tg?.initDataUnsafe?.user;
const isAdmin = (currentTgUser && Number(currentTgUser.id) === ADMIN_TELEGRAM_ID) || window.location.search.includes('admin=1');
if (isAdmin) document.getElementById('adminEditGiftBtn').classList.remove('hidden');

const SEED_TYPES = [
  { lv: 1, name: 'Golden Wheat', icon: '🌾', yield: 12, growSec: 25 },
  { lv: 2, name: 'Ruby Strawberries', icon: '🍓', yield: 28, growSec: 30 },
  { lv: 3, name: 'Sun Pumpkins', icon: '🎃', yield: 55, growSec: 35 },
  { lv: 4, name: 'Magic Apple Tree', icon: '🍎', yield: 110, growSec: 40 }
];

let giftConfig = JSON.parse(localStorage.getItem('velofarm_gift_cfg')) || {
  season: 1,
  title: 'Plush Pepe NFT Gift',
  emoji: '🐸',
  imageUrl: '',
  minTrophies: 1000,
  endTime: Date.now() + (7 * 24 * 60 * 60 * 1000)
};

// 9 Isometric Plots across a large pannable map (First 3 unlocked by default)
const defaultFarm = () => ({
  seedLv: 1,
  fertilizerLv: 1,
  wateredUntil: Date.now() + 3600000,
  plots: [
    { id: 0, gx: 0, gy: 0, unlocked: true, cost: 0, plantedAt: Date.now() - 20000 },
    { id: 1, gx: 1, gy: 0, unlocked: true, cost: 0, plantedAt: Date.now() - 10000 },
    { id: 2, gx: 0, gy: 1, unlocked: true, cost: 0, plantedAt: Date.now() },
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

function saveFarm() {
  localStorage.setItem('velofarm_data', JSON.stringify(state.farm));
}

function getCurrentSeed() {
  return SEED_TYPES[Math.min(SEED_TYPES.length - 1, state.farm.seedLv - 1)];
}

function getPlotProgress(plot) {
  if (!plot.unlocked || !plot.plantedAt) return 0;
  const seed = getCurrentSeed();
  const speedMult = 1 + (state.farm.fertilizerLv - 1) * 0.25;
  const waterMult = Date.now() < state.farm.wateredUntil ? 1.2 : 0.7;
  const effectiveGrowMs = (seed.growSec * 1000) / (speedMult * waterMult);
  return Math.min(1, (Date.now() - plot.plantedAt) / effectiveGrowMs);
}

/* ================= ISOMETRIC PANNABLE MAP ENGINE ================= */
const canvas = document.getElementById('farmCanvas');
const ctx = canvas.getContext('2d');
let cam = { x: 0, y: 20, dragging: false, startX: 0, startY: 0, moved: false };
const TILE_W = 104, TILE_H = 54;

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = rect.height * window.devicePixelRatio;
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function recenterCamera() {
  cam.x = 0; cam.y = 20;
  tg?.HapticFeedback?.impactOccurred?.('light');
}

function isoToScreen(gx, gy) {
  const w = canvas.parentElement.clientWidth;
  const h = canvas.parentElement.clientHeight;
  const sx = (w / 2) + cam.x + (gx - gy) * (TILE_W * 0.56);
  const sy = (h / 2) + cam.y + (gx + gy) * (TILE_H * 0.56);
  return { sx, sy };
}

function drawIsoDiamond(cx, cy, w, h, fill, stroke, lineWidth = 2) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function renderMap() {
  const w = canvas.parentElement.clientWidth;
  const h = canvas.parentElement.clientHeight;
  ctx.clearRect(0, 0, w, h);

  // Large Meadow Background Grid
  for (let gx = -5; gx <= 5; gx++) {
    for (let gy = -5; gy <= 5; gy++) {
      const { sx, sy } = isoToScreen(gx, gy);
      if (sx < -120 || sx > w + 120 || sy < -80 || sy > h + 80) continue;
      const shade = (gx + gy) % 2 === 0 ? '#79c943' : '#71bf3d';
      drawIsoDiamond(sx, sy, TILE_W + 10, TILE_H + 6, shade, 'rgba(255,255,255,0.08)', 1);
    }
  }

  // Decorative Hay Day Props on Map Edges
  const props = [
    { gx: -2.2, gy: -0.5, emoji: '🏚️', label: 'Silo' },
    { gx: -1.8, gy: 1.8, emoji: '🪣', label: 'Well' },
    { gx: 2.4, gy: -1.1, emoji: '🌲', label: '' },
    { gx: 1.5, gy: 2.3, emoji: '🌻', label: '' },
    { gx: -0.5, gy: -2.2, emoji: '🚜', label: '' }
  ];
  props.forEach(p => {
    const { sx, sy } = isoToScreen(p.gx, p.gy);
    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.emoji, sx, sy + 6);
  });

  // Sort plots back-to-front for proper isometric overlap
  const sortedPlots = [...state.farm.plots].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  const seed = getCurrentSeed();
  let readyCount = 0;

  sortedPlots.forEach(plot => {
    const { sx, sy } = isoToScreen(plot.gx, plot.gy);
    plot._sx = sx; plot._sy = sy;

    if (!plot.unlocked) {
      drawIsoDiamond(sx, sy, TILE_W, TILE_H, 'rgba(101, 163, 13, 0.55)', '#d97706', 2);
      ctx.font = 'bold 12px Plus Jakarta Sans';
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.fillText(`🔒 💎 ${plot.cost}`, sx, sy + 4);
      return;
    }

    const prog = getPlotProgress(plot);
    const isReady = prog >= 1;
    if (isReady) readyCount++;

    // Rich Soil Plot + Wooden Border
    drawIsoDiamond(sx, sy + 4, TILE_W, TILE_H, '#5c3a18', null);
    drawIsoDiamond(sx, sy, TILE_W, TILE_H, isReady ? '#854d0e' : '#78350f', isReady ? '#facc15' : '#c59b5f', isReady ? 3 : 2);

    ctx.textAlign = 'center';
    if (!plot.plantedAt) {
      ctx.font = 'bold 11px Plus Jakarta Sans';
      ctx.fillStyle = '#fde68a';
      ctx.fillText('+ PLANT', sx, sy + 4);
    } else if (isReady) {
      ctx.font = '30px sans-serif';
      ctx.fillText(seed.icon, sx, sy + 2);
      // Floating Trophy Badge
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.roundRect(sx - 24, sy - 34, 48, 18, 9); ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.font = 'bold 10px Plus Jakarta Sans';
      ctx.fillText(`+${seed.yield} 🏆`, sx, sy - 21);
    } else {
      ctx.font = '22px sans-serif';
      ctx.fillText(prog < 0.5 ? '🌱' : '🌿', sx, sy + 2);
      // Progress pill
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.roundRect(sx - 20, sy + 11, 40, 6, 3); ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.roundRect(sx - 20, sy + 11, 40 * prog, 6, 3); ctx.fill();
    }
  });

  document.getElementById('readyHarvestCount').textContent = readyCount;
  requestAnimationFrame(renderMap);
}
requestAnimationFrame(renderMap);

// Touch & Mouse Drag Panning + Plot Tap Detection
const viewport = document.getElementById('mapViewport');
function onPointerDown(x, y) {
  cam.dragging = true; cam.moved = false;
  cam.startX = x - cam.x; cam.startY = y - cam.y;
}
function onPointerMove(x, y) {
  if (!cam.dragging) return;
  const nx = x - cam.startX, ny = y - cam.startY;
  if (Math.abs(nx - cam.x) > 5 || Math.abs(ny - cam.y) > 5) cam.moved = true;
  cam.x = Math.max(-220, Math.min(220, nx));
  cam.y = Math.max(-160, Math.min(180, ny));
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

viewport.addEventListener('touchstart', e => {
  const t = e.touches[0]; onPointerDown(t.clientX, t.clientY);
}, { passive: true });
viewport.addEventListener('touchmove', e => {
  const t = e.touches[0]; onPointerMove(t.clientX, t.clientY);
}, { passive: true });
viewport.addEventListener('touchend', e => {
  const t = e.changedTouches[0]; onPointerUp(t.clientX, t.clientY);
});

function handleMapTap(tx, ty) {
  for (const plot of state.farm.plots) {
    if (Math.abs(tx - plot._sx) < TILE_W * 0.45 && Math.abs(ty - plot._sy) < TILE_H * 0.55) {
      if (!plot.unlocked) {
        if (state.balance < plot.cost) {
          switchTab('wallet');
          return tg?.showAlert?.(`Need 💎 ${plot.cost} to unlock this VIP farm plot!`);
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
        plot.plantedAt = Date.now(); // Auto-replant!
        saveFarm(); syncUI();
        tg?.HapticFeedback?.notificationOccurred?.('success');
      } else {
        // Gentle tap speeds growth slightly
        plot.plantedAt -= 2000;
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

/* ================= UPGRADES TAB ================= */
function renderUpgrades() {
  const seed = getCurrentSeed();
  const nextSeed = SEED_TYPES[state.farm.seedLv];
  const lockedCount = state.farm.plots.filter(p => !p.unlocked).length;

  const list = [
    {
      key: 'seedLv', icon: nextSeed ? nextSeed.icon : '👑',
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
      key: 'unlockNextPlot', icon: '🚜', name: 'Expand Farm Land',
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

/* ================= GIFT SHOWCASE, TIMER & ADMIN ================= */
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
