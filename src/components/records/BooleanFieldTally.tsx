import { BOOLEAN_LABELS } from "@/lib/records/field-type";

interface BooleanFieldTallyProps {
  label: string;
  /** 記録の値（はい・いいえ）。値のない記録は含めない */
  values: boolean[];
}

/** はい・いいえのフィールドの、はい・いいえそれぞれの件数 */
export function BooleanFieldTally({ label, values }: BooleanFieldTallyProps) {
  const yes = values.filter(Boolean).length;
  const no = values.length - yes;
  return (
    <figure aria-label={label} className="flex flex-col gap-2">
      <figcaption className="text-sm font-medium">{label}</figcaption>
      {values.length === 0 ? (
        <p className="text-sm text-muted-foreground">記録がありません</p>
      ) : (
        <dl className="flex gap-6">
          {(
            [
              [BOOLEAN_LABELS.true, yes],
              [BOOLEAN_LABELS.false, no],
            ] as const
          ).map(([name, count]) => (
            <div key={name} className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{name}</dt>
              <dd className="text-2xl font-semibold tabular-nums">
                {count}
                <span className="ml-1 text-sm font-normal">件</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </figure>
  );
}
