import React from "react";
import { Filter, ArrowUpDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setFilter, setSortBy } from "@/store/habitsSlice";

const HabitFilters: React.FC = () => {
  const dispatch = useAppDispatch();
  const { filter, sortBy } = useAppSelector((state) => state.habits);

  return (
    <div className="flex flex-col sm:flex-row gap-3 mb-6">
      {/* Filter */}
      <div className="flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select
          value={filter}
          onValueChange={(value: "all" | "active" | "completed") => dispatch(setFilter(value))}
        >
          <SelectTrigger className="w-[160px] bg-background">
            <SelectValue placeholder="Filter habits" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Habits</SelectItem>
            <SelectItem value="active">Active Today</SelectItem>
            <SelectItem value="completed">Completed Today</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Sort */}
      <div className="flex items-center gap-2">
        <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
        <Select
          value={sortBy}
          onValueChange={(value: "name" | "streak" | "completion" | "created") =>
            dispatch(setSortBy(value))
          }
        >
          <SelectTrigger className="w-[160px] bg-background">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Name</SelectItem>
            <SelectItem value="streak">Streak</SelectItem>
            <SelectItem value="completion">Completion Rate</SelectItem>
            <SelectItem value="created">Date Created</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default HabitFilters;
