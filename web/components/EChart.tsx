"use client";

import * as echarts from "echarts";
import { useEffect, useRef } from "react";
import { useChartTheme, type ChartTheme } from "@/lib/theme";

type Axis = Record<string, unknown>;

/** Kept for call sites: axis styling now comes from the active theme in applyTheme(). */
export const axis = (extra: Record<string, unknown> = {}) => extra;

function themedAxis(a: Axis, t: ChartTheme): Axis {
  const hideSplit = (a.splitLine as { show?: boolean } | undefined)?.show === false;
  return {
    axisLine: { lineStyle: { color: t.line } },
    axisTick: { lineStyle: { color: t.line } },
    nameTextStyle: { color: t.muted },
    ...a,
    axisLabel: { color: t.muted, hideOverlap: true, ...(a.axisLabel as object) },
    splitLine: hideSplit ? { show: false } : { lineStyle: { color: t.grid } },
  };
}

function applyTheme(option: echarts.EChartsOption, t: ChartTheme, family: string): echarts.EChartsOption {
  const map = (v: unknown) => (Array.isArray(v) ? v.map((a) => themedAxis(a, t)) : v ? themedAxis(v as Axis, t) : v);
  return {
    backgroundColor: "transparent",
    animationDuration: 380,
    animationEasing: "cubicOut",
    textStyle: { color: t.text, fontFamily: family },
    color: [t.accent, t.carry, t.scheduled, t.historical],
    grid: { left: 48, right: 20, top: 40, bottom: 40, containLabel: true },
    ...option,
    tooltip: {
      confine: true,
      backgroundColor: t.surface,
      borderColor: t.line,
      borderWidth: 1,
      textStyle: { color: t.text, fontSize: 12 },
      extraCssText: "max-width: min(80vw, 340px); white-space: normal; border-radius: 8px; box-shadow: 0 4px 16px rgba(0,0,0,0.08);",
      ...(option.tooltip as object),
    },
    legend: option.legend
      ? { type: "scroll", pageTextStyle: { color: t.muted }, pageIconColor: t.accent, textStyle: { color: t.muted }, inactiveColor: t.line, icon: "roundRect", itemWidth: 14, itemHeight: 8, ...(option.legend as object) }
      : undefined,
    xAxis: map(option.xAxis) as echarts.EChartsOption["xAxis"],
    yAxis: map(option.yAxis) as echarts.EChartsOption["yAxis"],
  };
}

export default function EChart({ option, height = 340, className = "", onClick }: {
  option: echarts.EChartsOption;
  height?: number | string;
  className?: string;
  onClick?: (params: echarts.ECElementEvent) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  const theme = useChartTheme();

  useEffect(() => {
    if (!ref.current) return;
    const instance = echarts.init(ref.current, undefined, { renderer: "canvas" });
    chart.current = instance;
    const resize = new ResizeObserver(() => instance.resize());
    resize.observe(ref.current);
    return () => {
      resize.disconnect();
      instance.dispose();
      chart.current = null;
    };
  }, []);

  useEffect(() => {
    // Canvas text cannot resolve CSS variables, so pass the real next/font family name.
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-inter").trim() || "system-ui";
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const render = () => {
      const settings = applyTheme(option, theme, family);
      settings.animation = !motion.matches;
      chart.current?.setOption(settings, { notMerge: true });
    };
    render();
    motion.addEventListener("change", render);
    return () => motion.removeEventListener("change", render);
  }, [option, theme]);

  useEffect(() => {
    const instance = chart.current;
    if (!instance || !onClick) return;
    instance.on("click", onClick);
    return () => {
      instance.off("click", onClick);
    };
  }, [onClick]);

  return <div ref={ref} className={className} style={{ height, width: "100%" }} />;
}
