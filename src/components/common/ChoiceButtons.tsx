"use client";

import { Button } from "@/components/ui/button";

interface ChoiceButtonsProps<T extends string | boolean> {
  /** グループの名前（読み上げ用）。見出しの要素があれば labelledBy を使う */
  label?: string;
  labelledBy?: string;
  options: readonly { value: T; label: string }[];
  /** 選んでいる値。null は未選択 */
  value: T | null;
  onChange: (value: T | null) => void;
  /** 選んでいるものをもう一度押すと、未選択に戻す */
  clearable?: boolean;
  disabled?: boolean;
}

/** 少ない選択肢から 1 つを選ぶボタンの並び */
export function ChoiceButtons<T extends string | boolean>({
  label,
  labelledBy,
  options,
  value,
  onChange,
  clearable = false,
  disabled,
}: ChoiceButtonsProps<T>) {
  return (
    <fieldset
      aria-label={label}
      aria-labelledby={labelledBy}
      className="m-0 flex min-w-0 gap-1 border-0 p-0"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Button
            key={String(option.value)}
            type="button"
            size="sm"
            variant={selected ? "default" : "outline"}
            aria-pressed={selected}
            disabled={disabled}
            onClick={() =>
              onChange(selected && clearable ? null : option.value)
            }
          >
            {option.label}
          </Button>
        );
      })}
    </fieldset>
  );
}
