"use client";

import { useEffect, useMemo, useState } from "react";
import { MapPin, Snowflake, Star, Wind, X } from "lucide-react";
import { stableCompare } from "@/lib/client";
import { STATIONS, feelsLike } from "@/lib/coldpulse";
import { browserStorage, readFavouriteStation, writeFavouriteStation } from "@/lib/preferences";
import type { DayForecast, Region, Snapshot, StationReading } from "@/lib/types";

type SortKey = "cold" | "warm" | "name";
const REGIONS: (Region | "全部")[] = ["全部", "香港島", "九龍", "新界", "離島"];

export function DistrictGrid({ snapshot }: { snapshot: Snapshot }) {
  const [region, setRegion] = useState<Region | "全部">("全部");
  const [sort, setSort] = useState<SortKey>("cold");
  // 「我嘅地區」: read after mount (localStorage is client-only, and reading it
  // during first render would mismatch the server HTML).
  const [favourite, setFavourite] = useState<string | null>(null);

  useEffect(() => {
    setFavourite(readFavouriteStation(browserStorage(), Object.keys(STATIONS)));
  }, []);

  const toggleFavourite = (place: string) => {
    const next = favourite === place ? null : place;
    setFavourite(next);
    writeFavouriteStation(browserStorage(), next);
  };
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

  const favouriteStation = favourite ? (all.find((station) => station.place === favourite) ?? null) : null;
  const favouriteRank = favouriteStation
    ? [...all].sort((a, b) => a.temp - b.temp).findIndex((station) => station.place === favouriteStation.place) + 1
    : null;

  return (
    <section className="section" id="districts" aria-labelledby="districts-title">
      <div className="section__head">
        <h2 className="section__title" id="districts-title">
          <Snowflake size={20} aria-hidden />
          分區實時溫差
          <span>Districts</span>
        </h2>
        <p className="section__note">
          {all.length} 個天文台氣象站即時讀數，覆蓋全港 18 區；溫差 = 該站減天文台總部。撳星標記「我嘅地區」，會記喺呢部裝置，下次開自動置頂。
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

      {favourite && (
        <article className="my-district" data-testid="my-district" aria-label={`我嘅地區：${favourite}`}>
          <div className="my-district__main">
            <span className="my-district__label">
              <Star size={12} aria-hidden fill="currentColor" /> 我嘅地區
            </span>
            <span className="my-district__place">
              <MapPin size={15} aria-hidden /> {favourite}
            </span>
            <span className="my-district__meta">
              {favouriteStation
                ? `${favouriteStation.district} · ${favouriteStation.region} · 體感 ${feelsFor(favouriteStation)}°C${
                    hkoTemp === null
                      ? ""
                      : ` · 較天文台總部 ${favouriteStation.temp - hkoTemp > 0 ? "+" : ""}${favouriteStation.temp - hkoTemp}°`
                  }${favouriteRank ? ` · 全港第 ${favouriteRank} 凍` : ""}`
                : "呢站暫時無讀數，星標會保留，下次更新再顯示。"}
            </span>
          </div>
          {favouriteStation && (
            <div className="my-district__temp" data-testid="my-district-temp">
              {favouriteStation.temp}
              <span>°C</span>
            </div>
          )}
          <button
            type="button"
            className="my-district__clear"
            onClick={() => toggleFavourite(favourite)}
            aria-label={`取消標記我嘅地區：${favourite}`}
            data-testid="my-district-clear"
          >
            <X size={13} aria-hidden /> 取消標記
          </button>
        </article>
      )}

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
          const isFavourite = favourite === station.place;
          return (
            <article key={station.place} className={`stn${isCold ? " stn--cold" : ""}${isFavourite ? " stn--fav" : ""}`}>
              <div className="stn__top">
                <span className="stn__place">
                  {station.place}
                  {isFavourite && <span className="stn__fav-tag">我嘅地區</span>}
                </span>
                <span className="stn__top-right">
                  {delta !== null && (
                    <span className="stn__delta" data-cold={delta < 0}>
                      {delta > 0 ? `+${delta}` : delta === 0 ? "±0" : delta}°
                    </span>
                  )}
                  <button
                    type="button"
                    className="stn__fav"
                    aria-pressed={isFavourite}
                    aria-label={isFavourite ? `取消標記我嘅地區：${station.place}` : `標記為我嘅地區：${station.place}`}
                    title={isFavourite ? "取消標記我嘅地區" : "標記為我嘅地區"}
                    onClick={() => toggleFavourite(station.place)}
                    data-testid={`fav-${station.place}`}
                  >
                    <Star size={14} aria-hidden fill={isFavourite ? "currentColor" : "none"} />
                  </button>
                </span>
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
