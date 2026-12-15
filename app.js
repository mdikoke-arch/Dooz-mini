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

let giftConfig = JSON.parse(localStorage.getItem('velopvp_gift_cfg')) || {
  title: 'Plush Pepe NFT Gift',
  emoji: '🐸',
  imageUrl: '',
  endTime: Date.now() + (7 * 24 * 60 * 60 * 1000)
};

function renderGiftShowcase() {
  document.getElementById('giftName').textContent = giftConfig.title;
  const rankNote = document.getElementById('rankPrizeName');
  if (rankNote) rankNote.textContent = giftConfig.title;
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

let tempPresetEmoji = '🎁', tempImageUrl = '';
function openAdminGiftModal() {
  if (!isAdmin) return;
  document.getElementById('inputGiftTitle').value = giftConfig.title;
  document.getElementById('inputGiftLink').value = '';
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
    title: document.getElementById('inputGiftTitle').value.trim() || 'Limited NFT Gift',
    emoji: tempPresetEmoji,
    imageUrl: tempImageUrl,
    endTime: Date.now() + (Math.max(1, Number(document.getElementById('inputTimerHours').value) || 168) * 3600000)
  };
  localStorage.setItem('velopvp_gift_cfg', JSON.stringify(giftConfig));
  renderGiftShowcase(); updateCountdown(); closeModal('adminGiftModal');
}

const state = {
  balance: 0.00,
  trophies: 0,
  entryFee: 1,
  selectedGame: 'connect4',
  rows: 6, cols: 7, board: [], currentPlayer: 1, gameOver: false,
  userName: currentTgUser?.first_name || 'You'
};

const rivals = [
  { name: 'Liam_TON', trophies: 420 },
  { name: 'CryptoViper', trophies: 350 },
  { name: 'Alex_PvP', trophies: 290 },
  { name: 'Niko99', trophies: 180 },
  { name: 'ZedArena', trophies: 90 }
];

function syncUI() {
  document.getElementById('balanceAmount').textContent = state.balance.toFixed(2);
  document.getElementById('walletBigBalance').textContent = state.balance.toFixed(2);
  document.getElementById('userTrophies').textContent = state.trophies;
  renderLeaderboard();
}

function switchTab(tab) {
  ['lobbyView', 'ranksView', 'walletView', 'connect4View', 'towerView', 'penaltyView'].forEach(id => {
    document.getElementById(id).classList.add('hidden');
  });
  ['nav-lobby', 'nav-ranks', 'nav-wallet'].forEach(id => document.getElementById(id).classList.remove('active'));
  if (tab === 'lobby') { document.getElementById('lobbyView').classList.remove('hidden'); document.getElementById('nav-lobby').classList.add('active'); }
  if (tab === 'ranks') { document.getElementById('ranksView').classList.remove('hidden'); document.getElementById('nav-ranks').classList.add('active'); renderLeaderboard(); }
  if (tab === 'wallet') { document.getElementById('walletView').classList.remove('hidden'); document.getElementById('nav-wallet').classList.add('active'); }
}

function renderLeaderboard() {
  const all = [...rivals, { name: `${state.userName} (You)`, trophies: state.trophies, isMe: true }].sort((a, b) => b.trophies - a.trophies);
  document.getElementById('leaderboardList').innerHTML = all.map((p, idx) => `
    <div class="rank-row ${idx === 0 ? 'top1' : (p.isMe ? 'me' : '')}">
      <div class="rank-left"><span>${idx === 0 ? '👑' : '#' + (idx + 1)}</span><span>${p.name}</span></div>
      <span class="rank-score">${p.trophies} 🏆</span>
    </div>`).join('');
}

document.querySelectorAll('#stakeOptionsGroup .stake-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#stakeOptionsGroup .stake-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.entryFee = Number(btn.dataset.entry);
  });
});

function openGameSetup(gameId) {
  state.selectedGame = gameId;
  const titles = { connect4: 'Connect 4 Arena', tower: 'Tower Stack Duel', penalty: 'Penalty Shootout 1v1' };
  document.getElementById('setupModalTitle').textContent = titles[gameId] || 'Arena Match';
  document.getElementById('setupModal').classList.remove('hidden');
}
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function startMatch() {
  if (state.entryFee > state.balance) {
    closeModal('setupModal'); switchTab('wallet');
    tg?.showAlert?.('Not enough Diamonds for Ranked mode! Top up or choose FREE Practice.');
    return;
  }
  state.balance -= state.entryFee;
  syncUI(); closeModal('setupModal');
  document.getElementById('lobbyView').classList.add('hidden');
  const rivalName = rivals[Math.floor(Math.random() * rivals.length)].name;

  if (state.selectedGame === 'connect4') {
    document.getElementById('connect4View').classList.remove('hidden');
    document.getElementById('p1Name').textContent = state.userName;
    document.getElementById('p2Name').textContent = rivalName;
    initConnect4();
  } else if (state.selectedGame === 'tower') {
    document.getElementById('towerView').classList.remove('hidden');
    document.getElementById('tP1Name').textContent = state.userName;
    document.getElementById('tP2Name').textContent = rivalName;
    initTowerGame();
  } else if (state.selectedGame === 'penalty') {
    document.getElementById('penaltyView').classList.remove('hidden');
    document.getElementById('penP1Name').textContent = state.userName;
    document.getElementById('penP2Name').textContent = rivalName;
    initPenaltyGame();
  }
}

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

/* ================= GAME 1: CONNECT 4 ================= */
function initConnect4() {
  state.board = Array.from({ length: 6 }, () => Array(7).fill(0));
  state.currentPlayer = 1; state.gameOver = false;
  updateC4TurnUI(); renderC4Board();
}
function renderC4Board() {
  const el = document.getElementById('connect4Board'); el.innerHTML = '';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
    const cell = document.createElement('div'); cell.className = 'c4-cell';
    cell.onclick = () => {
      if (state.gameOver || state.currentPlayer !== 1) return;
      if (dropC4Disc(c, 1) && !state.gameOver) { state.currentPlayer = 2; updateC4TurnUI(); setTimeout(c4BotMove, 550); }
    };
    if (state.board[r][c]) { const d = document.createElement('div'); d.className = `disc p${state.board[r][c]}`; cell.appendChild(d); }
    el.appendChild(cell);
  }
}
function dropC4Disc(col, p) {
  for (let r = 5; r >= 0; r--) if (!state.board[r][col]) {
    state.board[r][col] = p; renderC4Board();
    if (checkC4Win(r, col, p)) { state.gameOver = true; setTimeout(() => finishMatch(p === 1), 300); }
    else if (state.board[0].every(x => x)) { state.gameOver = true; setTimeout(() => showDraw(), 300); }
    return true;
  }
  return false;
}
function c4BotMove() {
  if (state.gameOver) return;
  const cols = [0,1,2,3,4,5,6].filter(c => !state.board[0][c]);
  if (cols.length) dropC4Disc(cols[Math.floor(Math.random() * cols.length)], 2);
  if (!state.gameOver) { state.currentPlayer = 1; updateC4TurnUI(); }
}
function checkC4Win(r, c, p) {
  for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
    let cnt = 1;
    for (let s = 1; s < 4; s++) if (state.board[r+dr*s]?.[c+dc*s] === p) cnt++; else break;
    for (let s = 1; s < 4; s++) if (state.board[r-dr*s]?.[c-dc*s] === p) cnt++; else break;
    if (cnt >= 4) return true;
  }
  return false;
}
function updateC4TurnUI() {
  document.getElementById('p1Card').classList.toggle('active-turn', state.currentPlayer === 1);
  document.getElementById('p2Card').classList.toggle('active-turn', state.currentPlayer === 2);
  document.getElementById('turnTimer').textContent = state.currentPlayer === 1 ? 'YOUR TURN' : 'OPPONENT...';
}

/* ================= GAME 2: TOWER STACK ================= */
let towerAnimId, towerState = {};
function initTowerGame() {
  cancelAnimationFrame(towerAnimId);
  const targetFloors = 5 + Math.floor(Math.random() * 4); // Rival target 5..8
  towerState = {
    active: true,
    blocks: [{ x: 95, w: 150, y: 330, color: '#38bdf8' }],
    moving: { x: 10, w: 150, y: 302, dir: 1, speed: 3.4 },
    floors: 0,
    target: targetFloors
  };
  document.getElementById('towerYourScore').textContent = `Floor: 0/10`;
  document.getElementById('towerRivalScore').textContent = `Rival: ${targetFloors}/10`;
  loopTower();
}
function loopTower() {
  if (!towerState.active) return;
  const canvas = document.getElementById('towerCanvas');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const m = towerState.moving;
  m.x += m.dir * m.speed;
  if (m.x + m.w > canvas.width - 10 || m.x < 10) m.dir *= -1;

  // Draw stacked blocks
  towerState.blocks.forEach(b => {
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, 24, 6); ctx.fill();
  });
  // Draw moving block
  ctx.fillStyle = '#c084fc';
  ctx.beginPath(); ctx.roundRect(m.x, m.y, m.w, 24, 6); ctx.fill();

  towerAnimId = requestAnimationFrame(loopTower);
}
function dropTowerBlock() {
  if (!towerState.active) return;
  const top = towerState.blocks[towerState.blocks.length - 1];
  const m = towerState.moving;
  const overlapStart = Math.max(top.x, m.x);
  const overlapEnd = Math.min(top.x + top.w, m.x + m.w);
  const overlapW = overlapEnd - overlapStart;

  if (overlapW <= 8) {
    towerState.active = false;
    cancelAnimationFrame(towerAnimId);
    finishMatch(towerState.floors > towerState.target);
    return;
  }

  towerState.floors++;
  const colors = ['#38bdf8', '#818cf8', '#a855f7', '#ec4899', '#22d3ee'];
  towerState.blocks.push({ x: overlapStart, w: overlapW, y: m.y, color: colors[towerState.floors % colors.length] });
  document.getElementById('towerYourScore').textContent = `Floor: ${towerState.floors}/10`;
  tg?.HapticFeedback?.impactOccurred?.('light');

  if (towerState.floors >= 10) {
    towerState.active = false;
    cancelAnimationFrame(towerAnimId);
    finishMatch(true);
    return;
  }

  // Shift tower down if getting high
  if (towerState.blocks.length > 7) towerState.blocks.forEach(b => b.y += 28);
  const newTopY = towerState.blocks[towerState.blocks.length - 1].y - 28;
  towerState.moving = { x: 12, w: overlapW, y: newTopY, dir: 1, speed: Math.min(6.2, 3.4 + towerState.floors * 0.28) };
}

/* ================= GAME 3: PENALTY SHOOTOUT ================= */
let penState = {};
function initPenaltyGame() {
  penState = { round: 1, maxRounds: 3, isShooting: true, youGoals: 0, oppGoals: 0, busy: false };
  updatePenaltyUI('Pick a corner to shoot:');
}
function updatePenaltyUI(msg) {
  document.getElementById('penRoundBadge').textContent = `ROUND ${penState.round}/${penState.maxRounds}`;
  document.getElementById('penYouGoals').textContent = `Goals: ${penState.youGoals}`;
  document.getElementById('penOppGoals').textContent = `Goals: ${penState.oppGoals}`;
  document.getElementById('penRoleText').textContent = penState.isShooting ? '⚽ YOUR TURN TO SHOOT!' : '🧤 YOUR TURN TO SAVE!';
  document.getElementById('penFeedback').textContent = msg;
  document.getElementById('keeperSprite').style.left = '50%';
  document.getElementById('ballSprite').style.cssText = 'bottom: 14px; left: 50%;';
}
function playPenaltyTurn(choice) {
  if (penState.busy) return;
  penState.busy = true;
  const dirs = ['left', 'center', 'right'];
  const aiChoice = dirs[Math.floor(Math.random() * 3)];
  const posMap = { left: '22%', center: '50%', right: '78%' };

  const shootDir = penState.isShooting ? choice : aiChoice;
  const diveDir = penState.isShooting ? aiChoice : choice;

  document.getElementById('keeperSprite').style.left = posMap[diveDir];
  document.getElementById('ballSprite').style.bottom = '115px';
  document.getElementById('ballSprite').style.left = posMap[shootDir];

  const scored = shootDir !== diveDir;
  setTimeout(() => {
    if (penState.isShooting) {
      if (scored) { penState.youGoals++; document.getElementById('penFeedback').textContent = '🔥 GOAL! Great strike!'; }
      else document.getElementById('penFeedback').textContent = '🧤 SAVED by the keeper!';
      penState.isShooting = false;
      setTimeout(() => { penState.busy = false; updatePenaltyUI('Predict rival shot & dive:'); }, 900);
    } else {
      if (scored) { penState.oppGoals++; document.getElementById('penFeedback').textContent = '⚽ Rival scored!'; }
      else document.getElementById('penFeedback').textContent = '🔥 WHAT A SAVE!';

      if (penState.round >= penState.maxRounds) {
        setTimeout(() => {
          if (penState.youGoals === penState.oppGoals) showDraw();
          else finishMatch(penState.youGoals > penState.oppGoals);
        }, 800);
      } else {
        penState.round++;
        penState.isShooting = true;
        setTimeout(() => { penState.busy = false; updatePenaltyUI('Pick a corner to shoot:'); }, 900);
      }
    }
    document.getElementById('penYouGoals').textContent = `Goals: ${penState.youGoals}`;
    document.getElementById('penOppGoals').textContent = `Goals: ${penState.oppGoals}`;
  }, 420);
}

/* ================= COMMON MATCH FINISH ================= */
function finishMatch(isWin) {
  cancelAnimationFrame(towerAnimId);
  let trophyDelta = 0;
  if (state.entryFee === 1) trophyDelta = isWin ? 30 : -15;
  if (state.entryFee === 3) trophyDelta = isWin ? 100 : -45;
  state.trophies = Math.max(0, state.trophies + trophyDelta);
  syncUI();
  document.getElementById('resultIcon').textContent = isWin ? '🏆' : '💔';
  document.getElementById('resultTitle').textContent = isWin ? 'Victory!' : 'Defeat';
  document.getElementById('resultDesc').textContent = state.entryFee === 0
    ? 'Practice finished. Play Ranked to earn Gift Cup trophies!'
    : (isWin ? `You earned +${trophyDelta} 🏆 towards the Weekly NFT Gift!` : `You lost ${Math.abs(trophyDelta)} 🏆. Try again!`);
  document.getElementById('resultModal').classList.remove('hidden');
}

function showDraw() {
  cancelAnimationFrame(towerAnimId);
  state.balance += state.entryFee;
  syncUI();
  document.getElementById('resultIcon').textContent = '🤝';
  document.getElementById('resultTitle').textContent = 'Draw Match';
  document.getElementById('resultDesc').textContent = 'Entry Diamonds refunded.';
  document.getElementById('resultModal').classList.remove('hidden');
}

function leaveMatch() { cancelAnimationFrame(towerAnimId); switchTab('lobby'); }
function backToLobby() { closeModal('resultModal'); switchTab('lobby'); }

syncUI();
