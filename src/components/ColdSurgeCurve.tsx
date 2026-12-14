import { useMemo } from "react";
import { ArrowDownRight, Droplets, Snowflake, Wind } from "lucide-react";
import { bandPath, pointsFor, smoothPath, ticks, xAt, yAt, type ChartBox } from "@/lib/chart";
import { hkDate } from "@/lib/client";
import { useMediaQuery } from "@/lib/useMediaQuery";
import type { ColdFrontPlan, DayForecast } from "@/lib/types";
import { WeatherIcon } from "./WeatherIcon";

export function ColdSurgeCurve({
  days,
  front,
  activeIndex,
  onActive,
}: {
  days: DayForecast[];
  front: ColdFrontPlan | null;
  activeIndex: number;
  onActive: (index: number) => void;
}) {
  const narrow = useMediaQuery("(max-width: 720px)");
  const W = narrow ? 392 : 760;
  const H = narrow ? 248 : 300;

  const box = useMemo<ChartBox>(() => {
    const max = Math.max(...days.map((d) => d.max));
    const min = Math.min(...days.map((d) => d.min));
    return {
      width: W,
      height: H,
      padLeft: narrow ? 30 : 36,
      padRight: narrow ? 24 : 18,
      padTop: narrow ? 30 : 34,
      padBottom: narrow ? 34 : 46,
      yMin: Math.floor((min - 2) / 2) * 2,
      yMax: Math.ceil((max + 2) / 2) * 2,
    };
  }, [days, W, H, narrow]);

  const maxVals = days.map((d) => d.max);
  const minVals = days.map((d) => d.min);
  const maxPoints = pointsFor(maxVals, box);
  const minPoints = pointsFor(minVals, box);
  const gridTicks = ticks(box.yMin, box.yMax, narrow ? 6 : 4).filter((tick) => tick >= box.yMin && tick <= box.yMax);
  const active = days[activeIndex] ?? days[0];
  const prev = activeIndex > 0 ? days[activeIndex - 1] : null;
  const dropMax = prev ? prev.max - active.max : 0;
  const dropMin = prev ? prev.min - active.min : 0;
  const frontX = front ? xAt(front.index, days.length, box) : null;
  const frontPillX = frontX === null ? 0 : Math.min(W - box.padRight - 50, Math.max(box.padLeft, frontX - 25));

  const handlePointer = (event: React.PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const x = ((event.clientX - rect.left) / rect.width) * W;
    const usable = W - box.padLeft - box.padRight;
    const ratio = (x - box.padLeft) / usable;
    const index = Math.round(ratio * (days.length - 1));
    onActive(Math.min(days.length - 1, Math.max(0, index)));
  };

  const activeX = xAt(days.indexOf(active), days.length, box);
  const labelSize = narrow ? 11.5 : 10.5;
  const dateSize = narrow ? 11 : 9.5;

  return (
    <div className="glass curve-card reveal reveal--2">
      <div className="curve-top">
        <div className="legend">
          <span className="legend__item">
            <span className="legend__swatch" /> 日間最高溫
          </span>
          <span className="legend__item">
            <span className="legend__swatch legend__swatch--min" /> 晚間最低溫
          </span>
          <span className="legend__item">
            <span className="legend__swatch legend__swatch--front" /> 冷鋒抵港
          </span>
        </div>
        <span className="chip" style={{ fontSize: 11 }}>
          <Snowflake size={11} aria-hidden /> 拖動或點擊圖表睇每日詳情
        </span>
      </div>

      <svg
        className="curve"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`未來 ${days.length} 日氣溫走勢，最高 ${Math.max(...maxVals)}°C，最低 ${Math.min(...minVals)}°C`}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        data-testid="surge-curve"
      >
        <defs>
          <linearGradient id="cp-band" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5ee7ff" stopOpacity="0.3" />
            <stop offset="55%" stopColor="#3fa8d8" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#1b6d92" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="cp-max" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#bff2ff" />
            <stop offset="48%" stopColor="#5ee7ff" />
            <stop offset="100%" stopColor="#7fd0ff" />
          </linearGradient>
        </defs>

        {gridTicks.map((tick) => (
          <g key={tick}>
            <line
              className="curve__grid"
              x1={box.padLeft}
              x2={W - box.padRight}
              y1={yAt(tick, box)}
              y2={yAt(tick, box)}
            />
            <text
              x={box.padLeft - (narrow ? 6 : 9)}
              y={yAt(tick, box) + 3.5}
              textAnchor="end"
              style={{ fontSize: labelSize }}
            >
              {tick}°
            </text>
          </g>
        ))}

        <path className="curve__area" d={bandPath(maxVals, minVals, box)} fill="url(#cp-band)" />
        <path className="curve__min draw" d={smoothPath(minPoints)} />
        <path className="curve__max draw" d={smoothPath(maxPoints)} />

        {frontX !== null && (
          <g>
            <line className="curve__front" x1={frontX} x2={frontX} y1={box.padTop - 10} y2={H - box.padBottom + 4} />
            <rect className="curve__front-pill" x={frontPillX} y={box.padTop - 27} width={50} height={18} rx={9} />
            <text
              x={frontPillX + 25}
              y={box.padTop - 14}
              textAnchor="middle"
              style={{ fill: "#cdf3ff", fontSize: narrow ? 11 : 10.5, letterSpacing: "0.08em" }}
            >
              冷鋒
            </text>
          </g>
        )}

        {maxPoints.map((point, index) => (
          <circle
            key={`max-${days[index].date}`}
            cx={point.x}
            cy={point.y}
            r={index === activeIndex ? 5 : 3}
            fill={index === activeIndex ? "#ffffff" : "#8fe9ff"}
            stroke={index === activeIndex ? "#5ee7ff" : "none"}
            strokeWidth={2}
          />
        ))}
        {minPoints.map((point, index) => (
          <circle
            key={`min-${days[index].date}`}
            cx={point.x}
            cy={point.y}
            r={index === activeIndex ? 4 : 2.5}
            fill={index === activeIndex ? "#eaf7ff" : "#6f9cc4"}
          />
        ))}

        <line
          x1={activeX}
          x2={activeX}
          y1={box.padTop - 6}
          y2={H - box.padBottom + 2}
          stroke="rgba(234,247,255,0.28)"
          strokeWidth={1}
        />

        {days.map((day, index) => {
          const x = xAt(index, days.length, box);
          const isActive = index === activeIndex;
          return (
            <g key={`label-${day.date}`}>
              <text
                x={x}
                y={H - box.padBottom + (narrow ? 18 : 22)}
                textAnchor="middle"
                style={{
                  fill: isActive ? "#ffffff" : day.isToday ? "#8fe9ff" : "#93aec4",
                  fontSize: labelSize,
                }}
              >
                {narrow ? day.weekday.replace("星期", "週") : day.weekday}
              </text>
              <text
                x={x}
                y={H - box.padBottom + (narrow ? 31 : 36)}
                textAnchor="middle"
                style={{ fill: isActive ? "#b9dcf0" : "#6d879c", fontSize: dateSize }}
              >
                {hkDate(day.date)}
              </text>
              {day.isToday && <circle cx={x} cy={H - box.padBottom + 2} r={2.4} className="curve__today" />}
            </g>
          );
        })}
      </svg>

      <div className="detail" data-testid="day-detail">
        <div className="detail__date">
          <span className="detail__week">{active.weekday}</span>
          <span className="detail__day">
            {active.label}
            {active.isToday ? " · 今日" : ""}
          </span>
          <WeatherIcon icon={active.icon} weather={active.weather} size={20} />
        </div>
        <p className="detail__weather">{active.weather}</p>
        <div className="detail__metrics">
          <span>
            最低 <b>{active.min}°</b>
          </span>
          <span>
            最高 <b>{active.max}°</b>
          </span>
          {prev && (
            <span style={{ color: dropMax > 0 ? "#8fe9ff" : "var(--muted)" }}>
              <ArrowDownRight size={11} style={{ display: "inline", verticalAlign: "-1px" }} aria-hidden /> 較前一日{" "}
              <b>{dropMax > 0 ? `-${dropMax}` : "0"}°</b>
              {dropMin > 0 ? ` / 夜間 -${dropMin}°` : ""}
            </span>
          )}
          <span>
            <Droplets size={11} style={{ display: "inline", verticalAlign: "-1px" }} aria-hidden />{" "}
            <b>
              {active.minRh}–{active.maxRh}%
            </b>
          </span>
          <span>
            <Wind size={11} style={{ display: "inline", verticalAlign: "-1px" }} aria-hidden />{" "}
            {active.wind.replace(/。$/, "")}
          </span>
        </div>
      </div>
    </div>
  );
}
