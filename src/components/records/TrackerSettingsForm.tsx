"use client";

import { type FormEvent, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateTracker } from "@/lib/records/actions";
import type { Cadence } from "@/lib/records/cadence";
import type { Tracker } from "@/lib/records/types";
import { CADENCE_HELP, CadenceSelect } from "./CadenceSelect";

/** 記録項目の名前と頻度の変更 */
export function TrackerSettingsForm({
  tracker,
}: {
  tracker: Pick<Tracker, "id" | "name" | "cadence">;
}) {
  const [name, setName] = useState(tracker.name);
  const [cadence, setCadence] = useState<Cadence>(tracker.cadence);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await updateTracker(tracker.id, { name, cadence });
      if (!result.ok) return setError(result.error);
      toast.success("記録項目を保存しました");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="settings-name">名前</Label>
        <Input
          id="settings-name"
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="settings-cadence">記録する頻度</Label>
        <CadenceSelect
          id="settings-cadence"
          value={cadence}
          onChange={setCadence}
        />
        <p className="text-xs text-muted-foreground">{CADENCE_HELP}</p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        保存
      </Button>
    </form>
  );
}
