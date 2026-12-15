const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#0a0e17');
  tg.setBackgroundColor('#0a0e17');
}

const state = {
  balance: 0.00,
  selectedStake: 0,
  rows: 6,
  cols: 7,
  board: [],
  currentPlayer: 1,
  gameOver: false,
  userName: tg?.initDataUnsafe?.user?.first_name || 'You'
};

document.getElementById('p1Name').textContent = state.userName;
document.getElementById('balanceAmount').textContent = state.balance.toFixed(2);

function openGameSetup(gameId) {
  if (gameId !== 'connect4') return;
  document.getElementById('setupModal').classList.remove('hidden');
}

function closeSetupModal() {
  document.getElementById('setupModal').classList.add('hidden');
}

function selectStake(btn, amount) {
  document.querySelectorAll('.stake-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.selectedStake = amount;
}

function startMatch() {
  if (state.selectedStake > state.balance) {
    if (tg?.showAlert) tg.showAlert('Insufficient diamond balance. Try Free Practice mode or top up!');
    else alert('Insufficient diamond balance. Try Free Practice mode!');
    return;
  }
  closeSetupModal();
  document.getElementById('lobbyView').classList.add('hidden');
  document.getElementById('gameView').classList.remove('hidden');
  initConnect4();
}

function leaveMatch() {
  document.getElementById('gameView').classList.add('hidden');
  document.getElementById('lobbyView').classList.remove('hidden');
}

function backToLobby() {
  document.getElementById('resultModal').classList.add('hidden');
  leaveMatch();
}

function initConnect4() {
  state.board = Array.from({ length: state.rows }, () => Array(state.cols).fill(0));
  state.currentPlayer = 1;
  state.gameOver = false;
  const opponents = ['Alex_TON', 'CryptoKing', 'Liam_PvP', 'Noah99', 'ZedMaster'];
  document.getElementById('p2Name').textContent = opponents[Math.floor(Math.random() * opponents.length)];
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
        setTimeout(() => showResult(player === 1), 350);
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
  for (let c = 0; c < state.cols; c++) {
    if (state.board[0][c] === 0) validCols.push(c);
  }
  if (validCols.length === 0) return;
  let chosenCol = findBestMove(2) ?? findBestMove(1) ?? validCols[Math.floor(Math.random() * validCols.length)];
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
    for (let step = 1; step < 4; step++) {
      const nr = r + dr * step, nc = c + dc * step;
      if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols && state.board[nr][nc] === p) count++;
      else break;
    }
    for (let step = 1; step < 4; step++) {
      const nr = r - dr * step, nc = c - dc * step;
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
    p1.classList.add('active-turn');
    p2.classList.remove('active-turn');
    badge.textContent = 'YOUR TURN';
  } else {
    p2.classList.add('active-turn');
    p1.classList.remove('active-turn');
    badge.textContent = 'OPPONENT...';
  }
}

function showResult(isWin) {
  const modal = document.getElementById('resultModal');
  document.getElementById('resultIcon').textContent = isWin ? '🏆' : '💔';
  document.getElementById('resultTitle').textContent = isWin ? 'Victory!' : 'Defeat';
  document.getElementById('resultDesc').textContent = isWin ? 'Great strategy! You aligned 4 discs first.' : 'Your opponent aligned 4 discs first.';
  modal.classList.remove('hidden');
  tg?.HapticFeedback?.notificationOccurred(isWin ? 'success' : 'error');
}

function showDraw() {
  const modal = document.getElementById('resultModal');
  document.getElementById('resultIcon').textContent = '🤝';
  document.getElementById('resultTitle').textContent = 'Draw Match';
  document.getElementById('resultDesc').textContent = 'The board is full. No winner this round.';
  modal.classList.remove('hidden');
}
