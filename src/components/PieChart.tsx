// The breakdown pie, drawn from live data as one wedge per plan. (The class version drew
// thick dashed circles, which browsers paint wrongly when a slice covers much of the pie.)
import { sliceColor } from '../domain/colors';

const point = (percent: number) => {
  const angle = (percent / 100) * 2 * Math.PI;
  return `${50 + 50 * Math.cos(angle)} ${50 + 50 * Math.sin(angle)}`;
};

export function PieChart({ shares, label }: { shares: number[]; label: string }) {
  let used = 0;
  return (
    <svg className="pie" viewBox="0 0 100 100" role="img" aria-label={label}>
      {shares.map((share, i) => {
        const from = used;
        used += share;
        // A full circle has no start and end to join, so a single plan is drawn as a disc.
        if (share > 99.99) return <circle key={i} cx={50} cy={50} r={50} fill={sliceColor(i)} />;
        return <path key={i} d={`M50 50 L${point(from)} A50 50 0 ${share > 50 ? 1 : 0} 1 ${point(used)} Z`} fill={sliceColor(i)} />;
      })}
    </svg>
  );
}
