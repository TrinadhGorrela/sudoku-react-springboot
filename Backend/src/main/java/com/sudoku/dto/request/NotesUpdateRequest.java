package com.sudoku.dto.request;

import com.sudoku.constants.GameConstants;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class NotesUpdateRequest {
    @NotNull(message = "Notes payload is required")
    @Size(min = GameConstants.GRID_SIZE, max = GameConstants.GRID_SIZE, message = "Notes grid must have 9 rows")
    private List<List<List<Integer>>> notes;
}
