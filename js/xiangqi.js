export const COLORS = Object.freeze({
  RED: "red",
  BLACK: "black",
});

export const TYPES = Object.freeze({
  GENERAL: "general",
  ADVISOR: "advisor",
  ELEPHANT: "elephant",
  HORSE: "horse",
  ROOK: "rook",
  CANNON: "cannon",
  PAWN: "pawn",
});

export const PIECE_CHARS = Object.freeze({
  red: {
    general: "帅",
    advisor: "仕",
    elephant: "相",
    horse: "马",
    rook: "车",
    cannon: "炮",
    pawn: "兵",
  },
  black: {
    general: "将",
    advisor: "士",
    elephant: "象",
    horse: "马",
    rook: "车",
    cannon: "炮",
    pawn: "卒",
  },
});

export const PIECE_NAMES = Object.freeze({
  red: {
    general: "帅",
    advisor: "仕",
    elephant: "相",
    horse: "马",
    rook: "车",
    cannon: "炮",
    pawn: "兵",
  },
  black: {
    general: "将",
    advisor: "士",
    elephant: "象",
    horse: "马",
    rook: "车",
    cannon: "炮",
    pawn: "卒",
  },
});

const CHINESE_NUMERALS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

export function opposite(color) {
  return color === COLORS.RED ? COLORS.BLACK : COLORS.RED;
}

export function insideBoard(x, y) {
  return x >= 0 && x < 9 && y >= 0 && y < 10;
}

export function createPiece(type, color) {
  return { type, color };
}

export function createInitialBoard() {
  const board = Array.from({ length: 10 }, () => Array(9).fill(null));
  const backRank = [
    TYPES.ROOK,
    TYPES.HORSE,
    TYPES.ELEPHANT,
    TYPES.ADVISOR,
    TYPES.GENERAL,
    TYPES.ADVISOR,
    TYPES.ELEPHANT,
    TYPES.HORSE,
    TYPES.ROOK,
  ];

  backRank.forEach((type, x) => {
    board[0][x] = createPiece(type, COLORS.BLACK);
    board[9][x] = createPiece(type, COLORS.RED);
  });

  board[2][1] = createPiece(TYPES.CANNON, COLORS.BLACK);
  board[2][7] = createPiece(TYPES.CANNON, COLORS.BLACK);
  board[7][1] = createPiece(TYPES.CANNON, COLORS.RED);
  board[7][7] = createPiece(TYPES.CANNON, COLORS.RED);

  for (let x = 0; x < 9; x += 2) {
    board[3][x] = createPiece(TYPES.PAWN, COLORS.BLACK);
    board[6][x] = createPiece(TYPES.PAWN, COLORS.RED);
  }

  return board;
}

export function cloneBoard(board) {
  return board.map((row) => row.map((piece) => (piece ? { ...piece } : null)));
}

export function isPalace(x, y, color) {
  if (x < 3 || x > 5) return false;
  return color === COLORS.RED ? y >= 7 && y <= 9 : y >= 0 && y <= 2;
}

export function hasCrossedRiver(y, color) {
  return color === COLORS.RED ? y <= 4 : y >= 5;
}

function isOwnSide(y, color) {
  return color === COLORS.RED ? y >= 5 : y <= 4;
}

function addDestination(board, moves, fromX, fromY, toX, toY, ownColor) {
  if (!insideBoard(toX, toY)) return false;
  const target = board[toY][toX];
  if (target?.color === ownColor) return false;
  moves.push({
    fromX,
    fromY,
    x: toX,
    y: toY,
    capture: Boolean(target),
  });
  return true;
}

export function getPseudoMoves(board, fromX, fromY) {
  if (!insideBoard(fromX, fromY)) return [];

  const piece = board[fromY][fromX];
  if (!piece) return [];

  const { type, color } = piece;
  const moves = [];
  const orthogonal = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  if (type === TYPES.GENERAL) {
    for (const [dx, dy] of orthogonal) {
      const x = fromX + dx;
      const y = fromY + dy;
      if (isPalace(x, y, color)) {
        addDestination(board, moves, fromX, fromY, x, y, color);
      }
    }

    for (const dy of [-1, 1]) {
      let y = fromY + dy;
      while (insideBoard(fromX, y)) {
        const target = board[y][fromX];
        if (target) {
          if (target.color !== color && target.type === TYPES.GENERAL) {
            addDestination(board, moves, fromX, fromY, fromX, y, color);
          }
          break;
        }
        y += dy;
      }
    }
  }

  if (type === TYPES.ADVISOR) {
    for (const dx of [-1, 1]) {
      for (const dy of [-1, 1]) {
        const x = fromX + dx;
        const y = fromY + dy;
        if (isPalace(x, y, color)) {
          addDestination(board, moves, fromX, fromY, x, y, color);
        }
      }
    }
  }

  if (type === TYPES.ELEPHANT) {
    for (const dx of [-2, 2]) {
      for (const dy of [-2, 2]) {
        const x = fromX + dx;
        const y = fromY + dy;
        const eyeX = fromX + dx / 2;
        const eyeY = fromY + dy / 2;
        if (
          insideBoard(x, y) &&
          isOwnSide(y, color) &&
          !board[eyeY][eyeX]
        ) {
          addDestination(board, moves, fromX, fromY, x, y, color);
        }
      }
    }
  }

  if (type === TYPES.HORSE) {
    const candidates = [
      [1, 2],
      [-1, 2],
      [1, -2],
      [-1, -2],
      [2, 1],
      [2, -1],
      [-2, 1],
      [-2, -1],
    ];

    for (const [dx, dy] of candidates) {
      const legX = fromX + (Math.abs(dx) === 2 ? Math.sign(dx) : 0);
      const legY = fromY + (Math.abs(dy) === 2 ? Math.sign(dy) : 0);
      if (
        insideBoard(legX, legY) &&
        !board[legY][legX] &&
        insideBoard(fromX + dx, fromY + dy)
      ) {
        addDestination(
          board,
          moves,
          fromX,
          fromY,
          fromX + dx,
          fromY + dy,
          color,
        );
      }
    }
  }

  if (type === TYPES.ROOK || type === TYPES.CANNON) {
    for (const [dx, dy] of orthogonal) {
      let x = fromX + dx;
      let y = fromY + dy;
      let screenFound = false;

      while (insideBoard(x, y)) {
        const target = board[y][x];

        if (type === TYPES.ROOK) {
          if (!target) {
            moves.push({ fromX, fromY, x, y, capture: false });
          } else {
            if (target.color !== color) {
              moves.push({ fromX, fromY, x, y, capture: true });
            }
            break;
          }
        } else if (!screenFound) {
          if (!target) {
            moves.push({ fromX, fromY, x, y, capture: false });
          } else {
            screenFound = true;
          }
        } else if (target) {
          if (target.color !== color) {
            moves.push({ fromX, fromY, x, y, capture: true });
          }
          break;
        }

        x += dx;
        y += dy;
      }
    }
  }

  if (type === TYPES.PAWN) {
    const forward = color === COLORS.RED ? -1 : 1;
    addDestination(
      board,
      moves,
      fromX,
      fromY,
      fromX,
      fromY + forward,
      color,
    );

    if (hasCrossedRiver(fromY, color)) {
      for (const dx of [-1, 1]) {
        addDestination(
          board,
          moves,
          fromX,
          fromY,
          fromX + dx,
          fromY,
          color,
        );
      }
    }
  }

  return moves;
}

export function findGeneral(board, color) {
  for (let y = 0; y < 10; y += 1) {
    for (let x = 0; x < 9; x += 1) {
      const piece = board[y][x];
      if (
        piece?.color === color &&
        piece.type === TYPES.GENERAL
      ) {
        return { x, y };
      }
    }
  }
  return null;
}

export function isInCheck(board, color) {
  const general = findGeneral(board, color);
  if (!general) return true;

  const enemy = opposite(color);
  for (let y = 0; y < 10; y += 1) {
    for (let x = 0; x < 9; x += 1) {
      const piece = board[y][x];
      if (piece?.color !== enemy) continue;
      const attacksGeneral = getPseudoMoves(board, x, y).some(
        (move) => move.x === general.x && move.y === general.y,
      );
      if (attacksGeneral) return true;
    }
  }
  return false;
}

export function applyMoveToBoard(board, fromX, fromY, toX, toY) {
  const nextBoard = cloneBoard(board);
  const piece = nextBoard[fromY][fromX];
  const captured = nextBoard[toY][toX];
  nextBoard[fromY][fromX] = null;
  nextBoard[toY][toX] = piece;
  return { board: nextBoard, piece, captured };
}

export function getLegalMoves(board, fromX, fromY) {
  const piece = board[fromY]?.[fromX];
  if (!piece) return [];

  return getPseudoMoves(board, fromX, fromY).filter((move) => {
    const nextBoard = applyMoveToBoard(
      board,
      fromX,
      fromY,
      move.x,
      move.y,
    ).board;
    return !isInCheck(nextBoard, piece.color);
  });
}

export function getAllLegalMoves(board, color) {
  const moves = [];
  for (let y = 0; y < 10; y += 1) {
    for (let x = 0; x < 9; x += 1) {
      if (board[y][x]?.color !== color) continue;
      for (const move of getLegalMoves(board, x, y)) {
        const piece = board[y][x];
        moves.push({
          ...move,
          piece: { ...piece },
        });
      }
    }
  }
  return moves;
}

export function getGameStatus(board, turn) {
  if (!findGeneral(board, turn)) {
    return {
      over: true,
      winner: opposite(turn),
      reason: "capture",
      inCheck: false,
    };
  }

  const inCheck = isInCheck(board, turn);
  const legalMoves = getAllLegalMoves(board, turn);
  if (legalMoves.length === 0) {
    return {
      over: true,
      winner: opposite(turn),
      reason: inCheck ? "checkmate" : "stalemate",
      inCheck,
    };
  }

  return {
    over: false,
    winner: null,
    reason: null,
    inCheck,
    legalMoves,
  };
}

function fileNumber(x, color) {
  return color === COLORS.RED ? 9 - x : x + 1;
}

function numeral(value) {
  return CHINESE_NUMERALS[value] ?? String(value);
}

export function formatMove(move, boardBefore) {
  const piece = boardBefore[move.fromY]?.[move.fromX];
  if (!piece) return "";

  const name = PIECE_NAMES[piece.color][piece.type];
  const fromFile = numeral(fileNumber(move.fromX, piece.color));
  const toFile = numeral(fileNumber(move.x, piece.color));
  const dy = move.y - move.fromY;
  const forward = piece.color === COLORS.RED ? dy < 0 : dy > 0;

  if (move.fromY === move.y) {
    return `${name}${fromFile}平${toFile}`;
  }

  const direction = forward ? "进" : "退";
  if (move.fromX === move.x) {
    return `${name}${fromFile}${direction}${numeral(Math.abs(dy))}`;
  }
  return `${name}${fromFile}${direction}${toFile}`;
}

export function countPieces(board, color = null) {
  let count = 0;
  for (const row of board) {
    for (const piece of row) {
      if (piece && (!color || piece.color === color)) count += 1;
    }
  }
  return count;
}
