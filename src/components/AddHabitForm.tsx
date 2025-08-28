import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { useAppDispatch } from "@/store/hooks";
import { createHabit } from "../store/habitsSlice";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AddHabitFormProps {
  isOpen: boolean;
  onClose: () => void;
}

type HabitCategory = {
  id: string;
  label: string;
};

const habitCategories: HabitCategory[] = [
  { id: "health", label: "Health" },
  { id: "fitness", label: "Fitness" },
  { id: "study", label: "Study" },
  { id: "work", label: "Work" },
  { id: "personal", label: "Personal Growth" },
  { id: "finance", label: "Finance" },
  { id: "social", label: "Social" },
];

const AddHabitForm: React.FC<AddHabitFormProps> = ({ isOpen, onClose }) => {
  const dispatch = useAppDispatch();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [reminder, setReminder] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Habit name cannot be empty");
      return;
    }


    dispatch(createHabit({ name, description }));
    setName("");
    setDescription("");
    setError("");
    onClose();
  };

  const handleCancel = () => {
    setName("");
    setDescription("");
    setError("");
    onClose();
  };

  if (!isOpen) return null;
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="p-0 m-0  sm:w-2/3 ">
        <Card className="p-6 w-full bg-gradient-card shadow-strong border border-border">
          <h3 className="text-lg font-semibold text-card-foreground mb-4">
            Add New Habit
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Input
                placeholder="Habit name (e.g., Drink 8 glasses of water)"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                className="bg-background border-border"
                autoFocus
              />
              {error && (
                <p className="text-sm text-destructive mt-1">{error}</p>
              )}
            </div>
            <div>
              <Input
                type="time"
                defaultValue="10:30:00"
                value={reminder}
                onChange={(e) =>{ 
                  setReminder(e.target.value)
                   setError("");
                }}
              />
              {error && (
                <p className="text-sm text-destructive mt-1">{error}</p>
              )}
            </div>

            <div>
              <Textarea
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-background border-border resize-none h-20"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" variant="hero" className="flex-1">
                <Plus className="h-4 w-4" />
                Add Habit
              </Button>
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </DialogContent>
    </Dialog>
  );
};

export default AddHabitForm;
