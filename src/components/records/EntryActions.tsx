"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/common/ConfirmButton";
import { Button } from "@/components/ui/button";
import { deleteEntry } from "@/lib/records/actions";
import type { Entry, Tracker } from "@/lib/records/types";
import { EntrySheet } from "./EntrySheet";

interface EntryActionsProps {
  tracker: Pick<Tracker, "id" | "name" | "fields">;
  /** 最新のバージョン */
  entry: Entry;
}

/** 記録の編集・削除 */
export function EntryActions({ tracker, entry }: EntryActionsProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setEditing(true)}>
        <Pencil aria-hidden="true" />
        編集
      </Button>
      <ConfirmButton
        label={
          <>
            <Trash2 aria-hidden="true" />
            削除
          </>
        }
        title="この記録を削除しますか？"
        description="削除したことも履歴に残ります。一覧と集計からは外れます。"
        confirmLabel="削除する"
        onConfirm={() => deleteEntry(entry.entryId, entry.version)}
        onSuccess={() => {
          toast.success("記録を削除しました");
          router.push(`/trackers/${tracker.id}`);
        }}
      />
      <EntrySheet
        open={editing}
        onOpenChange={setEditing}
        tracker={tracker}
        entry={entry}
      />
    </>
  );
}
