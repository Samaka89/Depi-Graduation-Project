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
  return <span className={"status " + status.toLowerCase().replaceAll(" ", "-")}>{status}</span>;
}
