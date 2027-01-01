/** Keeps a chart's place until its library is here: the same title, description and plot height. */
export function ChartPlaceholder({
  title,
  description,
  height,
}: {
  title: string;
  description?: string;
  height: number;
}) {
  return (
    <div className="wui-chart">
      <div className="wui-chart__title">{title}</div>
      {description ? <div className="wui-chart__description">{description}</div> : null}
      <div className="wui-skeleton" style={{ blockSize: height }} />
    </div>
  );
}
