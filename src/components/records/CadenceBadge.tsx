import { Badge } from "@/components/ui/badge";
import { CADENCE_LABELS, type Cadence } from "@/lib/records/cadence";

export function CadenceBadge({ cadence }: { cadence: Cadence }) {
  return <Badge variant="secondary">{CADENCE_LABELS[cadence]}</Badge>;
}
