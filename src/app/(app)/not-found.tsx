import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container mx-auto flex flex-col items-start gap-4 px-4 py-8">
      <h1 className="text-xl font-semibold">見つかりません</h1>
      <p className="text-sm text-muted-foreground">
        削除されたか、URL が間違っている可能性があります。
      </p>
      <Button asChild>
        <Link href="/trackers">記録項目の一覧へ</Link>
      </Button>
    </div>
  );
}
