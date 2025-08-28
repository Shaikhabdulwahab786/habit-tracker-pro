import React, { useEffect } from "react";
import {
  CheckCircle2,
  Circle,
  Trash2,
  Calendar,
  Flame,
  XCircle,
  Clock,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setHabitStatus,
  type Habit,
  selectProgress,
  addProgress,
  fetchProgress,
  deleteHabitAsync,
  selectCompletedThisWeekRate,
} from "@/store/habitsSlice";

interface HabitCardProps {
  habit: Habit;
  onEdit: (habit: Habit) => void;
}

const HabitCard: React.FC<HabitCardProps> = ({ habit, onEdit }) => {
  const dispatch = useAppDispatch();

  const progress = useAppSelector((s) => selectProgress(s, habit.id));
  const completionRate = useAppSelector((s) =>
    selectCompletedThisWeekRate(s,habit.id)
  );
  const loading = useAppSelector((s) => s.habits.loading);
  const today = new Date().toISOString().split("T")[0];
  const todayEntry = progress.find((p) => p.date === today);
  const todayStatus: "completed" | "missed" | "pending" =
    todayEntry?.status ?? "pending";

  const isCompletedToday = todayStatus === "completed";

  useEffect(() => {
  if (!progress || progress.length === 0) {
    dispatch(fetchProgress(habit.id));
  }
}, [dispatch, habit.id, progress]);

 
  const setStatus = (status: "completed" | "missed" | "pending") => {
    dispatch(setHabitStatus({ habitId: habit.id, date: today, status }));
    dispatch(addProgress({ habitId: habit.id, date: today, status }));
  };

  const StatusBadge = () => {
    if (todayStatus === "completed") {
      return (
        <Badge className="gap-1">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Completed
        </Badge>
      );
    }
    if (todayStatus === "missed") {
      return (
        <Badge variant="destructive" className="gap-1">
          <XCircle className="h-3.5 w-3.5" />
          Missed
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="gap-1">
        <Clock className="h-3.5 w-3.5" />
        Pending
      </Badge>
    );
  };

  if (loading && !progress.length) {
    return (
      <Card className="p-6 flex justify-center items-center h-40">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  return (
    <Card className="p-6 bg-gradient-card shadow-soft hover:shadow-strong transition-smooth border border-border">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-card-foreground mb-1">
            {habit.name}
          </h3>
          {habit.description && (
            <p className="text-sm text-muted-foreground mb-3">
              {habit.description}
            </p>
          )}

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Flame className="h-4 w-4 text-warning" />
              <span>
                Streak: {habit.streak} days (Best: {habit.bestStreak})
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4 text-accent" />
              <span>{completionRate}% complete</span>
            </div>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => dispatch(deleteHabitAsync(habit.id))}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant={isCompletedToday ? "success" : "habit"}
          onClick={() => setStatus(isCompletedToday ? "pending" : "completed")}
          className="flex items-center gap-2"
        >
          {isCompletedToday ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Completed Today!
            </>
          ) : (
            <>
              <Circle className="h-4 w-4" />
              Mark Complete
            </>
          )}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <StatusBadge />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuLabel>Set Today&apos;s Status</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setStatus("completed")}>
              <CheckCircle2 className="h-4 w-4" />
              Completed
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setStatus("missed")}>
              <XCircle className="h-4 w-4" />
              Missed
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setStatus("pending")}>
              <Clock className="h-4 w-4" />
              Pending
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="outline" size="sm" onClick={() => onEdit(habit)}>
          Edit
        </Button>
      </div>
    </Card>
  );
};

export default HabitCard;
