import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from "recharts";

const concentrationData = [12, 18, 35, 62, 28];

const data = concentrationData.map((value, i) => ({
  time: i * 10,   // 10분 단위 (min)
  ppm: value
}));

const GasChart = () => {
  return (
    <div style={{ width: "100%", height: 300 }}>
      <ResponsiveContainer>
        <AreaChart data={data}>
          <XAxis
            dataKey="time"
            stroke="#fff"
            label={{ value: "시간 (min, 10분 단위)", position: "insideBottom", fill: "#fff" }}
          />
          <YAxis
            stroke="#fff"
            label={{ value: "농도 (ppm)", angle: -90, position: "insideLeft", fill: "#fff" }}
          />
          <Tooltip />
          <Area
            type="monotone"
            dataKey="ppm"
            stroke="#00ff88"
            fill="rgba(0,255,136,0.3)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default GasChart;
