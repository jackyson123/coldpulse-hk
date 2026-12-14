import { ArrowDown } from "lucide-react";
import type { ColdFrontPlan, DayForecast } from "@/lib/types";
import { WeatherIcon } from "./WeatherIcon";

export function DayStrip({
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
  return (
    <div className="strip" role="group" aria-label="未來九天預報">
      {days.map((day, index) => {
        const prev = index > 0 ? days[index - 1] : null;
        const drop = prev ? Math.max(prev.max - day.max, prev.min - day.min) : 0;
        const isFront = front?.index === index;
        return (
          <button
            key={day.date}
            type="button"
            className={`day${isFront ? " day--front" : ""}`}
            aria-pressed={index === activeIndex}
            onClick={() => onActive(index)}
            data-testid={`day-${day.date}`}
          >
            <span className="day__week">{day.weekday}</span>
            <span className="day__date">{day.label}</span>
            <span className="day__icon">
              <WeatherIcon icon={day.icon} weather={day.weather} size={22} />
            </span>
            <span className="day__temp">
              <b>{day.min}°</b>
              <span>{day.max}°</span>
            </span>
            {drop >= 2 ? (
              <span className="day__drop">
                <ArrowDown size={10} style={{ display: "inline", verticalAlign: "-1px" }} aria-hidden /> 跌 {drop}°
              </span>
            ) : (
              <span className="day__drop" style={{ color: "var(--muted)" }}>
                {day.minRh}–{day.maxRh}%
              </span>
            )}
            <span className="day__wind">{day.wind.replace(/。$/, "")}</span>
          </button>
        );
      })}
    </div>
  );
}
