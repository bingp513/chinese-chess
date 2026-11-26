import {
  COLORS,
  TYPES,
  applyMoveToBoard,
  getAllLegalMoves,
  opposite,
} from "./xiangqi.js";

const PIECE_VALUES = Object.freeze({
  [TYPES.GENERAL]: 100000,
  [TYPES.ROOK]: 900,
  [TYPES.CANNON]: 450,
  [TYPES.HORSE]: 410,
  [TYPES.ELEPHANT]: 200,
  [TYPES.ADVISOR]: 200,
  [TYPES.PAWN]: 100,
});

function positionalBonus(piece, x, y) {
  let bonus = 0;

  if (piece.type === TYPES.PAWN) {
    bonus += (piece.color === COLORS.RED ? 9 - y : y) * 12;
    if (x >= 2 && x <= 6) bonus += 8;
  }

  if (piece.type === TYPES.HORSE || piece.type === TYPES.CANNON) {
    bonus += (4 - Math.abs(x - 4)) * 7;
    bonus += (piece.color === COLORS.RED ? y : 9 - y) * 2;
  }

  if (piece.type === TYPES.ROOK) {
    bonus += (4 - Math.abs(x - 4)) * 3;
  }

  return bonus;
}

export function evaluateBoard(board, color) {
  let score = 0;

  for (let y = 0; y < 10; y += 1) {
    for (let x = 0; x < 9; x += 1) {
      const piece = board[y][x];
      if (!piece) continue;
      const value = PIECE_VALUES[piece.type] + positionalBonus(piece, x, y);
      score += piece.color === color ? value : -value;
    }
  }

  return score;
}

function moveOrderScore(move) {
  if (!move.piece) return 0;
  if (!move.capture) return 0;
  return PIECE_VALUES[move.piece.type] ?? 0;
}

function withCaptureValues(board, moves) {
  return moves
    .map((move) => {
      const target = board[move.y][move.x];
      return {
        ...move,
        captureTargetValue: target ? PIECE_VALUES[target.type] : 0,
      };
    })
    .sort(
      (a, b) =>
        b.captureTargetValue - a.captureTargetValue ||
        moveOrderScore(b) - moveOrderScore(a),
    );
}

function negamax(board, color, depth, alpha, beta) {
  if (depth === 0) return evaluateBoard(board, color);

  const moves = withCaptureValues(board, getAllLegalMoves(board, color));
  if (moves.length === 0) return -950000 - depth;

  let best = -Infinity;
  for (const move of moves) {
    const result = applyMoveToBoard(
      board,
      move.fromX,
      move.fromY,
      move.x,
      move.y,
    );

    if (result.captured?.type === TYPES.GENERAL) {
      return 980000 + depth;
    }

    const score = -negamax(
      result.board,
      opposite(color),
      depth - 1,
      -beta,
      -alpha,
    );
    best = Math.max(best, score);
    alpha = Math.max(alpha, score);
    if (alpha >= beta) break;
  }

  return best;
}

export function chooseAiMove(board, color, depth = 2) {
  const moves = withCaptureValues(board, getAllLegalMoves(board, color));
  if (moves.length === 0) return null;

  let bestScore = -Infinity;
  let bestMove = moves[0];
  let alpha = -Infinity;

  for (const move of moves) {
    const result = applyMoveToBoard(
      board,
      move.fromX,
      move.fromY,
      move.x,
      move.y,
    );

    let score;
    if (result.captured?.type === TYPES.GENERAL) {
      score = 990000;
    } else {
      score = -negamax(
        result.board,
        opposite(color),
        Math.max(0, depth - 1),
        -Infinity,
        -alpha,
      );
      score += Math.random() * 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
    alpha = Math.max(alpha, bestScore);
  }

  return bestMove;
}
