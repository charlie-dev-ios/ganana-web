"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <div className="container mx-auto flex flex-col items-start gap-4 px-4 py-8">
      <h1 className="text-xl font-semibold">表示できませんでした</h1>
      <p className="text-sm text-muted-foreground">
        データを読み込めませんでした。時間をおいてもう一度お試しください。
      </p>
      <Button onClick={reset}>もう一度読み込む</Button>
    </div>
  );
}
