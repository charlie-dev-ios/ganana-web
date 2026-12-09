"use client";

import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatDate } from "@/lib/records/format";
import type { Entry, Tracker } from "@/lib/records/types";
import { EntryForm } from "./EntryForm";

export interface EntrySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tracker: Pick<Tracker, "id" | "name" | "fields">;
  lastEntry?: Entry;
  defaultDate?: string;
  entry?: Entry;
}

/** 記録の入力シート。スマホでは下から、PC では右から開く */
export function EntrySheet({
  open,
  onOpenChange,
  tracker,
  lastEntry,
  defaultDate,
  entry,
}: EntrySheetProps) {
  const isMobile = useIsMobile();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className="max-h-[90dvh] overflow-y-auto"
      >
        <SheetHeader>
          <SheetTitle>{tracker.name}</SheetTitle>
          <SheetDescription>
            {entry
              ? `記録を編集します（バージョン ${entry.version} をもとにします）`
              : defaultDate
                ? `${formatDate(defaultDate)} の記録を追加します`
                : "記録を追加します"}
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {/* 開くたびに初期値から始める */}
          {open && (
            <EntryForm
              tracker={tracker}
              lastEntry={lastEntry}
              defaultDate={defaultDate}
              entry={entry}
              onDone={(message) => {
                toast.success(message);
                onOpenChange(false);
              }}
            />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
