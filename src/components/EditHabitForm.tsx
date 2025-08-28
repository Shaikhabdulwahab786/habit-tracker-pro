import React, { useState, useEffect } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { useAppDispatch } from "@/store/hooks";
import { updateHabitAsync } from "@/store/habitsSlice";
import type { Habit } from "@/store/habitsSlice";
import { Dialog, DialogContent } from "@/components/ui/dialog";

interface EditHabitFormProps {
  habit: Habit | null;
  onClose: () => void;
}

const EditHabitForm: React.FC<EditHabitFormProps> = ({ habit, onClose }) => {
  const dispatch = useAppDispatch();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (habit) {
      setName(habit.name);
      setDescription(habit.description || "");
    }
  }, [habit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Habit name cannot be empty");
      return;
    }

    if (habit) {
      dispatch(updateHabitAsync({ id: habit.id, name, description }));
      setError("");
      onClose();
    }
  };

  const handleCancel = () => {
    if (habit) {
      setName(habit.name);
      setDescription(habit.description || "");
    }
    setError("");
    onClose();
  };

  if (!habit) return null;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="p-0 m-0  sm:w-2/3 ">
        <Card className="p-6 bg-gradient-card shadow-strong border border-border">
          <h3 className="text-lg font-semibold text-card-foreground mb-4">
            Edit Habit
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Input
                placeholder="Habit name"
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
              <Textarea
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-background border-border resize-none h-20"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" variant="hero" className="flex-1">
                <Save className="h-4 w-4" />
                Save Changes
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

export default EditHabitForm;
