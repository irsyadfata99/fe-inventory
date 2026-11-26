export function ComingSoon({ title }: { title: string }) {
  return (
    <div className="glass rounded-xl p-8">
      <h1 className="text-lg font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        This page is not built yet.
      </p>
    </div>
  );
}
