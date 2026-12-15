"use client";

import { Plus } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Button } from "@/components/ui/button";
import { EntrySheet, type EntrySheetProps } from "./EntrySheet";

type RecordEntryButtonProps = Omit<EntrySheetProps, "open" | "onOpenChange"> & {
  label?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
};

/** 押すと入力シートを開くボタン */
export function RecordEntryButton({
  label = "記録する",
  variant,
  size,
  ...sheetProps
}: RecordEntryButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setOpen(true)}
        aria-label={size === "icon" ? label : undefined}
      >
        <Plus aria-hidden="true" />
        {size !== "icon" && label}
      </Button>
      <EntrySheet open={open} onOpenChange={setOpen} {...sheetProps} />
    </>
  );
}
