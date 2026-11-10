"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, TrendingUp } from "lucide-react";

type SalesRow = {
  total: number | string;
  created_at: string;
};

type Period = "today" | "week" | "30days" | "all" | "custom";

type Props = {
  rows: SalesRow[];
  error?: boolean;
};

const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const localKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const dateFromKey = (key: string) => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const dateLabel = (date: Date, monthOnly = false) =>
  new Intl.DateTimeFormat("en-IN", {
    ...(monthOnly ? {} : { day: "numeric" }),
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);

const shortNumber = (value: number) => {
  if (value >= 100000) return `${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return String(Math.round(value));
};

export default function SalesOverview({ rows, error = false }: Props) {
  const [period, setPeriod] = useState<Period>("30days");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const now = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => localKey(now), [now]);

  const selectPeriod = (next: Period) => {
    if (next === "custom") {
      if (!customEnd) setCustomEnd(todayKey);

      if (!customStart) {
        const start = new Date(now);
        start.setDate(start.getDate() - 29);
        setCustomStart(localKey(start));
      }
    }

    setPeriod(next);
  };

  const chartData = useMemo(() => {
    if (period === "custom" && (!customStart || !customEnd)) {
      return null;
    }

    let start: Date;
    let end: Date = new Date(now);
    let hourly = false;
    let monthly = false;

    switch (period) {
      case "today":
        start = new Date(now);
        start.setHours(0, 0, 0, 0);
        hourly = true;
        break;

      case "week":
        start = new Date(now);
        start.setDate(start.getDate() - 6);
        start.setHours(0, 0, 0, 0);
        break;

      case "30days":
        start = new Date(now);
        start.setDate(start.getDate() - 29);
        start.setHours(0, 0, 0, 0);
        break;

      case "all":
        if (rows.length) {
          start = new Date(
            Math.min(...rows.map((row) => new Date(row.created_at).getTime())),
          );
        } else {
          start = new Date(now);
        }

        start.setHours(0, 0, 0, 0);

        monthly = now.getTime() - start.getTime() > 90 * 24 * 60 * 60 * 1000;
        break;

      case "custom":
        start = dateFromKey(customStart);
        end = dateFromKey(customEnd);
        end.setHours(23, 59, 59, 999);
        break;
    }

    if (end < start) return null;

    const buckets = new Map<string, number>();
    const points: { key: string; label: string; value: number }[] = [];

    if (hourly) {
      for (let hour = 0; hour < 24; hour++) {
        const key = String(hour);
        buckets.set(key, 0);

        points.push({
          key,
          label: `${String(hour).padStart(2, "0")}:00`,
          value: 0,
        });
      }
    } else if (monthly) {
      const cursor = new Date(start.getFullYear(), start.getMonth(), 1);

      while (cursor <= end) {
        const key = `${cursor.getFullYear()}-${String(
          cursor.getMonth() + 1,
        ).padStart(2, "0")}`;

        buckets.set(key, 0);
        points.push({
          key,
          label: dateLabel(cursor, true),
          value: 0,
        });

        cursor.setMonth(cursor.getMonth() + 1);
      }
    } else {
      const cursor = new Date(start);

      while (cursor <= end) {
        const key = localKey(cursor);

        buckets.set(key, 0);
        points.push({
          key,
          label: dateLabel(cursor),
          value: 0,
        });

        cursor.setDate(cursor.getDate() + 1);
      }
    }

    let total = 0;
    let orderCount = 0;

    rows.forEach((row) => {
      const date = new Date(row.created_at);

      if (date < start || date > end) return;

      let key: string;

      if (hourly) {
        key = String(date.getHours());
      } else if (monthly) {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
          2,
          "0",
        )}`;
      } else {
        key = localKey(date);
      }

      if (!buckets.has(key)) return;

      const amount = Number(row.total || 0);

      buckets.set(key, (buckets.get(key) || 0) + amount);
      total += amount;
      orderCount += 1;
    });

    return {
      points: points.map((point) => ({
        ...point,
        value: buckets.get(point.key) || 0,
      })),
      total,
      orderCount,
      start,
      end,
    };
  }, [rows, period, customStart, customEnd, now]);
  const chart = useMemo(() => {
    if (!chartData || !chartData.points.length) return null;

    const points = chartData.points;
    const width = 640;
    const height = 205;
    const left = 56;
    const right = 12;
    const top = 12;
    const bottom = 29;

    const maxValue = Math.max(...points.map((point) => point.value), 100);

    const roundedMax = Math.ceil(maxValue / 1000) * 1000 || 1000;
    const chartHeight = height - top - bottom;
    const chartWidth = width - left - right;

    const coordinates = points.map((point, index) => ({
      ...point,
      x: left + (index / Math.max(points.length - 1, 1)) * chartWidth,
      y: top + chartHeight - (point.value / roundedMax) * chartHeight,
    }));

    const linePath = coordinates
      .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
      .join(" ");

    const first = coordinates[0];
    const last = coordinates[coordinates.length - 1];

    const areaPath = [
      linePath,
      `L ${last.x} ${height - bottom}`,
      `L ${first.x} ${height - bottom}`,
      "Z",
    ].join(" ");

    const step = Math.max(1, Math.ceil(coordinates.length / 7));

    return {
      coordinates,
      linePath,
      areaPath,
      max: roundedMax,
      width,
      height,
      left,
      top,
      bottom,
      chartHeight,
      step,
    };
  }, [chartData]);

  const periods: { label: string; value: Period }[] = [
    { label: "Today", value: "today" },
    { label: "Week", value: "week" },
    { label: "30 Days", value: "30days" },
    { label: "All Time", value: "all" },
    { label: "Custom", value: "custom" },
  ];

  return (
    <article className="pf-panel pf-sales-panel">
      <div className="pf-panel-heading">
        <div className="pf-panel-icon pf-green">
          <TrendingUp size={23} />
        </div>

        <div className="pf-panel-title">
          <h2>Sales Overview</h2>
          <p>Track your store&apos;s sales and orders over time.</p>
        </div>

        <div className="pf-sales-calendar">
          <CalendarDays size={15} />
          <span>
            {period === "today"
              ? "Today"
              : period === "week"
                ? "Last 7 days"
                : period === "30days"
                  ? "Last 30 days"
                  : period === "all"
                    ? "All time"
                    : "Custom range"}
          </span>
        </div>
      </div>

      {/* PERIOD SELECTOR */}
      <div className="pf-sales-toolbar">
        <div className="pf-period-tabs">
          {periods.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`pf-period-tab ${
                period === item.value ? "active" : ""
              }`}
              onClick={() => selectPeriod(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {period === "custom" && (
          <div className="pf-custom-dates">
            <input
              type="date"
              value={customStart}
              max={customEnd || todayKey}
              onChange={(event) => setCustomStart(event.target.value)}
              aria-label="Start date"
            />

            <span>to</span>

            <input
              type="date"
              value={customEnd}
              min={customStart}
              max={todayKey}
              onChange={(event) => setCustomEnd(event.target.value)}
              aria-label="End date"
            />
          </div>
        )}
      </div>

      {error ? (
        <div className="pf-chart-empty">
          <AlertTriangle size={28} />
          <strong>Sales data unavailable</strong>
          <p>Check order read permissions in Supabase.</p>
        </div>
      ) : !chartData || !chartData.points.length || !chart ? (
        <div className="pf-chart-empty">
          <CalendarDays size={28} />
          <strong>Select a valid date range</strong>
          <p>Please choose valid start and end dates.</p>
        </div>
      ) : (
        <>
          {/* SUMMARY */}
          <div className="pf-sales-summary">
            <div>
              <strong>{currency(chartData.total)}</strong>
              <span>Total paid revenue</span>
            </div>

            <div>
              <strong>{chartData.orderCount}</strong>
              <span>Paid orders</span>
            </div>

            <div>
              <strong>
                {currency(
                  chartData.orderCount
                    ? chartData.total / chartData.orderCount
                    : 0,
                )}
              </strong>
              <span>Average order value</span>
            </div>
          </div>

          {/* CHART */}
          <div className="pf-chart-container">
            <svg
              className="pf-sales-chart"
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              role="img"
              aria-label={`${period} paid sales chart`}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient
                  id="pfSalesGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#42bd4d" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#42bd4d" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                const y = chart.top + chart.chartHeight * (1 - tick);

                return (
                  <g key={tick}>
                    <line
                      x1={chart.left}
                      x2={chart.width - 12}
                      y1={y}
                      y2={y}
                      className="pf-chart-gridline"
                    />

                    <text
                      x={chart.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="pf-chart-axis"
                    >
                      {shortNumber(chart.max * tick)}
                    </text>
                  </g>
                );
              })}

              <path d={chart.areaPath} fill="url(#pfSalesGradient)" />

              <path d={chart.linePath} className="pf-chart-line" />

              {chart.coordinates
                .filter(
                  (_, index) =>
                    index % chart.step === 0 ||
                    index === chart.coordinates.length - 1,
                )
                .map((point) => (
                  <circle
                    key={point.key}
                    cx={point.x}
                    cy={point.y}
                    r="3.5"
                    className="pf-chart-point"
                  >
                    <title>{`Sales: ${currency(point.value)}`}</title>
                  </circle>
                ))}
            </svg>
          </div>

          <div className="pf-chart-labels">
            {chart.coordinates
              .filter(
                (_, index) =>
                  index % chart.step === 0 ||
                  index === chart.coordinates.length - 1,
              )
              .map((point) => (
                <span key={point.key}>{point.label}</span>
              ))}
          </div>
        </>
      )}
    </article>
  );
}
