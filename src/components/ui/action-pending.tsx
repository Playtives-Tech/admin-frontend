import { Loader2 } from 'lucide-react';

export function ActionPending({ label }: { label: string }): React.JSX.Element {
  return <span role="status" className="inline-flex items-center justify-center gap-2"><Loader2 className="size-4 animate-spin" aria-hidden="true" />{label}</span>;
}
