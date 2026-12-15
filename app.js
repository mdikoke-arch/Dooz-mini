const ADMIN_TELEGRAM_ID = 8359766039;
const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#090d16');
  tg.setBackgroundColor('#090d16');
}

const currentTgUser = tg?.initDataUnsafe?.user;
const isAdmin = (currentTgUser && Number(currentTgUser.id) === ADMIN_TELEGRAM_ID) || window.location.search.includes('admin=1');
if (isAdmin) document.getElementById('adminEditGiftBtn').classList.remove('hidden');

let giftConfig = JSON.parse(localStorage.getItem('velomine_gift_cfg')) || {
  season: 1,
  title: 'Plush Pepe NFT Gift',
  emoji: '🐸',
  imageUrl: '',
  minTrophies: 1000,
  endTime: Date.now() + (7 * 24 * 60 * 60 * 1000)
};

const defaultMiner = () => ({
  gpuLv: 1,
  tankLv: 1,
  coolLv: 1,
  tapLv: 1,
  lastClaim: Date.now(),
  fuelStart: Date.now(),
  tapBonus: 0
});

const state = {
  balance: 0.00,
  trophies: 0,
  userName: currentTgUser?.first_name || 'You',
  miner: JSON.parse(localStorage.getItem('velomine_miner')) || defaultMiner()
};

const rivals = [
  { name: 'Liam_TON', trophies: 720 },
  { name: 'CryptoViper', trophies: 540 },
  { name: 'Alex_TON', trophies: 380 },
  { name: 'Niko99', trophies: 210 },
  { name: 'ZedMiner', trophies: 95 }
];

function getFuelPercent() {
  const elapsedHours = Math.max(0, (Date.now() - state.miner.fuelStart) / 3600000);
  return Math.max(0, Math.round(100 - (elapsedHours / 24) * 100)); // Lasts 24h
}

function refuelRig() {
  state.miner.fuelStart = Date.now();
  saveMiner();
  updateMinerLoop();
  tg?.HapticFeedback?.notificationOccurred?.('success');
  tg?.showAlert?.('⛽ Rig refueled to 100% for the next 24 hours!');
}

function getMiningStats() {
  const fuelPct = getFuelPercent();
  const efficiency = fuelPct > 0 ? 1 : 0.25; // Drops to 25% speed if out of fuel
  const baseRate = 6 + (state.miner.gpuLv - 1) * 9;
  const mult = 1 + (state.miner.coolLv - 1) * 0.25;
  const ratePerHour = Math.max(1, Math.round(baseRate * mult * efficiency));
  const maxHours = 2 + (state.miner.tankLv - 1) * 2;
  const maxCapacity = ratePerHour * maxHours;
  const elapsedHours = Math.max(0, (Date.now() - state.miner.lastClaim) / 3600000);
  const mined = Math.min(maxCapacity, elapsedHours * ratePerHour + state.miner.tapBonus);
  const tapPower = +(0.05 * state.miner.tapLv).toFixed(2);
  return { ratePerHour, maxHours, maxCapacity, mined, fuelPct, tapPower };
}

function updateMinerLoop() {
  const m = getMiningStats();
  document.getElementById('mineRateDisplay').textContent = `+${m.ratePerHour} 🏆/hr`;
  document.getElementById('minedPendingText').textContent = `${m.mined.toFixed(2)} 🏆`;
  document.getElementById('tapPowerText').textContent = `TAP (+${m.tapPower} 🏆)`;
  document.getElementById('tankCapText').textContent = `${m.maxHours}h`;

  const fuelBtn = document.getElementById('fuelBtn');
  document.getElementById('fuelPercent').textContent = `${m.fuelPct}%`;
  fuelBtn.classList.toggle('low-fuel', m.fuelPct < 25);

  const pct = Math.min(100, Math.round((m.mined / m.maxCapacity) * 100));
  document.getElementById('tankPercentText').textContent = `${pct}%`;
  document.getElementById('tankBarFill').style.width = `${pct}%`;
}
setInterval(updateMinerLoop, 1000);

function tapBoostMiner() {
  const m = getMiningStats();
  if (m.mined < m.maxCapacity) {
    state.miner.tapBonus += m.tapPower;
    saveMiner();
    updateMinerLoop();
    tg?.HapticFeedback?.impactOccurred?.('light');
  }
}

function claimMinedTrophies() {
  const m = getMiningStats();
  const whole = Math.floor(m.mined);
  if (whole < 1) {
    tg?.showAlert?.('Mine at least 1.00 🏆 before claiming!');
    return;
  }
  state.trophies += whole;
  state.miner.lastClaim = Date.now();
  state.miner.tapBonus = 0;
  saveMiner();
  syncUI();
  updateMinerLoop();
  tg?.HapticFeedback?.notificationOccurred?.('success');
}

function renderUpgrades() {
  const items = [
    {
      key: 'gpuLv', icon: '⚡', name: 'GPU Hashrate',
      lv: state.miner.gpuLv, desc: 'Increases 🏆 mined per hour',
      costType: state.miner.gpuLv === 1 ? 'trophies' : 'diamonds',
      cost: state.miner.gpuLv === 1 ? 20 : state.miner.gpuLv * 2
    },
    {
      key: 'tankLv', icon: '🔋', name: 'Quantum Tank',
      lv: state.miner.tankLv, desc: '+2h offline storage capacity',
      costType: 'diamonds', cost: state.miner.tankLv * 1.5
    },
    {
      key: 'coolLv', icon: '❄️', name: 'Cryo Cooling',
      lv: state.miner.coolLv, desc: '+25% total mining multiplier',
      costType: 'diamonds', cost: state.miner.coolLv * 3
    },
    {
      key: 'tapLv', icon: '🚀', name: 'Overclock Chip',
      lv: state.miner.tapLv, desc: '+0.05 🏆 bonus per manual tap',
      costType: 'diamonds', cost: state.miner.tapLv * 1
    }
  ];

  document.getElementById('upgradesList').innerHTML = items.map(u => {
    const label = u.costType === 'trophies' ? `${u.cost} 🏆` : `💎 ${u.cost}`;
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
        <button class="${cls}" onclick="buyUpgrade('${u.key}', '${u.costType}', ${u.cost})">${label}</button>
      </div>`;
  }).join('');
}

function buyUpgrade(key, costType, cost) {
  if (costType === 'trophies') {
    if (state.trophies < cost) return tg?.showAlert?.(`Need ${cost} 🏆 to unlock Lv.2!`);
    state.trophies -= cost;
  } else {
    if (state.balance < cost) {
      switchTab('wallet');
      return tg?.showAlert?.(`Need 💎 ${cost} to upgrade your Mining Rig!`);
    }
    state.balance -= cost;
  }
  state.miner[key]++;
  saveMiner();
  syncUI();
  renderUpgrades();
  updateMinerLoop();
  tg?.HapticFeedback?.notificationOccurred?.('success');
}

function saveMiner() {
  localStorage.setItem('velomine_miner', JSON.stringify(state.miner));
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
  document.getElementById('cdDays').textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
  document.getElementById('cdHours').textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
  document.getElementById('cdMins').textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
  document.getElementById('cdSecs').textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
}
setInterval(updateCountdown, 1000);
renderGiftShowcase();
updateCountdown();

// Admin Modal Controls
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
  localStorage.setItem('velomine_gift_cfg', JSON.stringify(giftConfig));
  renderGiftShowcase(); syncUI(); closeModal('adminGiftModal');
}

function resetWeeklySeason() {
  if (!isAdmin) return;
  giftConfig.season = (giftConfig.season || 1) + 1;
  localStorage.setItem('velomine_gift_cfg', JSON.stringify(giftConfig));
  state.trophies = 0;
  state.miner = defaultMiner();
  saveMiner();
  renderGiftShowcase(); renderUpgrades(); syncUI(); updateMinerLoop();
  closeModal('adminGiftModal');
  tg?.showAlert?.(`🔄 Season ${giftConfig.season} started! All rigs and trophies reset to Level 1.`);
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
  ['mineView', 'rigView', 'ranksView', 'walletView'].forEach(id => document.getElementById(id).classList.add('hidden'));
  ['nav-mine', 'nav-rig', 'nav-ranks', 'nav-wallet'].forEach(id => document.getElementById(id).classList.remove('active'));
  document.getElementById(`${tab}View`).classList.remove('hidden');
  document.getElementById(`nav-${tab}`).classList.add('active');
  if (tab === 'rig') renderUpgrades();
  if (tab === 'ranks') syncUI();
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
updateMinerLoop();
