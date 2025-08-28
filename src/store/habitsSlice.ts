import { createSlice, PayloadAction, createAsyncThunk, createSelector } from "@reduxjs/toolkit";
import API from "@/API/Axios";
import { RootState } from "./store";

// ---------------- Types ----------------
export interface Habit {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  progress: string[];
  streak: number;
  bestStreak: number;
}

export interface Progress {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  status: "completed" | "missed" | "pending";
}

const EMPTY_PROGRESS: Progress[] = [];
export interface HabitsState {
  habits: Habit[];
  progress: Record<string, Progress[]>;
  filter: "all" | "active" | "completed";
  sortBy: "name" | "streak" | "completion" | "created";
  loading: boolean;
  error: string | null;
}

const initialState: HabitsState = {
  habits: [],
  progress: {},
  filter: "all",
  sortBy: "created",
  loading: false,
  error: null,
};

// ---------------- Helper ----------------
const calculateStreaks = (
  progress: Progress[]
): { currentStreak: number; bestStreak: number } => {
  if (!progress?.length) return { currentStreak: 0, bestStreak: 0 };

  const sorted = [...progress].sort((a, b) => a.date.localeCompare(b.date));
  const today = new Date().toISOString().split("T")[0];

  let currentStreak = 0;
  let bestStreak = 0;

  // current streak from today backwards
  for (let i = sorted.length - 1; i >= 0; i--) {
    const entry = sorted[i];
    if (entry.status !== "completed") break;

    const entryDate = new Date(entry.date);
    const expectedDate = new Date(today);
    expectedDate.setDate(expectedDate.getDate() - currentStreak);

    if (
      entryDate.toISOString().split("T")[0] ===
      expectedDate.toISOString().split("T")[0]
    ) {
      currentStreak++;
    } else {
      break;
    }
  }

  // best streak overall
  let temp = 0;
  for (const entry of sorted) {
    if (entry.status === "completed") {
      temp++;
      bestStreak = Math.max(bestStreak, temp);
    } else {
      temp = 0;
    }
  }

  return { currentStreak, bestStreak };
};

// ---------------- Async Thunks ----------------
export const fetchHabits = createAsyncThunk<
  Habit[],
  void,
  { rejectValue: string }
>("habits/fetchHabits", async (_, { rejectWithValue }) => {
  try {
    const res = await API.get<Habit[]>("/habits");
    return res.data;
  } catch {
    return rejectWithValue("Failed to fetch habits");
  }
});

export const createHabit = createAsyncThunk<
  Habit,
  { name: string; description?: string },
  { rejectValue: string }
>("habits/createHabit", async (habitData, { rejectWithValue }) => {
  try {
    const res = await API.post<Habit>("/habits", habitData);
    return res.data;
  } catch {
    return rejectWithValue("Failed to create habit");
  }
});

export const updateHabitAsync = createAsyncThunk<
  Habit,
  { id: string; name: string; description?: string },
  { rejectValue: string }
>("habits/updateHabit", async ({ id, name, description }, { rejectWithValue }) => {
  try {
    const res = await API.put<Habit>(`/habits/${id}`, { name, description });
    return res.data;
  } catch {
    return rejectWithValue("Failed to update habit");
  }
});

export const deleteHabitAsync = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("habits/deleteHabit", async (id, { rejectWithValue }) => {
  try {
    await API.delete(`/habits/${id}`);
    return id;
  } catch {
    return rejectWithValue("Failed to delete habit");
  }
});

export const fetchProgress = createAsyncThunk<
  Progress[],
  string,
  { rejectValue: string }
>("habits/fetchProgress", async (habitId, { rejectWithValue }) => {
  try {
    const res = await API.get<Progress[]>(`/progress/${habitId}`);
    return res.data;
  } catch {
    return rejectWithValue("Failed to fetch progress");
  }
});

export const addProgress = createAsyncThunk<
  Progress,
  { habitId: string; date: string; status: "completed" | "missed" | "pending" },
  { rejectValue: string }
>("habits/addProgress", async ({ habitId, date, status }, { rejectWithValue }) => {
  try {
    const res = await API.post<Progress>(`/progress/${habitId}`, {
      date,
      status,
    });
    return res.data;
  } catch {
    return rejectWithValue("Failed to add progress");
  }
});

// ---------------- Slice ----------------
const habitsSlice = createSlice({
  name: "habits",
  initialState,
  reducers: {
    toggleHabitCompletion: (
      state,
      action: PayloadAction<{ habitId: string; date: string }>
    ) => {
      const { habitId, date } = action.payload;
      const today = new Date().toISOString().split("T")[0];
      if (date > today) return; // prevent marking future days

      if (!state.progress[habitId]) state.progress[habitId] = [];

      const existing = state.progress[habitId].find((p) => p.date === date);

      if (existing) {
        existing.status =
          existing.status === "completed" ? "pending" : "completed";
      } else {
        state.progress[habitId].push({
          id: crypto.randomUUID(),
          habitId,
          date,
          status: "completed",
        });
      }

      const habit = state.habits.find((h) => h.id === habitId);
      if (habit) {
        const { currentStreak, bestStreak } = calculateStreaks(
          state.progress[habitId]
        );
        habit.streak = currentStreak;
        habit.bestStreak = bestStreak;
      }
    },

    setFilter: (state, action: PayloadAction<HabitsState["filter"]>) => {
      state.filter = action.payload;
    },
    setSortBy: (state, action: PayloadAction<HabitsState["sortBy"]>) => {
      state.sortBy = action.payload;
    },
    setHabitStatus: (
      state,
      action: PayloadAction<{
        habitId: string;
        date: string;
        status: "completed" | "missed" | "pending";
      }>
    ) => {
      const { habitId, date, status } = action.payload;

      // ensure habit progress array exists
      if (!state.progress[habitId]) state.progress[habitId] = [];

      // find if today’s entry already exists
      const idx = state.progress[habitId].findIndex((p) => p.date === date);
      if (idx >= 0) {
        // update status
        state.progress[habitId][idx].status = status;
      } else {
        // create new record
        state.progress[habitId].push({
          id: crypto.randomUUID(), // gives unique id
          habitId,
          date,
          status,
        });
      }

      // recalculates streaks for this habit
      const habit = state.habits.find((h) => h.id === habitId);
      if (habit) {
        const { currentStreak, bestStreak } = calculateStreaks(state.progress[habitId]);
        habit.streak = currentStreak;
        habit.bestStreak = bestStreak;
      }
    },

  },
  extraReducers: (builder) => {
    // --- Habits ---
    builder
      .addCase(fetchHabits.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchHabits.fulfilled, (state, action) => {
        state.habits = action.payload;
        state.loading = false;
      })
      .addCase(fetchHabits.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Error fetching habits";
      });

    builder.addCase(createHabit.fulfilled, (state, action) => {
      state.habits.push(action.payload);
    });

    builder.addCase(updateHabitAsync.fulfilled, (state, action) => {
      const idx = state.habits.findIndex((h) => h.id === action.payload.id);
      if (idx >= 0) state.habits[idx] = action.payload;
    });

    builder.addCase(deleteHabitAsync.fulfilled, (state, action) => {
      state.habits = state.habits.filter((h) => h.id !== action.payload);
      delete state.progress[action.payload]; // clean up progress
    });

    // --- Progress ---
    builder
      .addCase(fetchProgress.fulfilled, (state, action) => {
        const habitId = action.meta.arg;
        state.progress[habitId] = action.payload;

        const habit = state.habits.find((h) => h.id === habitId);
        if (habit) {
          const { currentStreak, bestStreak } = calculateStreaks(
            state.progress[habitId]
          );
          habit.streak = currentStreak;
          habit.bestStreak = bestStreak;
        }
      })

    builder.addCase(addProgress.fulfilled, (state, action) => {
      const prog = action.payload;
      if (!state.progress[prog.habitId]) state.progress[prog.habitId] = [];

      // upsert by date

      const idx = state.progress[prog.habitId].findIndex(
        (p) => p.date === prog.date
      );
      if (idx >= 0) state.progress[prog.habitId][idx] = prog;
      else state.progress[prog.habitId].push(prog);

      const habit = state.habits.find((h) => h.id === prog.habitId);
      if (habit) {
        const { currentStreak, bestStreak } = calculateStreaks(
          state.progress[prog.habitId]
        );
        habit.streak = currentStreak;
        habit.bestStreak = bestStreak;
      }
    });
  },
});


// ---------------- Exports ----------------
export const { toggleHabitCompletion, setFilter, setSortBy, setHabitStatus } =
  habitsSlice.actions;
export default habitsSlice.reducer;

// ---------------- Selectors ----------------
// Get all habits
export const selectHabits = (state: RootState) => state.habits.habits;

// Get loading state
export const selectHabitsLoading = (state: RootState) => state.habits.loading;

// Get error state
export const selectHabitsError = (state: RootState) => state.habits.error;

// Get progress for a habit
export const selectProgress = createSelector(
  [
    (state: RootState) => state.habits.progress,
    (_: RootState, habitId: string) => habitId,
  ],
  (progress, habitId) => progress[habitId] ?? EMPTY_PROGRESS
);
// Get streak info (current and best) for a habit
export const selectHabitStreaks = createSelector(
  [selectProgress],
  (progress) => calculateStreaks(progress)
);


// Get completion rate for a habit
export const selectCompletedThisWeekRate = createSelector(
  [
    (state: RootState) => state.habits.habits,
    (state: RootState) => state.habits.progress,
    (_: RootState, habitId: string) => habitId,
  ],
  (habits, progress, habitId) => {
    const habit = habits.find((h) => h.id === habitId);
    if (!habit) return 0;

    const progressMap = progress[habitId] ?? EMPTY_PROGRESS;
    const now = new Date();

    // Start of current week (Monday)
    const dayOfWeek = now.getDay(); // 0=Sunday
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
    weekStart.setHours(0, 0, 0, 0);

    // Count completed days this week
    const completedThisWeek = progressMap.filter(
      (p) =>
        p.status === "completed" &&
        new Date(p.date) >= weekStart &&
        new Date(p.date) <= now
    ).length;

    // Days passed in this week (Mon = 1, Tue = 2, ...)
    const daysPassedInWeek = ((dayOfWeek + 6) % 7) + 1;

    return Math.round((completedThisWeek / daysPassedInWeek) * 100);
  }
);