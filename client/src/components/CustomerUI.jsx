// ============================================================================
// OWNER: SAMA — CLIENT: SHARED CUSTOMER UI (Overview, Pick Up, History Cards)
// ============================================================================
import { useLang } from "../i18n";

export function PageHead({ tag, title, desc, action }) {
  return (
    <div className="head">
      <div>
        <small>{tag}</small>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, children }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function StatusBadge({ status }) {
  const { tStatus } = useLang();
  return (
    <span className={"status " + status.toLowerCase().replaceAll(" ", "-")}>
      {tStatus(status)}
    </span>
  );
}
