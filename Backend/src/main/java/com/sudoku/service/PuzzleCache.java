package com.sudoku.service;

import com.sudoku.enums.Difficulty;
import com.sudoku.util.CompletedBoardGenerator;
import com.sudoku.util.PuzzleGenerator;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Queue;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Component
public class PuzzleCache {

    @Value("${sudoku.cache.pool-size:2}")
    private int poolSize = 2;

    @Value("${sudoku.cache.warmup-enabled:true}")
    private boolean warmupEnabled = true;

    private final java.util.Map<Difficulty, Queue<PuzzlePair>> pools = new ConcurrentHashMap<>();
    private final Set<Difficulty> warming = ConcurrentHashMap.newKeySet();
    private final ExecutorService executor = Executors.newSingleThreadExecutor(runnable -> {
        Thread thread = new Thread(runnable, "puzzle-cache-worker");
        thread.setDaemon(true);
        return thread;
    });

    @PostConstruct
    public void warmUp() {
        if (!warmupEnabled) {
            return;
        }
        for (Difficulty difficulty : Difficulty.values()) {
            replenish(difficulty);
        }
    }

    @PreDestroy
    public void shutdown() {
        executor.shutdownNow();
    }

    public PuzzlePair get(Difficulty difficulty) {
        Queue<PuzzlePair> pool = pools.computeIfAbsent(difficulty, key -> new ConcurrentLinkedQueue<>());
        PuzzlePair pair = pool.poll();
        if (pair == null) {
            pair = generate(difficulty);
        }
        replenish(difficulty);
        return pair;
    }

    private void replenish(Difficulty difficulty) {
        int targetSize = Math.max(1, poolSize);
        Queue<PuzzlePair> pool = pools.computeIfAbsent(difficulty, key -> new ConcurrentLinkedQueue<>());
        if (pool.size() >= targetSize || !warming.add(difficulty)) {
            return;
        }

        executor.execute(() -> {
            try {
                while (pool.size() < targetSize && !Thread.currentThread().isInterrupted()) {
                    pool.offer(generate(difficulty));
                }
            } finally {
                warming.remove(difficulty);
            }
        });
    }

    private PuzzlePair generate(Difficulty difficulty) {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] puzzle = PuzzleGenerator.generatePuzzle(solution, difficulty.getValue());
        return new PuzzlePair(puzzle, solution);
    }

    public static class PuzzlePair {
        private final int[][] puzzle;
        private final int[][] solution;

        private PuzzlePair(int[][] puzzle, int[][] solution) {
            this.puzzle = puzzle;
            this.solution = solution;
        }

        public int[][] getPuzzle() {
            return puzzle;
        }

        public int[][] getSolution() {
            return solution;
        }
    }
}
