"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";
import { toast } from "sonner";
import { ChoiceButtons } from "@/components/common/ChoiceButtons";
import { ConfirmButton } from "@/components/common/ConfirmButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type ActionResult,
  addField,
  deleteField,
  moveField,
  updateField,
} from "@/lib/records/actions";
import {
  FIELD_TYPE_LABELS,
  FIELD_TYPE_OPTIONS,
  type FieldType,
} from "@/lib/records/field-type";
import type { Field } from "@/lib/records/types";

interface FieldSettingsProps {
  trackerId: string;
  fields: Field[];
}

/** フィールドの変更・並べ替え・削除・追加 */
export function FieldSettings({ trackerId, fields }: FieldSettingsProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult>, message?: string) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return setError(result.error);
      if (message) toast.success(message);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {fields.map((field, i) => (
          <li key={`${field.id}-${field.name}-${field.unit}`}>
            <FieldRow
              field={field}
              pending={pending}
              isFirst={i === 0}
              isLast={i === fields.length - 1}
              onSave={(input) =>
                run(
                  () => updateField(field.id, input),
                  "フィールドを保存しました",
                )
              }
              onMove={(direction) =>
                run(() => moveField(trackerId, field.id, direction))
              }
              deleteButton={
                <ConfirmButton
                  label={<Trash2 aria-hidden="true" />}
                  ariaLabel={`${field.name}を削除`}
                  variant="ghost"
                  size="icon"
                  disabled={fields.length === 1}
                  title={`フィールド「${field.name}」を削除しますか？`}
                  description="このフィールドの値は、過去の履歴を含めてすべて消えます。値がこのフィールドだけの記録は、記録ごと消えます。元に戻せません。"
                  confirmLabel="削除する"
                  onConfirm={() => deleteField(trackerId, field.id)}
                  onSuccess={() => toast.success("フィールドを削除しました")}
                />
              }
            />
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <AddFieldForm
        pending={pending}
        onAdd={(input, reset) =>
          run(async () => {
            const result = await addField(trackerId, input);
            if (result.ok) reset();
            return result;
          }, "フィールドを追加しました")
        }
      />
    </div>
  );
}

interface FieldInputState {
  name: string;
  unit: string;
}

function FieldRow({
  field,
  pending,
  isFirst,
  isLast,
  onSave,
  onMove,
  deleteButton,
}: {
  field: Field;
  pending: boolean;
  isFirst: boolean;
  isLast: boolean;
  onSave: (input: FieldInputState) => void;
  onMove: (direction: "up" | "down") => void;
  deleteButton: React.ReactNode;
}) {
  const [name, setName] = useState(field.name);
  const [unit, setUnit] = useState(field.unit ?? "");
  const changed = name !== field.name || unit !== (field.unit ?? "");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSave({ name, unit });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
      <Input
        aria-label={`${field.name}の名前`}
        className="w-48"
        value={name}
        maxLength={100}
        onChange={(e) => setName(e.target.value)}
      />
      {field.type === "number" ? (
        <Input
          aria-label={`${field.name}の単位`}
          className="w-24"
          placeholder="単位"
          value={unit}
          maxLength={20}
          onChange={(e) => setUnit(e.target.value)}
        />
      ) : (
        <span className="w-24 text-xs text-muted-foreground">
          {FIELD_TYPE_LABELS[field.type]}
        </span>
      )}
      <Button
        type="submit"
        variant="outline"
        size="sm"
        aria-label={`${field.name}を保存`}
        disabled={!changed || pending}
      >
        保存
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`${field.name}を上へ`}
        disabled={isFirst || pending}
        onClick={() => onMove("up")}
      >
        <ArrowUp aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`${field.name}を下へ`}
        disabled={isLast || pending}
        onClick={() => onMove("down")}
      >
        <ArrowDown aria-hidden="true" />
      </Button>
      {deleteButton}
    </form>
  );
}

function AddFieldForm({
  pending,
  onAdd,
}: {
  pending: boolean;
  onAdd: (
    input: FieldInputState & { type: FieldType },
    reset: () => void,
  ) => void;
}) {
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [type, setType] = useState<FieldType>("number");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onAdd({ name, unit, type }, () => {
      setName("");
      setUnit("");
      setType("number");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-field-name">追加するフィールドの名前</Label>
        <Input
          id="new-field-name"
          className="w-48"
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">型</span>
        <ChoiceButtons
          label="追加するフィールドの型"
          options={FIELD_TYPE_OPTIONS}
          value={type}
          onChange={(v) => v && setType(v)}
        />
      </div>
      {type === "number" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="new-field-unit">単位</Label>
          <Input
            id="new-field-unit"
            className="w-24"
            value={unit}
            maxLength={20}
            onChange={(e) => setUnit(e.target.value)}
          />
        </div>
      )}
      <Button type="submit" variant="outline" disabled={pending}>
        追加
      </Button>
    </form>
  );
}
