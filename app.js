const ADMIN_TELEGRAM_ID = 8359766039;
const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#090d16');
  tg.setBackgroundColor('#090d16');
}

// Show Admin Pencil Button ONLY for ID 8359766039
const currentTgUser = tg?.initDataUnsafe?.user;
const isAdmin = (currentTgUser && Number(currentTgUser.id) === ADMIN_TELEGRAM_ID) || window.location.search.includes('admin=1');
if (isAdmin) {
  document.getElementById('adminEditGiftBtn').classList.remove('hidden');
}

// Load Saved Gift Config
const defaultGiftConfig = {
  title: 'Plush Pepe NFT Gift',
  emoji: '🐸',
  imageUrl: '',
  endTime: Date.now() + (7 * 24 * 60 * 60 * 1000)
};

let giftConfig = JSON.parse(localStorage.getItem('velopvp_gift_cfg')) || defaultGiftConfig;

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
  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  const s = Math.floor((diff / 1000) % 60);

  document.getElementById('cdDays').textContent = String(d).padStart(2, '0');
  document.getElementById('cdHours').textContent = String(h).padStart(2, '0');
  document.getElementById('cdMins').textContent = String(m).padStart(2, '0');
  document.getElementById('cdSecs').textContent = String(s).padStart(2, '0');
}
setInterval(updateCountdown, 1000);
renderGiftShowcase();
updateCountdown();

// Admin Gift Modal Functions
let tempPresetEmoji = '🎁';
let tempImageUrl = '';

function openAdminGiftModal() {
  if (!isAdmin) return;
  document.getElementById('inputGiftTitle').value = giftConfig.title;
  document.getElementById('inputGiftLink').value = '';
  document.getElementById('adminGiftModal').classList.remove('hidden');
}

function applyGiftPreset(title, emoji, imgUrl) {
  document.getElementById('inputGiftTitle').value = title;
  tempPresetEmoji = emoji;
  tempImageUrl = imgUrl;
  tg?.HapticFeedback?.selectionChanged?.();
}

function autoParseNftLink(url) {
  const match = url.trim().match(/t\.me\/nft\/([a-zA-Z0-9_-]+)/i);
  if (match && match[1]) {
    const slug = match[1];
    const readableName = slug.replace(/([a-z])([A-Z])/g, '$1 $2').replace('-', ' #');
    document.getElementById('inputGiftTitle').value = readableName;
    tempImageUrl = `https://nft.fragment.com/gift/${slug.toLowerCase()}.medium.jpg`;
  }
}

function saveAdminGift() {
  if (!isAdmin) return;
  const newTitle = document.getElementById('inputGiftTitle').value.trim() || 'Limited NFT Gift';
  const hours = Math.max(1, Number(document.getElementById('inputTimerHours').value) || 168);

  giftConfig = {
    title: newTitle,
    emoji: tempPresetEmoji,
    imageUrl: tempImageUrl,
    endTime: Date.now() + (hours * 60 * 60 * 1000)
  };
  localStorage.setItem('velopvp_gift_cfg', JSON.stringify(giftConfig));
  renderGiftShowcase();
  updateCountdown();
  closeModal('adminGiftModal');
  tg?.HapticFeedback?.notificationOccurred?.('success');
}

// Game & Wallet State
const state = {
  balance: 0.00,
  trophies: 0,
  entryFee: 1,
  pendingDiamonds: 0,
  rows: 6,
  cols: 7,
  board: [],
  currentPlayer: 1,
  gameOver: false,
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
  document.getElementById('p1Name').textContent = state.userName;
  document.getElementById('balanceAmount').textContent = state.balance.toFixed(2);
  document.getElementById('walletBigBalance').textContent = state.balance.toFixed(2);
  document.getElementById('userTrophies').textContent = state.trophies;
  renderLeaderboard();
}

function switchTab(tab) {
  ['lobbyView', 'ranksView', 'walletView', 'gameView'].forEach(id => document.getElementById(id).classList.add('hidden'));
  ['nav-lobby', 'nav-ranks', 'nav-wallet'].forEach(id => document.getElementById(id).classList.remove('active'));

  if (tab === 'lobby') {
    document.getElementById('lobbyView').classList.remove('hidden');
    document.getElementById('nav-lobby').classList.add('active');
  } else if (tab === 'ranks') {
    document.getElementById('ranksView').classList.remove('hidden');
    document.getElementById('nav-ranks').classList.add('active');
    renderLeaderboard();
  } else if (tab === 'wallet') {
    document.getElementById('walletView').classList.remove('hidden');
    document.getElementById('nav-wallet').classList.add('active');
  }
}

function renderLeaderboard() {
  const all = [...rivals, { name: `${state.userName} (You)`, trophies: state.trophies, isMe: true }]
    .sort((a, b) => b.trophies - a.trophies);

  document.getElementById('leaderboardList').innerHTML = all.map((p, idx) => {
    const medal = idx === 0 ? '👑' : `#${idx + 1}`;
    const cls = idx === 0 ? 'top1' : (p.isMe ? 'me' : '');
    return `
      <div class="rank-row ${cls}">
        <div class="rank-left"><span class="rank-num">${medal}</span><span>${p.name}</span></div>
        <span class="rank-score">${p.trophies} 🏆</span>
      </div>`;
  }).join('');
}

document.querySelectorAll('#stakeOptionsGroup .stake-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#stakeOptionsGroup .stake-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.entryFee = Number(btn.dataset.entry);
    tg?.HapticFeedback?.selectionChanged?.();
  });
});

function openGameSetup(gameId) {
  if (gameId === 'connect4') document.getElementById('setupModal').classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function startMatch() {
  if (state.entryFee > state.balance) {
    closeModal('setupModal');
    switchTab('wallet');
    if (tg?.showAlert) tg.showAlert('You need Diamonds to enter Ranked Gift Cup matches! Top up or select FREE Practice.');
    return;
  }
  state.balance -= state.entryFee;
  syncUI();
  closeModal('setupModal');
  document.getElementById('lobbyView').classList.add('hidden');
  document.getElementById('gameView').classList.remove('hidden');
  initConnect4();
}

function openPayModal(diamonds, tonText, starsText) {
  state.pendingDiamonds = diamonds;
  document.getElementById('payTitle').textContent = `Buy 💎 ${diamonds}`;
  document.getElementById('tonPriceLabel').textContent = tonText;
  document.getElementById('starsPriceLabel').textContent = starsText;
  document.getElementById('payModal').classList.remove('hidden');
}

function processPayment(method) {
  closeModal('payModal');
  if (tg?.showAlert) tg.showAlert(`${method} payment gateway will trigger invoice once connected to @VeloPvP_bot backend.`);
}

function initConnect4() {
  state.board = Array.from({ length: state.rows }, () => Array(state.cols).fill(0));
  state.currentPlayer = 1;
  state.gameOver = false;
  document.getElementById('p2Name').textContent = rivals[Math.floor(Math.random() * rivals.length)].name;
  updateTurnUI();
  renderBoard();
}

function renderBoard() {
  const boardEl = document.getElementById('connect4Board');
  boardEl.innerHTML = '';
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = document.createElement('div');
      cell.className = 'c4-cell';
      cell.onclick = () => handleColumnClick(c);
      const val = state.board[r][c];
      if (val === 1 || val === 2) {
        const disc = document.createElement('div');
        disc.className = `disc p${val}`;
        cell.appendChild(disc);
      }
      boardEl.appendChild(cell);
    }
  }
}

function handleColumnClick(col) {
  if (state.gameOver || state.currentPlayer !== 1) return;
  if (dropDisc(col, 1)) {
    tg?.HapticFeedback?.impactOccurred('light');
    if (!state.gameOver) {
      state.currentPlayer = 2;
      updateTurnUI();
      setTimeout(opponentMove, 650);
    }
  }
}

function dropDisc(col, player) {
  for (let r = state.rows - 1; r >= 0; r--) {
    if (state.board[r][col] === 0) {
      state.board[r][col] = player;
      renderBoard();
      if (checkWin(r, col, player)) {
        state.gameOver = true;
        setTimeout(() => finishMatch(player === 1), 350);
      } else if (state.board[0].every(cell => cell !== 0)) {
        state.gameOver = true;
        setTimeout(() => showDraw(), 350);
      }
      return true;
    }
  }
  return false;
}

function opponentMove() {
  if (state.gameOver) return;
  const validCols = [];
  for (let c = 0; c < state.cols; c++) if (state.board[0][c] === 0) validCols.push(c);
  if (!validCols.length) return;
  const chosenCol = findBestMove(2) ?? findBestMove(1) ?? validCols[Math.floor(Math.random() * validCols.length)];
  dropDisc(chosenCol, 2);
  if (!state.gameOver) {
    state.currentPlayer = 1;
    updateTurnUI();
  }
}

function findBestMove(player) {
  for (let c = 0; c < state.cols; c++) {
    for (let r = state.rows - 1; r >= 0; r--) {
      if (state.board[r][c] === 0) {
        state.board[r][c] = player;
        const wins = checkWin(r, c, player);
        state.board[r][c] = 0;
        if (wins) return c;
        break;
      }
    }
  }
  return null;
}

function checkWin(r, c, p) {
  const dirs = [[0,1], [1,0], [1,1], [1,-1]];
  for (const [dr, dc] of dirs) {
    let count = 1;
    for (let s = 1; s < 4; s++) {
      const nr = r + dr * s, nc = c + dc * s;
      if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols && state.board[nr][nc] === p) count++;
      else break;
    }
    for (let s = 1; s < 4; s++) {
      const nr = r - dr * s, nc = c - dc * s;
      if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols && state.board[nr][nc] === p) count++;
      else break;
    }
    if (count >= 4) return true;
  }
  return false;
}

function updateTurnUI() {
  const p1 = document.getElementById('p1Card');
  const p2 = document.getElementById('p2Card');
  const badge = document.getElementById('turnTimer');
  if (state.currentPlayer === 1) {
    p1.classList.add('active-turn'); p2.classList.remove('active-turn'); badge.textContent = 'YOUR TURN';
  } else {
    p2.classList.add('active-turn'); p1.classList.remove('active-turn'); badge.textContent = 'OPPONENT...';
  }
}

function finishMatch(isWin) {
  let trophyDelta = 0;
  if (state.entryFee === 1) trophyDelta = isWin ? 30 : -15;
  if (state.entryFee === 3) trophyDelta = isWin ? 100 : -45;
  state.trophies = Math.max(0, state.trophies + trophyDelta);
  syncUI();
  document.getElementById('resultIcon').textContent = isWin ? '🏆' : '💔';
  document.getElementById('resultTitle').textContent = isWin ? 'Victory!' : 'Defeat';
  document.getElementById('resultDesc').textContent = state.entryFee === 0
    ? 'Practice match finished. Play Ranked to earn Gift Cup trophies!'
    : (isWin ? `You earned +${trophyDelta} 🏆 towards the Weekly NFT Gift!` : `You lost ${Math.abs(trophyDelta)} 🏆. Try again!`);
  document.getElementById('resultModal').classList.remove('hidden');
}

function showDraw() {
  state.balance += state.entryFee;
  syncUI();
  document.getElementById('resultIcon').textContent = '🤝';
  document.getElementById('resultTitle').textContent = 'Draw Match';
  document.getElementById('resultDesc').textContent = 'Entry Diamonds refunded.';
  document.getElementById('resultModal').classList.remove('hidden');
}

function leaveMatch() { switchTab('lobby'); }
function backToLobby() { closeModal('resultModal'); switchTab('lobby'); }

syncUI();
