import { Info } from 'lucide-react';
import { Badge } from '../ui';

export function SampleDataBadge({
  label = 'Illustrative weather scenario — not live observations',
}) {
  return (
    <div className="sample-data-badge-wrap">
      <Badge variant="neutral" className="sample-data-badge sample-pill">
        <Info size={12} strokeWidth={1.9} aria-hidden="true" />
        <span className="sample-tag">SAMPLE</span>
        <span>{label}</span>
      </Badge>
    </div>
  );
}
