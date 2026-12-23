export function Skeleton({ width = '100%', height = 20, style = {} }) {
  return (
    <div
      className="kb-skeleton"
      aria-hidden="true"
      style={{ width, height, ...style }}
    />
  );
}
