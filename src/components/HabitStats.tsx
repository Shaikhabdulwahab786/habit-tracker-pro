import React, { useMemo } from "react";
import { useSelector } from "react-redux";
import {
  PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RootState } from "@/store/store";
import { Habit, Progress } from "@/store/habitsSlice";

// --- Utils ---
const normalizeDate = (date: Date | string): string => {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().split("T")[0];
};

const calculateWeeklyCompletion = (
  habits: Habit[],
  progressByHabit: Record<string, Progress[]>
) => {
  const today = new Date();
  const last7Days = Array.from({ length: 7 }).map((_, i) =>
    normalizeDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i))
  );

  return last7Days.reverse().map((date) => {
    let completed = 0;
    const total = habits.length;

    habits.forEach((habit) => {
      const progresses = progressByHabit[habit.id] || [];
      if (progresses.some((p) => normalizeDate(p.date) === date && p.status)) {
        completed++;
      }
    });

    return {
      date,
      completed,
      total,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });
};

const calculateStreaks = (
  habits: Habit[],
  progressByHabit: Record<string, Progress[]>
) => {
  const today = normalizeDate(new Date());
  let currentStreak = 0;
  let bestStreak = 0;

  const allDates = new Set<string>();
  habits.forEach((habit) => {
    const progresses = progressByHabit[habit.id] || [];
    progresses.forEach((entry) => {
      if (entry.status) {
        allDates.add(normalizeDate(entry.date));
      }
    });
  });

  // current streak (check backwards)
  const day = new Date(today);
  while (allDates.has(normalizeDate(day))) {
    currentStreak++;
    day.setDate(day.getDate() - 1);
  }

  // best streak
  const sortedDates = Array.from(allDates).sort();
  let streak = 0;
  let prev: string | null = null;
  sortedDates.forEach((d) => {
    if (!prev) {
      streak = 1;
    } else {
      const prevDate = new Date(prev);
      prevDate.setDate(prevDate.getDate() + 1);
      if (normalizeDate(prevDate) === d) {
        streak++;
      } else {
        streak = 1;
      }
    }
    bestStreak = Math.max(bestStreak, streak);
    prev = d;
  });

  return { currentStreak, bestStreak };
};

const COLORS = ["#22c55e", "#f59e0b", "#ef4444"]; // green, yellow, red

// --- Component ---
const HabitStats: React.FC = () => {
  const habits = useSelector((state: RootState) => state.habits.habits);
  const progressByHabit = useSelector((state: RootState) => state.habits.progress);

  const weeklyData = useMemo(
    () => calculateWeeklyCompletion(habits, progressByHabit),
    [habits, progressByHabit]
  );

  const { currentStreak, bestStreak } = useMemo(
    () => calculateStreaks(habits, progressByHabit),
    [habits, progressByHabit]
  );

  // --- Pie chart data (overall habits today) ---
  const today = normalizeDate(new Date());
  const totalHabits = habits.length;
  let completed = 0;
  let pending = 0;

  habits.forEach((habit) => {
    const progresses = progressByHabit[habit.id] || [];
    const todayProgress = progresses.find((p) => normalizeDate(p.date) === today);
    if (todayProgress?.status) completed++;
    else pending++;
  });

  const pieData = [
    { name: "Completed", value: completed },
    { name: "Pending", value: pending },
    { name: "Missed", value: Math.max(0, totalHabits - (completed + pending)) },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-4">
       {/* Stats */}
      <Card className="col-span-1 lg:col-span-2 shadow-md rounded-2xl">
        <CardHeader>
          <CardTitle>Overall Analytics</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <p className="text-xl font-bold">{totalHabits}</p>
            <p className="text-muted-foreground">Total Habits</p>
          </div>
          <div>
            <p className="text-xl font-bold">{completed}</p>
            <p className="text-muted-foreground">Completed Today</p>
          </div>
          <div>
            <p className="text-xl font-bold">{currentStreak}</p>
            <p className="text-muted-foreground">Current Streak</p>
          </div>
          <div>
            <p className="text-xl font-bold">{bestStreak}</p>
            <p className="text-muted-foreground">Best Streak</p>
          </div>
        </CardContent>
      </Card>
      
      {/* Pie Chart */}
      <Card className="shadow-md rounded-2xl">
        <CardHeader>
          <CardTitle>Today’s Habit Overview</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                outerRadius={100}
                label
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Weekly Bar Chart */}
      <Card className="shadow-md rounded-2xl">
        <CardHeader>
          <CardTitle>Weekly Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip formatter={(val: number) => `${val}%`} />
              <Bar dataKey="percentage" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};

export default HabitStats;
