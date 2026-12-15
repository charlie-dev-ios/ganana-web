"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/common/ConfirmButton";
import { deleteTracker, setTrackerArchived } from "@/lib/records/actions";
import type { Tracker } from "@/lib/records/types";

/** アーカイブと削除 */
export function TrackerDangerZone({
  tracker,
}: {
  tracker: Pick<Tracker, "id" | "name" | "archivedAt">;
}) {
  const router = useRouter();
  const archived = tracker.archivedAt !== null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-medium">
            {archived ? "アーカイブを解除" : "アーカイブ"}
          </p>
          <p className="text-sm text-muted-foreground">
            {archived
              ? "記録項目を「今日」と一覧に戻します。"
              : "記録を残したまま、「今日」と一覧から外します。いつでも戻せます。"}
          </p>
        </div>
        <ConfirmButton
          label={archived ? "アーカイブを解除" : "アーカイブする"}
          title={
            archived
              ? `「${tracker.name}」のアーカイブを解除しますか？`
              : `「${tracker.name}」をアーカイブしますか？`
          }
          description="記録は変わりません。"
          confirmLabel={archived ? "解除する" : "アーカイブする"}
          destructive={false}
          onConfirm={() => setTrackerArchived(tracker.id, !archived)}
          onSuccess={() =>
            toast.success(
              archived ? "アーカイブを解除しました" : "アーカイブしました",
            )
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-medium text-destructive">記録項目を削除</p>
          <p className="text-sm text-muted-foreground">
            フィールドと、すべての記録（履歴を含む）が消えます。元に戻せません。
          </p>
        </div>
        <ConfirmButton
          label="削除する"
          variant="destructive"
          title={`「${tracker.name}」を削除しますか？`}
          description="フィールドと、すべての記録（編集の履歴を含む）が完全に消え、元に戻せません。記録を残したいときはアーカイブしてください。"
          confirmLabel="完全に削除する"
          onConfirm={() => deleteTracker(tracker.id)}
          onSuccess={() => {
            toast.success("記録項目を削除しました");
            router.push("/trackers");
          }}
        />
      </div>
    </div>
  );
}
