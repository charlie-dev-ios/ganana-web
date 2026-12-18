"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { toast } from "sonner";
import { ChoiceButtons } from "@/components/common/ChoiceButtons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createTracker } from "@/lib/records/actions";
import type { Cadence } from "@/lib/records/cadence";
import { FIELD_TYPE_OPTIONS, type FieldType } from "@/lib/records/field-type";
import { CADENCE_HELP, CadenceSelect } from "./CadenceSelect";

interface FieldDraft {
  key: number;
  name: string;
  unit: string;
  type: FieldType;
}

/** 記録項目を作るフォーム */
export function TrackerForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [cadence, setCadence] = useState<Cadence>("daily");
  const [fields, setFields] = useState<FieldDraft[]>([
    { key: 0, name: "", unit: "", type: "number" },
  ]);
  const [nextKey, setNextKey] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function updateField(key: number, patch: Partial<FieldDraft>) {
    setFields((prev) =>
      prev.map((f) => (f.key === key ? { ...f, ...patch } : f)),
    );
  }

  function addField() {
    setFields((prev) => [
      ...prev,
      { key: nextKey, name: "", unit: "", type: "number" },
    ]);
    setNextKey((k) => k + 1);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createTracker({
        name,
        cadence,
        fields: fields.map(({ name, unit, type }) => ({ name, unit, type })),
      });
      if (!result.ok) return setError(result.error);
      toast.success("記録項目を作成しました");
      router.push(`/trackers/${result.data.id}`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="tracker-name">名前</Label>
        <Input
          id="tracker-name"
          value={name}
          maxLength={100}
          placeholder="例: 体重、ベンチプレス、睡眠"
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="tracker-cadence">記録する頻度</Label>
        <CadenceSelect
          id="tracker-cadence"
          value={cadence}
          onChange={setCadence}
        />
        <p className="text-xs text-muted-foreground">{CADENCE_HELP}</p>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">フィールド</legend>
        <p className="text-xs text-muted-foreground">
          1 件の記録が持つ値です。例: 筋トレなら「重量
          (kg)」と「回数」。やったかどうかだけを残すなら、型を「はい・いいえ」にします。型は作成後に変えられません
        </p>
        {fields.map((field, i) => (
          <div key={field.key} className="flex flex-wrap items-end gap-2">
            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor={`field-name-${field.key}`} className="sr-only">
                フィールド {i + 1} の名前
              </Label>
              <Input
                id={`field-name-${field.key}`}
                placeholder="名前"
                value={field.name}
                maxLength={100}
                onChange={(e) =>
                  updateField(field.key, { name: e.target.value })
                }
              />
            </div>
            <ChoiceButtons
              label={`フィールド ${i + 1} の型`}
              options={FIELD_TYPE_OPTIONS}
              value={field.type}
              onChange={(type) => type && updateField(field.key, { type })}
            />
            {field.type === "number" && (
              <div className="flex w-28 flex-col gap-1.5">
                <Label htmlFor={`field-unit-${field.key}`} className="sr-only">
                  フィールド {i + 1} の単位
                </Label>
                <Input
                  id={`field-unit-${field.key}`}
                  placeholder="単位"
                  value={field.unit}
                  maxLength={20}
                  onChange={(e) =>
                    updateField(field.key, { unit: e.target.value })
                  }
                />
              </div>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`フィールド ${i + 1} を削除`}
              disabled={fields.length === 1}
              onClick={() =>
                setFields((prev) => prev.filter((f) => f.key !== field.key))
              }
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={addField}
        >
          <Plus aria-hidden="true" />
          フィールドを追加
        </Button>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" disabled={pending} className="self-start">
        作成する
      </Button>
    </form>
  );
}
