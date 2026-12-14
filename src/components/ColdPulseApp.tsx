"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, Flame, Github, RefreshCw, Snowflake, TrendingDown } from "lucide-react";
import { hkTime } from "@/lib/client";
import type { Snapshot } from "@/lib/types";
import { ChillCalculator } from "./ChillCalculator";
import { ColdSurgeCurve } from "./ColdSurgeCurve";
import { DayStrip } from "./DayStrip";
import { DistrictGrid } from "./DistrictGrid";
import { Hero } from "./Hero";
import { OutfitGuide } from "./OutfitGuide";
import { Warnings } from "./Warnings";

const NAV = [
  { id: "surge", label: "冷鋒倒數" },
  { id: "outlook", label: "9 日走勢" },
  { id: "districts", label: "分區溫差" },
  { id: "chill", label: "體感計算" },
  { id: "outfit", label: "穿衣指南" },
];

export function ColdPulseApp({ initial }: { initial: Snapshot }) {
  const [snapshot, setSnapshot] = useState<Snapshot>(initial);
  const [now, setNow] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeNav, setActiveNav] = useState("surge");
  const [activeIndex, setActiveIndex] = useState(() => {
    const frontIndex = initial.coldFront?.index;
    if (typeof frontIndex === "number") return frontIndex;
    const today = initial.days.findIndex((day) => day.isToday);
    return today >= 0 ? today : 0;
  });

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await fetch("/api/coldpulse", { cache: "no-store" });
      if (response.ok) {
        const next = (await response.json()) as Snapshot;
        if (next?.days?.length) setSnapshot(next);
      }
    } catch {
      /* keep the snapshot already on screen */
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(refresh, 300_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  useEffect(() => {
    const sections = NAV.map((item) => document.getElementById(item.id)).filter(Boolean) as HTMLElement[];
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActiveNav(visible.target.id);
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0.05, 0.3, 0.6] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const stale = snapshot.source === "cached" || snapshot.staleSince;
  const extreme = useMemo(() => {
    if (snapshot.mode === "heat") {
      const hottest = snapshot.days.length ? Math.max(...snapshot.days.map((day) => day.max)) : null;
      return { tone: "warm" as const, text: `酷熱預警：未來 9 日最高 ${hottest}°C，高濕下體感再高一兩度，戶外活動記住補水。` };
    }
    if (snapshot.coldFront && snapshot.coldFront.troughMin <= 12) {
      return {
        tone: "cold" as const,
        text: `${snapshot.coldFront.weekday}早上跌至 ${snapshot.coldFront.troughMin}°C，新界內陸再低一兩度，記得預備保暖衣物。`,
      };
    }
    if (snapshot.coldFront && snapshot.coldFront.severity >= 40) {
      return {
        tone: "cold" as const,
        text: `冷鋒${snapshot.coldFront.weekday}抵港，氣溫累積跌 ${snapshot.coldFront.cumulativeDrop}°C，早晚明顯轉涼。`,
      };
    }
    return null;
  }, [snapshot]);

  const lowest = useMemo(
    () => (snapshot.days.length ? Math.min(...snapshot.days.map((day) => day.min)) : null),
    [snapshot.days],
  );

  return (
    <>
      <div className="sky" aria-hidden>
        <span className="sky__blob sky__blob--a" />
        <span className="sky__blob sky__blob--b" />
        <span className="sky__blob sky__blob--c" />
      </div>

      <div className="shell" data-mode={snapshot.mode}>
        <header className="topbar">
          <div className="brand">
            <span className="brand__mark" aria-hidden>
              <Snowflake size={22} strokeWidth={1.6} />
            </span>
            <div className="brand__text">
              <div className="brand__name">
                ColdPulse HK <em>冷鋒追蹤</em>
              </div>
              <div className="brand__sub">香港降溫預報 · 9 日氣溫斷崖 · 全港分區溫差</div>
            </div>
          </div>
          <div className="topbar__meta">
            <span className="mode-chip" title="按預報自動切換防寒／酷熱模式">
              {snapshot.mode === "heat" ? <Flame size={13} aria-hidden /> : <Snowflake size={13} aria-hidden />}
              {snapshot.mode === "heat" ? "酷熱模式" : snapshot.mode === "cold" ? "防寒模式" : "過渡季節"}
            </span>
            <span className="live" data-testid="live-chip">
              <span className={`live__dot${stale ? " live__dot--stale" : ""}`} aria-hidden />
              <span>{stale ? "快取數據" : "實時"}</span>
              <span style={{ opacity: 0.65 }}>觀測 {hkTime(snapshot.observedAt)}</span>
            </span>
            <button
              type="button"
              className="icon-btn"
              onClick={refresh}
              data-spinning={refreshing}
              aria-label="重新整理天氣數據"
              data-testid="refresh"
            >
              <RefreshCw size={16} aria-hidden />
            </button>
          </div>
        </header>

        <nav className="jumpbar" aria-label="頁面捷徑">
          {NAV.map((item) => (
            <a key={item.id} href={`#${item.id}`} className={`jump${activeNav === item.id ? " is-active" : ""}`}>
              {item.label}
            </a>
          ))}
        </nav>

        <main>
          {extreme && (
            <div className="alert" data-tone={extreme.tone} data-testid="extreme-alert">
              {extreme.tone === "warm" ? <Flame size={16} aria-hidden /> : <AlertTriangle size={16} aria-hidden />}
              <span>{extreme.text}</span>
            </div>
          )}
          <Hero snapshot={snapshot} now={now} />

          <section className="section" id="outlook" aria-labelledby="outlook-title">
            <div className="section__head">
              <h2 className="section__title" id="outlook-title">
                <TrendingDown size={20} aria-hidden />
                9 日氣溫斷崖
                <span>Outlook</span>
              </h2>
              <p className="section__note">
                亮線係日間最高溫，暗線係晚間最低溫；虛線標示冷鋒預計抵港日，撳每日卡可以睇詳情。
              </p>
            </div>
            <ColdSurgeCurve
              days={snapshot.days}
              front={snapshot.coldFront}
              activeIndex={activeIndex}
              onActive={setActiveIndex}
            />
            <DayStrip
              days={snapshot.days}
              front={snapshot.coldFront}
              activeIndex={activeIndex}
              onActive={setActiveIndex}
            />
          </section>

          <DistrictGrid snapshot={snapshot} />
          <ChillCalculator snapshot={snapshot} />
          <OutfitGuide snapshot={snapshot} />
          <Warnings snapshot={snapshot} />

          <div className="foot">
            <span>
              <Activity size={11} style={{ display: "inline", verticalAlign: "-1px" }} aria-hidden /> 數據：香港天文台開放數據 ·
              預報 {hkTime(snapshot.updatedAt)} · 觀測 {hkTime(snapshot.observedAt)}
              {lowest !== null ? ` · 9 日最低 ${lowest}°C` : ""}
            </span>
            <span style={{ display: "inline-flex", gap: 14, flexWrap: "wrap" }}>
              <a href="https://github.com/jackyson123/coldpulse-hk" target="_blank" rel="noreferrer">
                <Github size={11} style={{ display: "inline", verticalAlign: "-1px" }} aria-hidden /> GitHub
              </a>
              <a href="https://www.hko.gov.hk/" target="_blank" rel="noreferrer">
                香港天文台
              </a>
              <span>非官方項目 · 僅供參考</span>
            </span>
          </div>
        </main>
      </div>
    </>
  );
}
