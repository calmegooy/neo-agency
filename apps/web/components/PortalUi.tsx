import type { ReactNode } from "react";
import type { ConsultationStatus } from "@/lib/neo-prototype";
import { statusLabels } from "@/lib/neo-prototype";

export function MetricCard({
  label,
  value,
  detail,
  emphasis = false,
}: {
  label: string;
  value: string | number;
  detail: string;
  emphasis?: boolean;
}) {
  return (
    <div className={"neo-metric" + (emphasis ? " is-emphasis" : "")}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

export function Panel({
  title,
  description,
  children,
  aside,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="neo-panel">
      <div className="neo-panel-heading">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function StatusBadge({ status }: { status: ConsultationStatus }) {
  return <span className={"neo-status neo-status-" + status.toLowerCase()}>{statusLabels[status]}</span>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="neo-empty-state">{children}</p>;
}
