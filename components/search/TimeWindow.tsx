"use client";

import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";
import { formatHour } from "@/lib/dates";
import { EARLIEST_HOUR, LATEST_HOUR } from "@/lib/search";

// From https://stackoverflow.com/questions/9038625/detect-if-device-is-ios
const isIOS = (() => {
  if (typeof window === "undefined") return false;
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
    navigator.platform;
  return (
    ["iPad Simulator", "iPhone Simulator", "iPod Simulator", "iPad", "iPhone", "iPod"].includes(platform) ||
    (navigator.userAgent.includes("Mac") && "ontouchend" in document)
  );
})();

const marks = [6, 9, 12, 15, 18].map((hour) => ({ value: hour, label: formatHour(hour) }));

/** Earliest and latest tee-off hour. The two ends always stay at least an hour apart. */
export default function TimeWindow({
  from,
  to,
  onChange,
}: {
  from: number;
  to: number;
  onChange: (from: number, to: number) => void;
}) {
  const handleChange = (event: Event, value: number | number[], activeThumb: number) => {
    if (!Array.isArray(value)) return;
    // Works around https://github.com/mui/material-ui/issues/31869
    if (isIOS && event.type === "mousedown") return;

    let [nextFrom, nextTo] = value;
    if (nextTo - nextFrom < 1) {
      if (activeThumb === 0) {
        nextFrom = Math.min(nextFrom, LATEST_HOUR - 1);
        nextTo = nextFrom + 1;
      } else {
        nextTo = Math.max(nextTo, EARLIEST_HOUR + 1);
        nextFrom = nextTo - 1;
      }
    }
    onChange(nextFrom, nextTo);
  };

  return (
    <Box sx={{ px: 1.25 }}>
      <Slider
        value={[from, to]}
        min={EARLIEST_HOUR}
        max={LATEST_HOUR}
        step={1}
        marks={marks}
        onChange={handleChange}
        valueLabelDisplay="auto"
        valueLabelFormat={formatHour}
        getAriaLabel={(index) => (index === 0 ? "Earliest tee time" : "Latest tee time")}
        getAriaValueText={formatHour}
        disableSwap
        sx={{
          "& .MuiSlider-markLabel": { fontSize: "0.75rem", color: "text.secondary" },
          "& .MuiSlider-thumb": { width: 22, height: 22 },
          "& .MuiSlider-rail": { opacity: 0.25 },
        }}
      />
    </Box>
  );
}
