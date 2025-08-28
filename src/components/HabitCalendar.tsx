import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectProgress, toggleHabitCompletion } from "@/store/habitsSlice";
import type { Habit } from "@/store/habitsSlice";

interface HabitCalendarProps {
  selectedHabit: Habit | null;
}

const formatISODate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;

const startOfCalendar = (date: Date) => {
  // start from the Sunday on or before the 1st of month
  const firstOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  const shift = firstOfMonth.getDay(); // 0..6 (Sun..Sat)
  const start = new Date(firstOfMonth);
  start.setDate(firstOfMonth.getDate() - shift);
  start.setHours(0, 0, 0, 0);
  return start;
};

const endOfCalendar = (date: Date) => {
  // end at the Saturday on or after the last day of month
  const lastOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const shift = 6 - lastOfMonth.getDay(); // days to next Saturday
  const end = new Date(lastOfMonth);
  end.setDate(lastOfMonth.getDate() + shift);
  end.setHours(23, 59, 59, 999);
  return end;
};

const HabitCalendar: React.FC<HabitCalendarProps> = ({ selectedHabit }) => {
  const dispatch = useAppDispatch();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // memoized progress for selected habit
  const progress = useAppSelector((state) =>
    selectedHabit ? selectProgress(state, selectedHabit.id) : []
  );

  const todayISO = new Date().toISOString().split("T")[0];

  const isCompleted = (iso: string) =>
    progress.some((p) => p.date === iso && p.status === "completed");

  const isFuture = (iso: string) => iso > todayISO;

  // calendarDays is a contiguous Date[] covering whole weeks
  const calendarDays = useMemo(() => {
    const start = startOfCalendar(currentDate);
    const end = endOfCalendar(currentDate);

    const days: Date[] = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      days.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    return days;
  }, [currentDate]);

  const monthYear = currentDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const handleCellClick = (iso: string) => {
    if (!selectedHabit) return;
    setSelectedDate(iso);
  };

  const toggleCompletion = () => {
    if (!selectedHabit || !selectedDate) return;
    dispatch(toggleHabitCompletion({ habitId: selectedHabit.id, date: selectedDate }));
  };

  const navigate = (dir: "prev" | "next") =>
    setCurrentDate((d) => {
      const copy = new Date(d);
      copy.setMonth(d.getMonth() + (dir === "prev" ? -1 : 1));
      return copy;
    });

  // helper to display small weekday headers
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <Card className="p-6 bg-card shadow-md border border-border rounded-2xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <CalendarIcon className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">
            {selectedHabit ? `${selectedHabit.name} Progress` : "Select a habit"}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => navigate("prev")}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="text-sm font-medium min-w-[120px] text-center">{monthYear}</div>
          <Button variant="outline" size="icon" onClick={() => navigate("next")}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* weekday headers */}
      <div className="grid grid-cols-7 gap-2 mb-3">
        {weekdays.map((w) => (
          <div key={w} className="text-xs text-muted-foreground text-center font-medium">
            {w}
          </div>
        ))}
      </div>

      {/* calendar grid: ensure rows (weeks) form correctly */}
      <div className="grid grid-cols-7 gap-3 auto-rows-[56px]">
        {calendarDays.map((d) => {
          const iso = formatISODate(d);
          const inCurrentMonth = d.getMonth() === currentDate.getMonth();
          const completed = isCompleted(iso);
          const future = isFuture(iso);
          const today = iso === todayISO;

          return (
            <button
              key={iso}
              onClick={() => handleCellClick(iso)}
              disabled={!selectedHabit || future}
              aria-label={`Day ${iso}`}
              className={[
                "relative w-full h-full rounded-lg flex items-center justify-center transition-all select-none",
                // current month vs other-month dimming
                inCurrentMonth ? "opacity-100" : "opacity-50",
                // Completed styling
                completed
                  ? "bg-green-500 text-white shadow-md hover:scale-[1.02]"
                  : 
                  !future
                  ? "bg-slate-50 hover:bg-slate-100 text-slate-700"
                  : "bg-muted text-muted-foreground cursor-not-allowed",
                // Today outline
                today ? "ring-4 ring-primary" : "",
                !selectedHabit ? "opacity-50 cursor-not-allowed" : "",
              ].join(" ")}
            >
              {/* day number */}
              <span className="text-sm font-medium">{d.getDate()}</span>

              {/* completed check icon */}
              {completed && (
                <span className="absolute -top-2 -right-2 inline-flex items-center justify-center w-6 h-6 rounded-full bg-white shadow">
                  <Check className="w-4 h-4 text-green-600" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {!selectedHabit && (
        <p className="text-center text-muted-foreground mt-4 text-sm">
          Click on a habit card to view its calendar
        </p>
      )}

      {/* Detail dialog for selected date */}
      <Dialog open={!!selectedDate} onOpenChange={() => setSelectedDate(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedHabit?.name} — {selectedDate}
            </DialogTitle>
          </DialogHeader>

          {selectedDate && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {isCompleted(selectedDate) ? (
                  <Badge variant="secondary" className="flex items-center gap-2 px-3 py-1">
                    <Check className="h-4 w-4" />
                    Completed
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="flex items-center gap-2 px-3 py-1">
                    <X className="h-4 w-4" />
                    Not Completed
                  </Badge>
                )}
              </div>

              <Button onClick={toggleCompletion} className="w-full">
                {isCompleted(selectedDate) ? "Mark as Incomplete" : "Mark as Completed"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default HabitCalendar;
