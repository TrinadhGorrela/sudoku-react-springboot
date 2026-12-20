package com.sudoku.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sudoku.constants.GameConstants;
import com.sudoku.enums.Difficulty;
import com.sudoku.util.CompletedBoardGenerator;
import com.sudoku.util.PuzzleGenerator;
import com.sudoku.util.PuzzleTransformer;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

@Component
public class PuzzleCache {

    private static final String BANK_RESOURCE_PATH = "puzzles/puzzle-bank.json";

    private final Map<Difficulty, List<PuzzlePair>> bank;

    public PuzzleCache() {
        this(new ObjectMapper());
    }

    @Autowired
    public PuzzleCache(ObjectMapper objectMapper) {
        this.bank = loadBank(objectMapper);
    }

    public PuzzlePair get(Difficulty difficulty) {
        List<PuzzlePair> seeds = bank.get(difficulty);
        if (seeds == null || seeds.isEmpty()) {
            return generateFallback(difficulty);
        }
        PuzzlePair seed = seeds.get(ThreadLocalRandom.current().nextInt(seeds.size()));
        PuzzleTransformer.TransformedPair transformed =
                PuzzleTransformer.transform(seed.getPuzzle(), seed.getSolution());
        return new PuzzlePair(transformed.puzzle(), transformed.solution());
    }

    public int getSeedCount(Difficulty difficulty) {
        List<PuzzlePair> seeds = bank.get(difficulty);
        return seeds == null ? 0 : seeds.size();
    }

    private Map<Difficulty, List<PuzzlePair>> loadBank(ObjectMapper objectMapper) {
        EnumMap<Difficulty, List<PuzzlePair>> loaded = new EnumMap<>(Difficulty.class);
        ClassPathResource resource = new ClassPathResource(BANK_RESOURCE_PATH);
        if (!resource.exists()) {
            return Collections.unmodifiableMap(loaded);
        }
        try (InputStream is = resource.getInputStream()) {
            Map<String, List<SeedEntry>> raw =
                    objectMapper.readValue(is, new TypeReference<Map<String, List<SeedEntry>>>() {
                    });
            for (Difficulty difficulty : Difficulty.values()) {
                List<SeedEntry> entries = raw.get(difficulty.name());
                if (entries == null || entries.isEmpty()) {
                    continue;
                }
                List<PuzzlePair> pairs = new ArrayList<>(entries.size());
                for (SeedEntry entry : entries) {
                    pairs.add(new PuzzlePair(decodeGrid(entry.p), decodeGrid(entry.s)));
                }
                loaded.put(difficulty, List.copyOf(pairs));
            }
        } catch (IOException e) {
            throw new IllegalStateException("Failed to load puzzle bank from " + BANK_RESOURCE_PATH, e);
        }
        return Collections.unmodifiableMap(loaded);
    }

    private static int[][] decodeGrid(String encoded) {
        int n = GameConstants.GRID_SIZE;
        if (encoded == null || encoded.length() != n * n) {
            throw new IllegalArgumentException("Invalid encoded grid length in puzzle bank");
        }
        int[][] grid = new int[n][n];
        for (int idx = 0; idx < encoded.length(); idx++) {
            grid[idx / n][idx % n] = encoded.charAt(idx) - '0';
        }
        return grid;
    }

    private PuzzlePair generateFallback(Difficulty difficulty) {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] puzzle = PuzzleGenerator.generatePuzzle(solution, difficulty.getValue());
        return new PuzzlePair(puzzle, solution);
    }

    private static class SeedEntry {
        public String p;
        public String s;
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
