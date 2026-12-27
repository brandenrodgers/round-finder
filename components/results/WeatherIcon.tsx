import AcUnitIcon from "@mui/icons-material/AcUnit";
import CloudOutlinedIcon from "@mui/icons-material/CloudOutlined";
import FoggyIcon from "@mui/icons-material/Foggy";
import ThunderstormOutlinedIcon from "@mui/icons-material/ThunderstormOutlined";
import WaterDropOutlinedIcon from "@mui/icons-material/WaterDropOutlined";
import WbCloudyOutlinedIcon from "@mui/icons-material/WbCloudyOutlined";
import WbSunnyOutlinedIcon from "@mui/icons-material/WbSunnyOutlined";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import { wmoToKind } from "@/lib/weather";
import type { WeatherKind } from "@/lib/weather";

const ICONS: Record<WeatherKind, typeof AcUnitIcon> = {
  clear: WbSunnyOutlinedIcon,
  partly: WbCloudyOutlinedIcon,
  cloudy: CloudOutlinedIcon,
  fog: FoggyIcon,
  rain: WaterDropOutlinedIcon,
  snow: AcUnitIcon,
  storm: ThunderstormOutlinedIcon,
};

const COLORS: Record<WeatherKind, string> = {
  clear: "#C98A00",
  partly: "#B58A2A",
  cloudy: "#7B8794",
  fog: "#7B8794",
  rain: "#2F7FC1",
  snow: "#5B9BD5",
  storm: "#6B4FB3",
};

export default function WeatherIcon({ code, ...props }: { code: number } & SvgIconProps) {
  const kind = wmoToKind(code);
  const Icon = ICONS[kind];
  return <Icon aria-hidden {...props} sx={{ color: COLORS[kind], ...props.sx }} />;
}
