import React, { useState, useMemo, useEffect, useCallback } from "react";
import { Plus, TrendingUp, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import HabitCard from "@/components/HabitCard";
import AddHabitForm from "@/components/AddHabitForm";
import EditHabitForm from "@/components/EditHabitForm";
import HabitFilters from "@/components/HabitFilters";
import HabitCalendar from "@/components/HabitCalendar";
import HabitStats from "@/components/HabitStats";
import { fetchHabits, type Progress, type Habit } from "@/store/habitsSlice";
import { logout } from "@/store/AuthSlice";
import { useNavigate } from "react-router-dom";

/* ---------------------- UTIL FUNCTIONS ---------------------- */
const normalizeDate = (date: string) =>
  new Date(date).toISOString().split("T")[0];

export function getCompletedDates(
  habit: Habit,
  progressMap: Record<string, Progress[]>
): string[] {
  return (progressMap[habit.id] || [])
    .filter((p) => p.status === "completed")
    .map((p) => normalizeDate(p.date));
}

function getCompletionRate(
  habit: Habit,
  progressMap: Record<string, Progress[]>
) {
  const daysSinceCreated = Math.max(
    Math.floor(
      (Date.now() - new Date(habit.createdAt).getTime()) /
        (1000 * 60 * 60 * 24)
    ),
    1
  );
  const completedCount = getCompletedDates(habit, progressMap).length;
  return completedCount / daysSinceCreated;
}

/* ---------------------- MAIN COMPONENT ---------------------- */
const HabitTracker: React.FC = () => {
  const { habits, filter, sortBy, loading, error, progress } = useAppSelector(
    (state) => state.habits
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [selectedHabit, setSelectedHabit] = useState<Habit | null>(null);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const today = new Date().toISOString().split("T")[0];

  /* ---------------------- FETCH HABITS ---------------------- */
  useEffect(() => {
    dispatch(fetchHabits());
  }, [dispatch]);

  /* ---------------------- MEMOIZED HABITS ---------------------- */
  const filteredAndSortedHabits = useMemo(() => {
    let filtered: Habit[];

    switch (filter) {
      case "active":
        filtered = habits.filter(
          (h) => !getCompletedDates(h, progress).includes(today)
        );
        break;
      case "completed":
        filtered = habits.filter((h) =>
          getCompletedDates(h, progress).includes(today)
        );
        break;
      default:
        filtered = [...habits];
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return a.name.localeCompare(b.name);
        case "streak":
          return b.streak - a.streak;
        case "completion":
          return (
            getCompletionRate(b, progress) - getCompletionRate(a, progress)
          );
        case "created":
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        default:
          return 0;
      }
    });

    return filtered;
  }, [habits, filter, sortBy, today, progress]);

  /* ---------------------- HANDLERS ---------------------- */
  const handleLogout = useCallback(() => {
    dispatch(logout());
    navigate("/login");
  }, [dispatch, navigate]);

  const handleEditHabit = useCallback((habit: Habit) => {
    setEditingHabit(habit);
    setShowAddForm(false);
  }, []);

  const handleCloseEdit = useCallback(() => setEditingHabit(null), []);
  const handleCloseAdd = useCallback(() => setShowAddForm(false), []);
  const handleHabitSelect = useCallback(
    (habit: Habit) => {
      setSelectedHabit(selectedHabit?.id === habit.id ? null : habit);
    },
    [selectedHabit]
  );

  /* ---------------------- RENDER ---------------------- */
  if (loading) return <p>Loading habits...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-hero shadow-primary">
        <div className="container mx-auto px-4 py-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
              Habit Tracker
            </h1>
            <p className="text-white/90 text-lg">
              Build better habits, one day at a time
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setShowAddForm(true)}
              className="bg-white/20 text-white border-white/30 hover:bg-white/30 backdrop-blur-sm"
            >
              <Plus className="h-5 w-5 mr-1" />
              Add Habit
            </Button>
            <Button
              variant="destructive"
              size="lg"
              onClick={handleLogout}
              className="bg-red-500/30 text-white hover:bg-red-600/60 backdrop-blur-sm"
            >
              <LogOut className="h-5 w-5 mr-1" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="habits" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-card border border-border">
            <TabsTrigger value="habits" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">My Habits</TabsTrigger>
            <TabsTrigger value="calendar" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Calendar</TabsTrigger>
            <TabsTrigger value="stats" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <TrendingUp className="h-4 w-4 mr-2" />
              Analytics
            </TabsTrigger>
          </TabsList>

          {/* HABITS TAB */}
          <TabsContent value="habits" className="space-y-6">
            {showAddForm && (
              <AddHabitForm isOpen={showAddForm} onClose={handleCloseAdd} />
            )}
            {editingHabit && (
              <EditHabitForm habit={editingHabit} onClose={handleCloseEdit} />
            )}

            <HabitFilters />

            {filteredAndSortedHabits.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAndSortedHabits.map((habit) => (
                  <div
                    key={habit.id}
                    onClick={() => handleHabitSelect(habit)}
                    className={`cursor-pointer transition-smooth ${
                      selectedHabit?.id === habit.id ? "ring-2 ring-primary" : ""
                    }`}
                  >
                    <HabitCard habit={habit} onEdit={handleEditHabit} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="max-w-md mx-auto">
                  <h3 className="text-lg font-semibold mb-2">
                    {habits.length === 0
                      ? "No habits yet"
                      : "No habits match your filter"}
                  </h3>
                  <p className="text-muted-foreground mb-6">
                    {habits.length === 0
                      ? "Start building better habits by adding your first one!"
                      : "Try adjusting your filters to see more habits."}
                  </p>
                  {habits.length === 0 && (
                    <Button variant="hero" onClick={() => setShowAddForm(true)}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add Your First Habit
                    </Button>
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          {/* CALENDAR TAB */}
          <TabsContent value="calendar" className="space-y-6">
            <HabitCalendar selectedHabit={selectedHabit} />
            {habits.length > 0 && !selectedHabit && (
              <div className="text-center py-6">
                <p className="text-muted-foreground">
                  Select a habit from the "My Habits" tab to view its calendar
                </p>
              </div>
            )}
          </TabsContent>

          {/* ANALYTICS TAB */}
          <TabsContent value="stats" className="space-y-6">
            <HabitStats />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default HabitTracker;
