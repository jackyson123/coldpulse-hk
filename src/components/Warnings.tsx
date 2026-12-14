import { AlertTriangle, BellRing, CloudSun, Info, ShieldCheck } from "lucide-react";
import type { Snapshot } from "@/lib/types";

const WARNING_HINTS: Record<string, string> = {
  WCOLD: "氣溫預計降至 12°C 或以下，注意保暖。",
  WMON: "強烈季候風信號生效，風寒效應會令體感更低。",
  WFROST: "高地或新界內陸可能出現霜凍。",
  WRAIN: "大雨可能令低窪地區水浸，出門帶雨具。",
  WTS: "雷暴發展中，避免空曠地方。",
};

export function Warnings({ snapshot }: { snapshot: Snapshot }) {
  const hasWarnings = snapshot.warnings.length > 0;
  return (
    <section className="section" id="warnings" aria-labelledby="warnings-title">
      <div className="section__head">
        <h2 className="section__title" id="warnings-title">
          <BellRing size={20} aria-hidden />
          天氣警告與官方概況
          <span>Advisory</span>
        </h2>
        <p className="section__note">直接讀取天文台 warnsum 同 generalSituation，未發出警告都會照實顯示。</p>
      </div>

      <div className="glass warn">
        {hasWarnings ? (
          snapshot.warnings.map((warning) => (
            <div className="warn__row" key={warning.code}>
              <AlertTriangle size={18} aria-hidden style={{ color: "#ffb27a", flex: "0 0 auto" }} />
              <div style={{ minWidth: 0 }}>
                <strong>{warning.name}</strong>
                <div>
                  <span>{WARNING_HINTS[warning.code] ?? "請留意天文台最新公布。"}</span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="warn__empty">
            <ShieldCheck size={18} aria-hidden style={{ color: "#4ef0b0", flex: "0 0 auto" }} />
            <div>
              <strong>現時沒有天氣警告生效</strong>
              <p>
                {snapshot.coldFront && snapshot.coldFront.troughMin <= 12
                  ? `但冷鋒後氣溫會跌至 ${snapshot.coldFront.troughMin}°C，天文台一般於 12°C 或以下發出寒冷天氣警告。`
                  : "天文台於氣溫預計降至 12°C 或以下時會發出寒冷天氣警告。"}
              </p>
            </div>
          </div>
        )}

        <p className="situation">
          <CloudSun
            size={13}
            aria-hidden
            style={{ display: "inline", verticalAlign: "-2px", marginRight: 6, color: "var(--ice)" }}
          />
          {snapshot.situation || "天文台暫未提供天氣概況。"}
        </p>

        <p style={{ margin: 0, fontSize: 11.5, color: "var(--muted)", display: "flex", gap: 6, alignItems: "center" }}>
          <Info size={12} aria-hidden />
          資料來源：香港天文台開放數據（9 日預報 {snapshot.updatedAt ? new Date(snapshot.updatedAt).toLocaleString("zh-HK", { timeZone: "Asia/Hong_Kong", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"} 更新）
        </p>
      </div>
    </section>
  );
}
