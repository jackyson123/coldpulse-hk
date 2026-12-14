import { Cloud, CloudLightning, CloudRain, CloudRainWind, CloudSun, Flame, Snowflake, Sun, Wind } from "lucide-react";
import { iconKey } from "@/lib/coldpulse";

export function WeatherIcon({
  icon,
  weather,
  size = 22,
  strokeWidth = 1.7,
}: {
  icon: number;
  weather: string;
  size?: number;
  strokeWidth?: number;
}) {
  const key = iconKey(icon, weather);
  const props = { size, strokeWidth, "aria-hidden": true as const };
  switch (key) {
    case "sun":
      return <Sun {...props} />;
    case "partly":
      return <CloudSun {...props} />;
    case "cloudy":
      return <Cloud {...props} />;
    case "rain":
      return <CloudRain {...props} />;
    case "heavy-rain":
      return <CloudRainWind {...props} />;
    case "storm":
      return <CloudLightning {...props} />;
    case "wind":
      return <Wind {...props} />;
    case "frost":
    case "snow":
      return <Snowflake {...props} />;
    case "hot":
      return <Flame {...props} />;
    default:
      return <CloudSun {...props} />;
  }
}
