export default function StudioHeader({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="skyPanel">
      <span className="sr-only">{label}</span>
      <h1>{title}</h1>
      <p>{children}</p>
    </section>
  );
}
