import test from "node:test";
import assert from "node:assert/strict";

import { chooseAiMove } from "../js/ai.js";
import {
  COLORS,
  TYPES,
  applyMoveToBoard,
  countPieces,
  createInitialBoard,
  createPiece,
  formatMove,
  getAllLegalMoves,
  getGameStatus,
  getLegalMoves,
  getPseudoMoves,
  isInCheck,
} from "../js/xiangqi.js";

function emptyBoard() {
  return Array.from({ length: 10 }, () => Array(9).fill(null));
}

function hasMove(moves, x, y) {
  return moves.some((move) => move.x === x && move.y === y);
}

test("initial board contains 32 pieces and 44 legal red moves", () => {
  const board = createInitialBoard();
  assert.equal(countPieces(board), 32);
  assert.equal(countPieces(board, COLORS.RED), 16);
  assert.equal(countPieces(board, COLORS.BLACK), 16);
  assert.equal(getAllLegalMoves(board, COLORS.RED).length, 44);
  assert.equal(getGameStatus(board, COLORS.RED).over, false);
});

test("horse is blocked by its leg", () => {
  const board = emptyBoard();
  board[5][4] = createPiece(TYPES.HORSE, COLORS.RED);

  const moves = getPseudoMoves(board, 4, 5);
  assert.equal(moves.length, 8);

  board[5][5] = createPiece(TYPES.PAWN, COLORS.RED);
  const blockedMoves = getPseudoMoves(board, 4, 5);
  assert.equal(hasMove(blockedMoves, 6, 4), false);
  assert.equal(hasMove(blockedMoves, 6, 6), false);

  board[5][5] = null;
  board[4][4] = createPiece(TYPES.PAWN, COLORS.BLACK);
  const blockedFromAbove = getPseudoMoves(board, 4, 5);
  assert.equal(hasMove(blockedFromAbove, 5, 3), false);
  assert.equal(hasMove(blockedFromAbove, 3, 3), false);
});

test("elephant cannot cross the river and is blocked by its eye", () => {
  const board = emptyBoard();
  board[5][4] = createPiece(TYPES.ELEPHANT, COLORS.RED);

  const moves = getPseudoMoves(board, 4, 5);
  assert.equal(hasMove(moves, 2, 7), true);
  assert.equal(hasMove(moves, 6, 7), true);
  assert.equal(hasMove(moves, 2, 3), false);
  assert.equal(hasMove(moves, 6, 3), false);

  board[6][5] = createPiece(TYPES.PAWN, COLORS.RED);
  const blockedMoves = getPseudoMoves(board, 4, 5);
  assert.equal(hasMove(blockedMoves, 6, 7), false);
  assert.equal(hasMove(blockedMoves, 2, 7), true);
});

test("cannon captures only across exactly one screen", () => {
  const board = emptyBoard();
  board[9][4] = createPiece(TYPES.CANNON, COLORS.RED);
  board[7][4] = createPiece(TYPES.PAWN, COLORS.RED);
  board[5][4] = createPiece(TYPES.ROOK, COLORS.BLACK);
  board[3][4] = createPiece(TYPES.HORSE, COLORS.BLACK);

  const moves = getPseudoMoves(board, 4, 9);
  assert.equal(hasMove(moves, 4, 5), true);
  assert.equal(hasMove(moves, 4, 3), false);
  assert.equal(hasMove(moves, 4, 4), false);
});

test("flying generals may capture when no piece separates them", () => {
  const board = emptyBoard();
  board[9][4] = createPiece(TYPES.GENERAL, COLORS.RED);
  board[0][4] = createPiece(TYPES.GENERAL, COLORS.BLACK);

  const moves = getPseudoMoves(board, 4, 9);
  assert.equal(hasMove(moves, 4, 0), true);
  assert.equal(isInCheck(board, COLORS.RED), true);
  assert.equal(isInCheck(board, COLORS.BLACK), true);
});

test("a move that exposes the general is illegal", () => {
  const board = emptyBoard();
  board[9][4] = createPiece(TYPES.GENERAL, COLORS.RED);
  board[0][4] = createPiece(TYPES.GENERAL, COLORS.BLACK);
  board[8][4] = createPiece(TYPES.ROOK, COLORS.RED);

  const moves = getLegalMoves(board, 4, 8);
  assert.equal(hasMove(moves, 4, 7), true);
  assert.equal(hasMove(moves, 3, 8), false);
  assert.equal(hasMove(moves, 8, 8), false);
});

test("pawns gain sideways movement only after crossing the river", () => {
  const board = emptyBoard();
  board[6][2] = createPiece(TYPES.PAWN, COLORS.RED);
  board[4][2] = createPiece(TYPES.PAWN, COLORS.RED);

  const beforeRiver = getPseudoMoves(board, 2, 6);
  assert.equal(hasMove(beforeRiver, 1, 6), false);
  assert.equal(hasMove(beforeRiver, 2, 5), true);

  const afterRiver = getPseudoMoves(board, 2, 4);
  assert.equal(hasMove(afterRiver, 1, 4), true);
  assert.equal(hasMove(afterRiver, 3, 4), true);
  assert.equal(hasMove(afterRiver, 2, 3), true);
});

test("move application and notation preserve the original board", () => {
  const board = emptyBoard();
  board[9][4] = createPiece(TYPES.GENERAL, COLORS.RED);
  board[0][4] = createPiece(TYPES.GENERAL, COLORS.BLACK);
  board[7][1] = createPiece(TYPES.CANNON, COLORS.RED);
  board[0][1] = createPiece(TYPES.HORSE, COLORS.BLACK);

  const move = { fromX: 1, fromY: 7, x: 4, y: 7, capture: false };
  assert.equal(formatMove(move, board), "炮八平五");

  const result = applyMoveToBoard(board, 1, 7, 4, 7);
  assert.equal(result.board[7][1], null);
  assert.equal(result.board[7][4].type, TYPES.CANNON);
  assert.equal(board[7][1].type, TYPES.CANNON);
});

test("AI returns a legal opening move", () => {
  const board = createInitialBoard();
  const legal = getAllLegalMoves(board, COLORS.BLACK);
  const move = chooseAiMove(board, COLORS.BLACK, 2);
  assert.ok(move);
  assert.ok(
    legal.some(
      (candidate) =>
        candidate.fromX === move.fromX &&
        candidate.fromY === move.fromY &&
        candidate.x === move.x &&
        candidate.y === move.y,
    ),
  );
});
