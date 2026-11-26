import { chooseAiMove } from "./ai.js";
import {
  COLORS,
  PIECE_CHARS,
  applyMoveToBoard,
  createInitialBoard,
  formatMove,
  getGameStatus,
  getLegalMoves,
  opposite,
} from "./xiangqi.js";

const boardElement = document.querySelector("#board");
const piecesLayer = document.querySelector("#pieces-layer");
const movesLayer = document.querySelector("#moves-layer");
const lastMoveLayer = document.querySelector("#last-move-layer");
const turnDot = document.querySelector("#turn-dot");
const turnKicker = document.querySelector("#turn-kicker");
const turnText = document.querySelector("#turn-text");
const statusCard = document.querySelector("#status-card");
const statusEmblem = document.querySelector("#status-emblem");
const statusMessage = document.querySelector("#status-message");
const statusDetail = document.querySelector("#status-detail");
const historyList = document.querySelector("#history-list");
const moveCount = document.querySelector("#move-count");
const undoButton = document.querySelector("#undo-button");
const flipButton = document.querySelector("#flip-button");
const newGameButton = document.querySelector("#new-game-button");
const modeNote = document.querySelector("#mode-note");
const blackPlayerLabel = document.querySelector("#black-player-label");
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const toast = document.querySelector("#toast");

const COLOR_LABELS = {
  [COLORS.RED]: "红方",
  [COLORS.BLACK]: "黑方",
};

const state = {
  board: createInitialBoard(),
  turn: COLORS.RED,
  selected: null,
  legalMoves: [],
  history: [],
  lastMove: null,
  flipped: false,
  mode: "local",
  status: null,
  aiThinking: false,
  aiToken: 0,
};

let toastTimer = null;

function readSavedMode() {
  try {
    const mode = localStorage.getItem("xiangqi-mode");
    return mode === "ai" ? "ai" : "local";
  } catch {
    return "local";
  }
}

function saveMode(mode) {
  try {
    localStorage.setItem("xiangqi-mode", mode);
  } catch {
    // The game remains fully usable when storage is unavailable.
  }
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("visible");
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("visible");
  }, 1800);
}

function isHumanTurn() {
  return state.mode === "local" || state.turn === COLORS.RED;
}

function displayCoordinates(x, y) {
  return state.flipped
    ? { displayX: 8 - x, displayY: 9 - y }
    : { displayX: x, displayY: y };
}

function logicalCoordinates(displayX, displayY) {
  return state.flipped
    ? { x: 8 - displayX, y: 9 - displayY }
    : { x: displayX, y: displayY };
}

function positionStyle(x, y) {
  const { displayX, displayY } = displayCoordinates(x, y);
  return {
    left: `${((displayX + 0.5) / 9) * 100}%`,
    top: `${((displayY + 0.5) / 10) * 100}%`,
  };
}

function canInteract() {
  return !state.status?.over && !state.aiThinking && isHumanTurn();
}

function selectPiece(x, y) {
  const piece = state.board[y][x];
  if (!piece || piece.color !== state.turn || !isHumanTurn()) return;

  state.selected = { x, y };
  state.legalMoves = getLegalMoves(state.board, x, y);
  renderBoard();
}

function clearSelection() {
  if (!state.selected) return;
  state.selected = null;
  state.legalMoves = [];
  renderBoard();
}

function handleCell(x, y) {
  if (!canInteract()) {
    if (!state.status?.over && state.aiThinking) {
      showToast("电脑正在思考");
    }
    return;
  }

  const targetMove = state.legalMoves.find(
    (move) => move.x === x && move.y === y,
  );
  if (state.selected && targetMove) {
    commitMove(targetMove);
    return;
  }

  const piece = state.board[y][x];
  if (piece?.color === state.turn) {
    if (
      state.selected?.x === x &&
      state.selected?.y === y
    ) {
      clearSelection();
    } else {
      selectPiece(x, y);
    }
    return;
  }

  if (piece) {
    showToast(`现在是${COLOR_LABELS[state.turn]}行棋`);
  }
  clearSelection();
}

function commitMove(move) {
  if (!move) return;

  const boardBefore = state.board.map((row) =>
    row.map((piece) => (piece ? { ...piece } : null)),
  );
  const notation = formatMove(move, boardBefore);
  const result = applyMoveToBoard(
    state.board,
    move.fromX,
    move.fromY,
    move.x,
    move.y,
  );
  const turnBefore = state.turn;

  state.history.push({
    boardBefore,
    turnBefore,
    move: { ...move },
    notation,
    piece: result.piece ? { ...result.piece } : null,
    captured: result.captured ? { ...result.captured } : null,
    lastMoveBefore: state.lastMove,
  });

  state.board = result.board;
  state.turn = opposite(state.turn);
  state.selected = null;
  state.legalMoves = [];
  state.lastMove = {
    fromX: move.fromX,
    fromY: move.fromY,
    x: move.x,
    y: move.y,
  };
  state.status = getGameStatus(state.board, state.turn);

  render();

  if (result.captured) {
    showToast(`吃掉${COLOR_LABELS[result.captured.color]}${PIECE_CHARS[result.captured.color][result.captured.type]}`);
  }

  if (state.status.over) {
    scheduleGameOverToast();
  } else {
    scheduleAiMove();
  }
}

function scheduleGameOverToast() {
  const winner = state.status.winner
    ? COLOR_LABELS[state.status.winner]
    : "";
  window.setTimeout(() => showToast(`${winner}获胜`), 250);
}

function scheduleAiMove() {
  if (
    state.mode !== "ai" ||
    state.turn !== COLORS.BLACK ||
    state.status.over
  ) {
    return;
  }

  state.aiThinking = true;
  const token = ++state.aiToken;
  render();

  window.setTimeout(() => {
    if (
      token !== state.aiToken ||
      state.mode !== "ai" ||
      state.turn !== COLORS.BLACK ||
      state.status.over
    ) {
      return;
    }

    const move = chooseAiMove(state.board, COLORS.BLACK, 2);
    state.aiThinking = false;

    if (!move) {
      state.status = getGameStatus(state.board, state.turn);
      render();
      return;
    }

    commitMove(move);
  }, 320);
}

function startNewGame({ notify = true } = {}) {
  state.aiToken += 1;
  state.board = createInitialBoard();
  state.turn = COLORS.RED;
  state.selected = null;
  state.legalMoves = [];
  state.history = [];
  state.lastMove = null;
  state.aiThinking = false;
  state.status = getGameStatus(state.board, state.turn);

  render();
  if (notify) showToast("已开始新棋局");
}

function undoMove() {
  if (!state.history.length || state.aiThinking) return;

  const steps = state.mode === "ai" ? Math.min(2, state.history.length) : 1;
  let entry = null;
  for (let i = 0; i < steps; i += 1) {
    entry = state.history.pop();
  }

  state.aiToken += 1;
  state.board = entry.boardBefore;
  state.turn = entry.turnBefore;
  state.lastMove = entry.lastMoveBefore;
  state.selected = null;
  state.legalMoves = [];
  state.aiThinking = false;
  state.status = getGameStatus(state.board, state.turn);

  render();
  showToast("已悔棋");
}

function setMode(mode) {
  if (mode === state.mode) return;
  state.mode = mode;
  saveMode(mode);
  startNewGame({ notify: false });
  showToast(mode === "ai" ? "已切换为人机对战" : "已切换为双人对弈");
}

function describePiece(piece, x, y) {
  if (!piece) return "空位";
  return `${COLOR_LABELS[piece.color]}${PIECE_CHARS[piece.color][piece.type]}，第${x + 1}列第${y + 1}行`;
}

function renderBoard() {
  boardElement.setAttribute(
    "aria-label",
    `中国象棋棋盘，轮到${COLOR_LABELS[state.turn]}。点击棋子选中，再点击目标位置走棋`,
  );

  piecesLayer.replaceChildren();
  movesLayer.replaceChildren();
  lastMoveLayer.replaceChildren();

  if (state.lastMove) {
    const points = [
      { x: state.lastMove.fromX, y: state.lastMove.fromY },
      { x: state.lastMove.x, y: state.lastMove.y },
    ];
    for (const point of points) {
      const marker = document.createElement("span");
      marker.className = "last-move-marker";
      Object.assign(marker.style, positionStyle(point.x, point.y));
      lastMoveLayer.append(marker);
    }
  }

  for (const move of state.legalMoves) {
    if (state.board[move.y][move.x]) continue;
    const dot = document.createElement("span");
    dot.className = "move-dot";
    Object.assign(dot.style, positionStyle(move.x, move.y));
    movesLayer.append(dot);
  }

  for (let y = 0; y < 10; y += 1) {
    for (let x = 0; x < 9; x += 1) {
      const piece = state.board[y][x];
      if (!piece) continue;

      const button = document.createElement("button");
      button.type = "button";
      button.className = `piece ${piece.color}`;
      button.textContent = PIECE_CHARS[piece.color][piece.type];
      button.setAttribute("aria-label", describePiece(piece, x, y));
      Object.assign(button.style, positionStyle(x, y));

      if (state.selected?.x === x && state.selected?.y === y) {
        button.classList.add("selected");
      }
      if (
        state.selected &&
        state.legalMoves.some((move) => move.x === x && move.y === y)
      ) {
        button.classList.add("capture-target");
      }

      const isCaptureTarget = state.legalMoves.some(
        (move) => move.x === x && move.y === y,
      );
      const isInteractive =
        canInteract() && (piece.color === state.turn || isCaptureTarget);
      button.tabIndex = isInteractive ? 0 : -1;
      button.setAttribute("aria-disabled", String(!isInteractive));
      if (!isInteractive) button.classList.add("disabled");

      button.addEventListener("click", (event) => {
        event.stopPropagation();
        handleCell(x, y);
      });
      piecesLayer.append(button);
    }
  }
}

function renderTurn() {
  turnDot.classList.toggle("red", state.turn === COLORS.RED);
  turnDot.classList.toggle("black", state.turn === COLORS.BLACK);
  turnDot.classList.toggle("thinking", state.aiThinking);

  if (state.status.over) {
    turnKicker.textContent = "本局结束";
    turnText.textContent = `${COLOR_LABELS[state.status.winner]}胜`;
    return;
  }

  if (state.aiThinking) {
    turnKicker.textContent = "电脑棋手";
    turnText.textContent = "正在思考";
    return;
  }

  turnKicker.textContent = `轮到${COLOR_LABELS[state.turn]}`;
  turnText.textContent = state.status.inCheck ? "请应将" : "请走子";
}

function renderStatus() {
  statusCard.classList.toggle(
    "check",
    !state.status.over && state.status.inCheck,
  );
  statusCard.classList.toggle("win", state.status.over);
  statusCard.classList.toggle("thinking", state.aiThinking);

  if (state.status.over) {
    statusEmblem.textContent =
      state.status.winner === COLORS.RED ? "红" : "黑";
    statusMessage.textContent = `${COLOR_LABELS[state.status.winner]}获胜`;

    const reasons = {
      checkmate: "对方无子可应，将死。",
      stalemate: "对方无合法着法，困毙判负。",
      capture: "将帅被擒，棋局终了。",
    };
    statusDetail.textContent = reasons[state.status.reason] ?? "棋局终了。";
    return;
  }

  statusEmblem.textContent =
    state.turn === COLORS.RED ? "红" : "黑";

  if (state.aiThinking) {
    statusMessage.textContent = "电脑正在推演";
    statusDetail.textContent = "稍候，棋手正在寻找应对。";
    return;
  }

  if (state.status.inCheck) {
    statusMessage.textContent = `${COLOR_LABELS[state.turn]}被将军`;
    statusDetail.textContent = "必须解除将军，将帅不可照面。";
    return;
  }

  statusMessage.textContent = `${COLOR_LABELS[state.turn]}行棋`;
  statusDetail.textContent =
    state.history.length === 0
      ? "落子无悔，静观棋势。"
      : state.turn === COLORS.RED
        ? "黑方已落子，请你应对。"
        : "红方已落子，黑方请走。";
}

function renderHistory() {
  historyList.replaceChildren();
  moveCount.textContent = `${state.history.length} 手`;

  if (state.history.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-history";

    const mark = document.createElement("span");
    mark.className = "empty-history-mark";
    mark.textContent = "谱";

    const title = document.createElement("p");
    title.textContent = "棋局尚未开始";

    const hint = document.createElement("small");
    hint.textContent = "走出第一步，棋谱将在此记录";

    empty.append(mark, title, hint);
    historyList.append(empty);
    return;
  }

  const rows = Math.ceil(state.history.length / 2);
  for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
    const row = document.createElement("div");
    row.className = "history-row";

    const index = document.createElement("span");
    index.className = "history-index";
    index.textContent = String(rowIndex + 1).padStart(2, "0");

    const redEntry = state.history[rowIndex * 2];
    const blackEntry = state.history[rowIndex * 2 + 1];
    const redMove = document.createElement("span");
    const blackMove = document.createElement("span");
    redMove.className = "history-move red-move";
    blackMove.className = "history-move";
    redMove.textContent = redEntry?.notation ?? "—";
    blackMove.textContent = blackEntry?.notation ?? "—";
    if (!blackEntry) blackMove.classList.add("empty");

    row.append(index, redMove, blackMove);
    historyList.append(row);
  }

  requestAnimationFrame(() => {
    historyList.scrollTop = historyList.scrollHeight;
  });
}

function renderControls() {
  modeNote.textContent =
    state.mode === "ai" ? "你执红方 · 电脑执黑" : "同屏双人";
  blackPlayerLabel.textContent =
    state.mode === "ai" ? "电脑棋手" : "玩家二";

  modeButtons.forEach((button) => {
    const active = button.dataset.mode === state.mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  undoButton.disabled =
    state.history.length === 0 || state.aiThinking;
}

function render() {
  renderBoard();
  renderTurn();
  renderStatus();
  renderHistory();
  renderControls();
}

function boardCoordinatesFromPointer(event) {
  const rect = boardElement.getBoundingClientRect();
  const displayX = Math.round(
    ((event.clientX - rect.left) / rect.width) * 9 - 0.5,
  );
  const displayY = Math.round(
    ((event.clientY - rect.top) / rect.height) * 10 - 0.5,
  );

  if (
    displayX < 0 ||
    displayX > 8 ||
    displayY < 0 ||
    displayY > 9
  ) {
    return null;
  }
  return logicalCoordinates(displayX, displayY);
}

boardElement.addEventListener("click", (event) => {
  const coordinates = boardCoordinatesFromPointer(event);
  if (!coordinates) return;
  handleCell(coordinates.x, coordinates.y);
});

boardElement.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    clearSelection();
  }
});

flipButton.addEventListener("click", () => {
  state.flipped = !state.flipped;
  renderBoard();
  showToast(state.flipped ? "棋盘已翻转" : "棋盘已复位");
});

newGameButton.addEventListener("click", () => {
  startNewGame();
});

undoButton.addEventListener("click", undoMove);

modeButtons.forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

state.mode = readSavedMode();
state.status = getGameStatus(state.board, state.turn);
render();
