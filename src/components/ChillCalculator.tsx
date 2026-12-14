"use client";

import { useState } from "react";
import { SlidersHorizontal, Thermometer, Wind } from "lucide-react";
import { feelsLike } from "@/lib/coldpulse";
import type { Snapshot } from "@/lib/types";

const FORCE_LIMITS = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];

export function beaufortFromKmh(kmh: number): number {
  let force = 0;
  for (let i = 0; i < FORCE_LIMITS.length; i += 1) {
    if (kmh > FORCE_LIMITS[i]) force = i + 1;
  }
  return Math.min(force, 12);
}

export function ChillCalculator({ snapshot }: { snapshot: Snapshot }) {
  const today = snapshot.days.find((d) => d.isToday) ?? snapshot.days[0];
  const front = snapshot.coldFront;
  const frontDay = front ? snapshot.days[front.index] : null;
  const initialTemp = front ? front.troughMin : Math.round(today?.min ?? 18);
  const initialWind = front ? Math.max(18, frontDay?.windKmh ?? 20) : Math.max(8, today?.windKmh ?? 20);

  const [temp, setTemp] = useState(initialTemp);
  const [wind, setWind] = useState(initialWind);

  const feels = feelsLike(temp, wind, snapshot.humidity ?? 70, snapshot.mode);
  const diff = Math.round((feels - temp) * 10) / 10;
  const force = beaufortFromKmh(wind);

  const presets = [
    today
      ? { key: "hko", label: `天文台實測 ${Math.round(snapshot.hkoStation?.temp ?? temp)}°`, temp: Math.round(snapshot.hkoStation?.temp ?? temp), wind: Math.max(8, today.windKmh) }
      : null,
    snapshot.stations[0]
      ? { key: "cold", label: `${snapshot.stations[0].place} ${snapshot.stations[0].temp}°`, temp: snapshot.stations[0].temp, wind: Math.max(8, today?.windKmh ?? 20) }
      : null,
    front && frontDay
      ? { key: "front", label: `冷鋒日預測 ${front.troughMin}°`, temp: front.troughMin, wind: Math.max(15, frontDay.windKmh) }
      : null,
  ].filter(Boolean) as { key: string; label: string; temp: number; wind: number }[];

  return (
    <section className="section" id="chill" aria-labelledby="chill-title">
      <div className="section__head">
        <h2 className="section__title" id="chill-title">
          <SlidersHorizontal size={20} aria-hidden />
          體感風寒計算機
          <span>Wind Chill</span>
        </h2>
        <p className="section__note">拉動氣溫同風速，睇下北風吹埋嚟實際有幾凍。風寒指數採用 JAG/TI 標準公式。</p>
      </div>

      <div className="glass tool">
        <div className="chill-out">
          <span className="chill-out__label">你的體感溫度</span>
          <div className="chill-out__value" data-testid="chill-value">
            {feels}
            <small>°C</small>
          </div>
          <span className="chill-out__delta" data-testid="chill-delta">
            {diff === 0
              ? `與氣溫相同（${temp}°C）`
              : diff < 0
                ? `比實際氣溫低 ${Math.abs(diff)}°C · 風寒效應`
                : `比實際氣溫高 ${diff}°C · 濕熱體感`}
          </span>
          <span className="chill-out__tip">
            {wind < 5
              ? "幾乎無風，體感同溫度接近。"
              : force >= 6
                ? "強風級數，長時間戶外要防風，否則體感急降。"
                : `風約蒲福氏 ${force} 級，風越大體感跌得越快。`}
          </span>
        </div>

        <div className="sliders">
          <div className="slider">
            <label htmlFor="chill-temp">
              <span>
                <Thermometer size={12} style={{ display: "inline", verticalAlign: "-1px" }} aria-hidden /> 氣溫
              </span>
              <b>{temp}°C</b>
            </label>
            <input
              id="chill-temp"
              type="range"
              min={0}
              max={35}
              step={1}
              value={temp}
              onChange={(event) => setTemp(Number(event.target.value))}
              aria-label="氣溫（攝氏）"
              data-testid="chill-temp"
            />
          </div>
          <div className="slider">
            <label htmlFor="chill-wind">
              <span>
                <Wind size={12} style={{ display: "inline", verticalAlign: "-1px" }} aria-hidden /> 風速
              </span>
              <b>
                {wind} <span style={{ fontSize: 11, color: "var(--muted)" }}>km/h · {force} 級</span>
              </b>
            </label>
            <input
              id="chill-wind"
              type="range"
              min={0}
              max={80}
              step={1}
              value={wind}
              onChange={(event) => setWind(Number(event.target.value))}
              aria-label="風速（公里每小時）"
              data-testid="chill-wind"
            />
          </div>
          <p style={{ margin: 0, fontSize: 11, color: "var(--muted)" }}>
            預設值＝{front ? `冷鋒日（${front.weekday}）預計最低溫同風力` : "今日預報最低溫同風力"}，可以自己拉。
          </p>
          <div className="presets">
            {presets.map((preset) => (
              <button
                key={preset.key}
                type="button"
                className="preset"
                onClick={() => {
                  setTemp(preset.temp);
                  setWind(preset.wind);
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
