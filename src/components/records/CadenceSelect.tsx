"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CADENCE_LABELS, CADENCES, type Cadence } from "@/lib/records/cadence";

interface CadenceSelectProps {
  id: string;
  value: Cadence;
  onChange: (value: Cadence) => void;
}

export function CadenceSelect({ id, value, onChange }: CadenceSelectProps) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Cadence)}>
      <SelectTrigger id={id} className="w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CADENCES.map((c) => (
          <SelectItem key={c} value={c}>
            {CADENCE_LABELS[c]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export const CADENCE_HELP =
  "欠けの判定に使います。不定期にすると欠けとして扱いません";
