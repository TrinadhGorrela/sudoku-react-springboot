package com.sudoku.dto.request;

import java.util.List;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class NotesUpdateRequest {
    private List<List<List<Integer>>> notes;
}