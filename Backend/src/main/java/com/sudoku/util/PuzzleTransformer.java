package com.sudoku.util;

import com.sudoku.constants.GameConstants;
import java.util.concurrent.ThreadLocalRandom;

public final class PuzzleTransformer {

    private static final int BOX_SIZE = GameConstants.GRID_SIZE / 3;

    private PuzzleTransformer() {
    }

    public static TransformedPair transform(int[][] puzzle, int[][] solution) {
        ThreadLocalRandom rng = ThreadLocalRandom.current();
        int[] digitPerm = randomDigitPermutation(rng);
        int[] rowPerm = randomBandLinePermutation(rng);
        int[] colPerm = randomBandLinePermutation(rng);
        boolean transpose = rng.nextBoolean();

        int n = GameConstants.GRID_SIZE;
        int[][] outPuzzle = new int[n][n];
        int[][] outSolution = new int[n][n];

        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                int srcR = rowPerm[r];
                int srcC = colPerm[c];
                if (transpose) {
                    int tmp = srcR;
                    srcR = srcC;
                    srcC = tmp;
                }
                int pVal = puzzle[srcR][srcC];
                outPuzzle[r][c] = pVal == 0 ? 0 : digitPerm[pVal];
                outSolution[r][c] = digitPerm[solution[srcR][srcC]];
            }
        }

        return new TransformedPair(outPuzzle, outSolution);
    }

    private static int[] randomDigitPermutation(ThreadLocalRandom rng) {
        int n = GameConstants.GRID_SIZE;
        int[] perm = new int[n + 1];
        for (int i = 1; i <= n; i++) {
            perm[i] = i;
        }
        for (int i = n; i > 1; i--) {
            int j = rng.nextInt(1, i + 1);
            int tmp = perm[i];
            perm[i] = perm[j];
            perm[j] = tmp;
        }
        return perm;
    }

    private static int[] randomBandLinePermutation(ThreadLocalRandom rng) {
        int[] bands = shuffledBlock(rng);
        int[] perm = new int[GameConstants.GRID_SIZE];
        int idx = 0;
        for (int band : bands) {
            int[] lines = shuffledBlock(rng);
            for (int line : lines) {
                perm[idx++] = band * BOX_SIZE + line;
            }
        }
        return perm;
    }

    private static int[] shuffledBlock(ThreadLocalRandom rng) {
        int[] block = new int[BOX_SIZE];
        for (int i = 0; i < BOX_SIZE; i++) {
            block[i] = i;
        }
        for (int i = BOX_SIZE - 1; i > 0; i--) {
            int j = rng.nextInt(i + 1);
            int tmp = block[i];
            block[i] = block[j];
            block[j] = tmp;
        }
        return block;
    }

    public record TransformedPair(int[][] puzzle, int[][] solution) {
    }
}
