import { durationText } from '@/lib/model';

export default function SampleFrames({ id, duration }: { id: string; duration: number }) {
  return (
    <div className="frames-grid">
      {[10, 50, 90].map((percent, index) => (
        <figure key={percent}>
          <img src={`/api/videos/${id}/thumb?n=${index}`} alt={`Video frame at around ${percent}%`} loading="lazy" />
          <figcaption>{percent}% · {durationText(duration * percent / 100)}</figcaption>
        </figure>
      ))}
    </div>
  );
}
