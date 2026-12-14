import { Layers, Shirt, Snowflake, Sparkles, Umbrella, Wind } from "lucide-react";
import { outfitAdvice } from "@/lib/coldpulse";
import type { Snapshot } from "@/lib/types";

const LAYER_ICONS = {
  base: Shirt,
  mid: Layers,
  shell: Wind,
  extras: Snowflake,
  shield: Umbrella,
};

export function OutfitGuide({ snapshot }: { snapshot: Snapshot }) {
  const front = snapshot.coldFront;
  const frontDay = front ? snapshot.days[front.index] : null;
  const today = snapshot.days.find((d) => d.isToday) ?? snapshot.days[0];

  const target = frontDay ?? today;
  const windForce = Math.max(frontDay?.windForce ?? 0, today?.windForce ?? 0);
  const minTemp = Math.round(front ? front.troughMin : (target?.min ?? 18));
  const raining = /雨/.test(target?.weather ?? "");
  const advice = outfitAdvice(minTemp, windForce, raining);
  const onLayers = advice.layers.filter((layer) => layer.on);

  return (
    <section className="section" id="outfit" aria-labelledby="outfit-title">
      <div className="section__head">
        <h2 className="section__title" id="outfit-title">
          <Shirt size={20} aria-hidden />
          洋蔥式穿衣指南
          <span>Layering</span>
        </h2>
        <p className="section__note">
          {front
            ? `以冷鋒日（${front.weekday}）預計最低 ${front.troughMin}°C 同預報風力計算嘅出門方案。`
            : `以今日最低 ${today?.min ?? "—"}°C 同預報風力計算嘅出門方案。`}
        </p>
      </div>

      <div className="glass outfit">
        <div className="outfit__lead">
          <span className="outfit__tier">
            <Sparkles size={11} aria-hidden /> {advice.title}
          </span>
          <h3 className="outfit__title">預計最低 {minTemp}°C</h3>
          <p className="outfit__summary">{advice.summary}</p>
          <p className="outfit__tip">{advice.tip}</p>
          <p className="outfit__summary" style={{ fontSize: 12, color: "var(--muted)" }}>
            必帶 {onLayers.length} 件 · {onLayers.map((layer) => layer.name).join("、")}
          </p>
        </div>
        <div className="layers">
          {advice.layers.map((layer) => {
            const Icon = LAYER_ICONS[layer.key] ?? Shirt;
            return (
              <div className="layer" key={layer.key} data-on={layer.on} data-testid={`layer-${layer.key}`}>
                <span className="layer__icon">
                  <Icon size={16} aria-hidden />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className="layer__name">
                    {layer.name}
                    {layer.on && <em>必帶</em>}
                  </div>
                  <div className="layer__detail">{layer.detail}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
