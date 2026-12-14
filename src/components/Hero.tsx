import type { CSSProperties } from "react";
import { CalendarDays, Droplets, Snowflake, Sun, Thermometer, Wind } from "lucide-react";
import { feelsLike, severityLabel } from "@/lib/coldpulse";
import { countdownParts, pad2 } from "@/lib/client";
import type { Snapshot } from "@/lib/types";
import { WeatherIcon } from "./WeatherIcon";

export function Hero({ snapshot, now }: { snapshot: Snapshot; now: Date | null }) {
  const today = snapshot.days.find((day) => day.isToday) ?? snapshot.days[0];
  const station = snapshot.hkoStation;
  const humidity = snapshot.humidity;
  const windKmh = today?.windKmh ?? 0;
  const feels = station ? feelsLike(station.temp, windKmh, humidity ?? 70, snapshot.mode) : null;
  const front = snapshot.coldFront;
  const parts = front && now ? countdownParts(front.date, now) : null;
  const progress = front && parts ? Math.min(0.97, Math.max(0.05, 1 - parts.totalHours / (24 * 7))) : 0.4;
  const coldest = snapshot.stations[0];
  const warmest = snapshot.stations[snapshot.stations.length - 1];

  return (
    <section className="hero" id="surge" aria-labelledby="surge-title">
      <div className="glass hero__now reveal">
        <div>
          <p className="eyebrow">
            <Snowflake size={13} aria-hidden />
            香港天文台 · 實時觀測
          </p>
          <div className="now">
            <span className="now__figure">
              <span className="now__num" data-testid="hero-temp">
                {station ? Math.round(station.temp) : "--"}
              </span>
              <span className="now__unit">°C</span>
            </span>
            <div className="now__side">
              <span className="now__cond">
                <WeatherIcon icon={today?.icon ?? 50} weather={today?.weather ?? ""} size={20} />
                {today?.weather?.replace(/。$/, "") ?? "天氣資料更新中"}
              </span>
              <div className="now__chips">
                {humidity !== null && (
                  <span className="chip">
                    <Droplets size={12} aria-hidden /> 濕度 {humidity}%
                  </span>
                )}
                {today?.wind && (
                  <span className="chip">
                    <Wind size={12} aria-hidden /> {today.wind.replace(/。$/, "")}
                  </span>
                )}
                {feels !== null && (
                  <span className="chip chip--accent">
                    <Thermometer size={12} aria-hidden /> 體感 {feels}°C
                  </span>
                )}
                {snapshot.uv && (
                  <span className="chip">
                    <Sun size={12} aria-hidden /> 紫外線 {snapshot.uv.value} · {snapshot.uv.desc}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <dl className="hero__read">
          <div className="read">
            <dt className="read__k">全港實時溫差</dt>
            <dd className="read__v">
              {coldest && warmest ? `${coldest.temp}–${warmest.temp}` : "—"}
              <small>°C</small>
            </dd>
          </div>
          <div className="read">
            <dt className="read__k">最凍測站</dt>
            <dd className="read__v">
              {coldest ? `${coldest.place} ${coldest.temp}` : "—"}
              <small>°C</small>
            </dd>
          </div>
          <div className="read">
            <dt className="read__k">{today?.isToday ? "今日預測" : "預報首日"}</dt>
            <dd className="read__v">
              {today ? `${today.min}–${today.max}` : "—"}
              <small>°C</small>
            </dd>
          </div>
        </dl>
      </div>

      <aside className="glass countdown reveal reveal--2" aria-labelledby="surge-title">
        <div className="countdown__head">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }} id="surge-title">
            <Snowflake size={14} aria-hidden />
            {parts?.arrived ? "冷鋒已抵港" : "冷鋒抵港倒數"}
          </span>
          {front ? (
            <span className="sev" data-level={front.severity >= 50 ? "high" : "mid"} data-testid="severity-chip">
              {severityLabel(front.severity)} · {front.severity}
            </span>
          ) : (
            <span className="sev" data-level="mid">
              平穩
            </span>
          )}
        </div>

        {front ? (
          <>
            <div className="count" data-testid="countdown" aria-live="off">
              <div className="count__unit">
                <span className="count__num" data-testid="countdown-days">
                  {parts ? pad2(parts.days) : "--"}
                </span>
                <span className="count__lbl">日</span>
              </div>
              <span className="count__sep">:</span>
              <div className="count__unit">
                <span className="count__num">{parts ? pad2(parts.hours) : "--"}</span>
                <span className="count__lbl">時</span>
              </div>
              <span className="count__sep">:</span>
              <div className="count__unit">
                <span className="count__num">{parts ? pad2(parts.minutes) : "--"}</span>
                <span className="count__lbl">分</span>
              </div>
            </div>

            <div>
              <div className="rail" style={{ "--progress": `${(progress * 100).toFixed(1)}%` } as CSSProperties}>
                <div className="rail__mass" />
                <span className="rail__pin" aria-hidden>
                  <Snowflake size={13} />
                </span>
              </div>
              <div className="rail__scale">
                <span>華南內陸</span>
                <span>廣東沿岸</span>
                <span>香港</span>
              </div>
            </div>

            <p className="countdown__foot">
              <CalendarDays size={13} aria-hidden style={{ color: "var(--ice)", flex: "0 0 auto" }} />
              <span>
                <b>
                  {front.weekday} {front.label}
                </b>{" "}
                日間抵港 · {front.basis} · 最低見 {front.troughMin}°C
              </span>
            </p>
          </>
        ) : (
          <div className="countdown__foot" style={{ flexDirection: "column", alignItems: "flex-start", gap: 8 }}>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>未來 9 日未見明顯冷鋒</p>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: 12 }}>
              氣溫走勢平穩，最低 {snapshot.days.length ? Math.min(...snapshot.days.map((d) => d.min)) : "—"}°C。
            </p>
          </div>
        )}
      </aside>
    </section>
  );
}
