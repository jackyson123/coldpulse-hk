"use client";

import { useEffect, useState } from "react";
import { Baby, HeartHandshake, Layers, Shirt, Snowflake, Sparkles, Umbrella, User, Wind } from "lucide-react";
import { AUDIENCE_MODES, outfitAdvice } from "@/lib/coldpulse";
import { browserStorage, readAudienceMode, writeAudienceMode } from "@/lib/preferences";
import type { AudienceMode, Snapshot } from "@/lib/types";

const LAYER_ICONS = {
  base: Shirt,
  mid: Layers,
  shell: Wind,
  extras: Snowflake,
  shield: Umbrella,
};

const AUDIENCE_OPTIONS: { mode: AudienceMode; icon: typeof User }[] = [
  { mode: "adult", icon: User },
  { mode: "elderly", icon: HeartHandshake },
  { mode: "children", icon: Baby },
];

export function OutfitGuide({ snapshot }: { snapshot: Snapshot }) {
  // 穿衣對象 (成人 / 長者 / 小童): read after mount so first render matches
  // the server HTML, then remembered on this device via localStorage.
  const [audience, setAudience] = useState<AudienceMode>("adult");

  useEffect(() => {
    setAudience(readAudienceMode(browserStorage()));
  }, []);

  const chooseAudience = (mode: AudienceMode) => {
    setAudience(mode);
    writeAudienceMode(browserStorage(), mode);
  };

  const front = snapshot.coldFront;
  const frontDay = front ? snapshot.days[front.index] : null;
  const today = snapshot.days.find((d) => d.isToday) ?? snapshot.days[0];

  const target = frontDay ?? today;
  const windForce = Math.max(frontDay?.windForce ?? 0, today?.windForce ?? 0);
  const minTemp = Math.round(front ? front.troughMin : (target?.min ?? 18));
  const raining = /雨/.test(target?.weather ?? "");
  const advice = outfitAdvice(minTemp, windForce, raining, audience);
  const onLayers = advice.layers.filter((layer) => layer.on);
  const audienceLabel = AUDIENCE_MODES[audience].label;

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
          長者／小童模式會下調保暖門檻（大約多一層），選擇會記喺呢部裝置。
        </p>
      </div>

      <div className="controls" style={{ marginBottom: 12 }}>
        <span className="controls__label" id="audience-label">
          穿衣對象
        </span>
        <div className="seg" role="group" aria-labelledby="audience-label">
          {AUDIENCE_OPTIONS.map(({ mode, icon: Icon }) => (
            <button
              key={mode}
              type="button"
              aria-pressed={audience === mode}
              onClick={() => chooseAudience(mode)}
              data-testid={`audience-${mode}`}
            >
              <Icon size={13} aria-hidden style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
              {AUDIENCE_MODES[mode].label}
              {mode !== "adult" && `（門檻 −${AUDIENCE_MODES[mode].warmthOffsetC}°C）`}
            </button>
          ))}
        </div>
      </div>

      <div className="glass outfit">
        <div className="outfit__lead">
          <span className="outfit__tier">
            <Sparkles size={11} aria-hidden /> {advice.title}
            {audience !== "adult" && ` · ${audienceLabel}模式`}
          </span>
          <h3 className="outfit__title">預計最低 {minTemp}°C</h3>
          <p className="outfit__summary">{advice.summary}</p>
          {advice.audienceNote && (
            <p className="outfit__audience" data-testid="audience-note">
              {advice.audienceNote}屬一般穿衣參考，唔代替醫護建議。
            </p>
          )}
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
