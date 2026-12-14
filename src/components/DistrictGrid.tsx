"use client";

import { useMemo, useState } from "react";
import { Snowflake, Wind } from "lucide-react";
import { stableCompare } from "@/lib/client";
import { feelsLike } from "@/lib/coldpulse";
import type { DayForecast, Region, Snapshot, StationReading } from "@/lib/types";

type SortKey = "cold" | "warm" | "name";
const REGIONS: (Region | "全部")[] = ["全部", "香港島", "九龍", "新界", "離島"];

export function DistrictGrid({ snapshot }: { snapshot: Snapshot }) {
  const [region, setRegion] = useState<Region | "全部">("全部");
  const [sort, setSort] = useState<SortKey>("cold");
  const today: DayForecast | undefined = snapshot.days.find((d) => d.isToday) ?? snapshot.days[0];
  const windKmh = today?.windKmh ?? 0;
  const hkoTemp = snapshot.hkoStation?.temp ?? null;

  const stations = useMemo(() => {
    const filtered = snapshot.stations.filter((station) => region === "全部" || station.region === region);
    const sorted = [...filtered];
    if (sort === "cold") sorted.sort((a, b) => a.temp - b.temp || stableCompare(a.place, b.place));
    if (sort === "warm") sorted.sort((a, b) => b.temp - a.temp || stableCompare(a.place, b.place));
    if (sort === "name") sorted.sort((a, b) => stableCompare(a.district, b.district) || a.temp - b.temp);
    return sorted;
  }, [snapshot.stations, region, sort]);

  const all = snapshot.stations;
  const min = all.length ? all[0].temp : 0;
  const max = all.length ? all[all.length - 1].temp : 1;
  const span = Math.max(max - min, 1);
  const podium = stations.slice(0, 3);

  const feelsFor = (station: StationReading) => Math.round(feelsLike(station.temp, windKmh, snapshot.humidity ?? 70, snapshot.mode));

  return (
    <section className="section" id="districts" aria-labelledby="districts-title">
      <div className="section__head">
        <h2 className="section__title" id="districts-title">
          <Snowflake size={20} aria-hidden />
          分區實時溫差
          <span>Districts</span>
        </h2>
        <p className="section__note">
          {all.length} 個天文台氣象站即時讀數，覆蓋全港 18 區；溫差 = 該站減天文台總部。
        </p>
      </div>

      <div className="controls" style={{ marginBottom: 12 }}>
        <div className="seg" role="group" aria-label="地區篩選">
          {REGIONS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={region === item}
              onClick={() => setRegion(item)}
              data-testid={`region-${item}`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="排序">
          <button type="button" aria-pressed={sort === "cold"} onClick={() => setSort("cold")}>
            最凍優先
          </button>
          <button type="button" aria-pressed={sort === "warm"} onClick={() => setSort("warm")}>
            最暖優先
          </button>
          <button type="button" aria-pressed={sort === "name"} onClick={() => setSort("name")}>
            按區
          </button>
        </div>
      </div>

      <div className="podium">
        {podium.map((station, index) => (
          <article className="podium__card" key={station.place}>
            <div className="podium__rank">冷極 {["01", "02", "03"][index]}</div>
            <div className="podium__place">{station.place}</div>
            <div className="podium__meta">
              {station.district} · 體感 {feelsFor(station)}°C
            </div>
            <div className="podium__temp">
              {station.temp}
              <span style={{ fontSize: 15, color: "var(--frost)" }}>°C</span>
            </div>
          </article>
        ))}
      </div>

      <div className="stations" data-testid="station-grid">
        {stations.map((station) => {
          const delta = hkoTemp === null ? null : station.temp - hkoTemp;
          const feels = feelsFor(station);
          const width = Math.max(8, ((station.temp - min) / span) * 100);
          const isCold = station.temp <= min + 1;
          return (
            <article key={station.place} className={`stn${isCold ? " stn--cold" : ""}`}>
              <div className="stn__top">
                <span className="stn__place">{station.place}</span>
                {delta !== null && (
                  <span className="stn__delta" data-cold={delta < 0}>
                    {delta > 0 ? `+${delta}` : delta === 0 ? "±0" : delta}°
                  </span>
                )}
              </div>
              <div className="stn__figures">
                <span className="stn__temp">{station.temp}°</span>
                {feels !== station.temp && (
                  <span className="stn__feels">
                    <Wind size={10} aria-hidden /> <b>{feels}°</b> 體感
                  </span>
                )}
              </div>
              <div className="stn__bar">
                <span className="stn__fill" style={{ width: `${width}%` }} />
              </div>
              <div className="stn__dist">
                {station.district} · {station.region}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
