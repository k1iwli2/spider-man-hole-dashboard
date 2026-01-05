import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { Line } from "react-chartjs-2";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import smh from "./smh.png";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Filler,
  Legend,
  Tooltip,
} from "chart.js";

ChartJS.register(
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Filler,
  Legend,
  Tooltip
);

// ------------------------ 샘플 장치(좌표/주소만) ------------------------
const devices = [
  { id: 1, lat: 37.6205, lon: 127.0103, address: "서울특별시 강북구 솔샘로 265" },
  { id: 2, lat: 37.6390, lon: 127.0254, address: "서울특별시 강북구 도봉로 120" },
  { id: 3, lat: 37.6312, lon: 127.0156, address: "서울특별시 강북구 삼양로 400" },
  { id: 4, lat: 37.6258, lon: 127.0321, address: "서울특별시 강북구 인수봉로 50" },
];

// ------------------------ 상태 분류 함수 ------------------------
function classify(ppm) {
  if (ppm >= 250000) return "위험";
  if (ppm >= 150000) return "주의";
  return "양호";
}

// ------------------------ 색깔별 마커 ------------------------
const redIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const orangeIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png",
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const greenIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png",
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// ------------------------ 그래프 색 ------------------------
const statusColor = {
  위험: "rgba(255, 0, 0, 1)",
  주의: "rgba(255, 165, 0, 1)",
  양호: "rgba(0, 128, 0, 1)",
};
const statusFillColor = {
  위험: "rgba(255, 0, 0, 0.3)",
  주의: "rgba(255, 165, 0, 0.3)",
  양호: "rgba(0, 128, 0, 0.3)",
};

// ------------------------ Marker + Popup(실시간 갱신용) ------------------------
function DeviceMarker({ device, currentPpm, onSelect }) {
  const popupRef = useRef(null);

  // ✅ currentPpm이 바뀔 때마다(=그래프 최신값 바뀔 때마다) 팝업 내용 갱신
  useEffect(() => {
    const popup = popupRef.current;
    if (!popup) return;

    const ppmText = currentPpm == null ? "-" : currentPpm.toLocaleString();
    const status = currentPpm == null ? "-" : classify(currentPpm);

    // Leaflet Popup이 열려있는 동안에도 setContent로 내용 갱신됨
    popup.setContent(`
      <div style="min-width:220px">
        <div style="font-weight:700;">${device.address}</div>
        <div style="margin-top:6px;">메탄 농도: <b>${ppmText}</b> ppm</div>
        <div style="margin-top:4px;">상태: <b>${status}</b></div>
        <div style="opacity:.7;margin-top:6px;font-size:12px;">(오른쪽 그래프 최신값 연동)</div>
      </div>
    `);
  }, [currentPpm, device.address]);

  const icon =
    currentPpm == null
      ? greenIcon
      : classify(currentPpm) === "위험"
      ? redIcon
      : classify(currentPpm) === "주의"
      ? orangeIcon
      : greenIcon;

  return (
    <Marker
      position={[device.lat, device.lon]}
      icon={icon}
      eventHandlers={{ click: () => onSelect(device.id) }}
    >
      {/* ✅ ref로 Leaflet popup 인스턴스 잡기 */}
      <Popup ref={popupRef}>
        {/* 초기 내용(바로 위 useEffect가 곧 최신값으로 갈아낌) */}
        로딩중...
      </Popup>
    </Marker>
  );
}

export default function App() {
  const [selectedId, setSelectedId] = useState(1);

  // x축: 10분 단위 (0,10,20,...)
  const time = useMemo(
    () => Array.from({ length: 20 }, (_, i) => i * 10),
    []
  );

  // ✅ 장치별 시계열(state)
  // seriesById[id] = [{t, ppm}, ...]
  const [seriesById, setSeriesById] = useState(() => {
    const init = {};
    devices.forEach((d) => {
      // 초기값을 좀 다양하게
      const base =
        d.id === 1 ? 250000 : d.id === 2 ? 45000 : d.id === 3 ? 220000 : 120000;

      init[d.id] = time.map((t) => ({
        t,
        ppm: Math.max(0, Math.floor(base + (Math.random() - 0.5) * base * 0.2)),
      }));
    });
    return init;
  });

  // ✅ (데모) 주기적으로 새 데이터 들어오는 것처럼 업데이트
  useEffect(() => {
    const TEN_MIN = 10 * 60 * 1000;
    const timer = setInterval(() => {
      setSeriesById((prev) => {
        const next = { ...prev };
        for (const idStr of Object.keys(next)) {
          const id = Number(idStr);
          const arr = next[id];
          const last = arr[arr.length - 1];
          const lastT = last?.t ?? 0;
          const lastP = last?.ppm ?? 50000;

          // 새 값 생성(랜덤 워크)
          const delta = Math.floor((Math.random() - 0.5) * 30000);
          const newPpm = Math.max(0, lastP + delta);

          const newPoint = { t: lastT + 10, ppm: newPpm };
          next[id] = [...arr.slice(-19), newPoint]; // 20개 유지
        }
        return next;
      });
    }, TEN_MIN); // 3초마다(데모용). 실서비스는 실제 수신주기

    return () => clearInterval(timer);
  }, []);

  // ✅ 각 장치의 “현재 메탄값” = 해당 장치 시계열의 마지막 값
  const currentPpmById = useMemo(() => {
    const obj = {};
    devices.forEach((d) => {
      const arr = seriesById[d.id] ?? [];
      obj[d.id] = arr.length ? arr[arr.length - 1].ppm : null;
    });
    return obj;
  }, [seriesById]);

  // ✅ 선택된 장치 그래프
  const selectedSeries = seriesById[selectedId] ?? [];
  const methaneTrend = selectedSeries.map((p) => p.ppm);

  const latestSelectedPpm = methaneTrend.length
    ? methaneTrend[methaneTrend.length - 1]
    : null;

  const selectedStatus =
    latestSelectedPpm == null ? "양호" : classify(latestSelectedPpm);

  // ✅ 요약도 “현재 메탄값(=그래프 최신값)” 기준으로 계산
  const summary = useMemo(() => {
    const counts = { 위험: 0, 주의: 0, 양호: 0 };
    devices.forEach((d) => {
      const ppm = currentPpmById[d.id];
      const st = ppm == null ? "양호" : classify(ppm);
      counts[st] += 1;
    });
    return counts;
  }, [currentPpmById]);

  // y축 자동 스케일(너무 작게 잘리지 않게)
  const yMax = Math.max(300000, (latestSelectedPpm ?? 0) * 1.2);

  return (
    <div style={{ display: "flex", height: "100vh", background: "#000", color: "#fff" }}>
      {/* 좌측 요약 */}
      <div style={{ width: "20%", padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 20 }}>
          <img src={smh} alt="회사 로고" style={{ width: 40, height: 40, marginRight: 10 }} />
          <h2 style={{ margin: 0, color: "#fff" }}>spider M.A.N hole</h2>
        </div>

        <h3>실시간 장치별 메탄가스 농도</h3>
        <p>총 장치 수: {devices.length}</p>
        <p>🔴 위험: {summary.위험}</p>
        <p>🟡 주의: {summary.주의}</p>
        <p>🟢 양호: {summary.양호}</p>
      </div>

      {/* 중앙 지도 */}
      <div style={{ width: "50%" }}>
        <MapContainer center={[37.63, 127.02]} zoom={13} style={{ height: "100%", width: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {devices.map((d) => (
            <DeviceMarker
              key={d.id}
              device={d}
              currentPpm={currentPpmById[d.id]}   // ✅ 팝업에 표시될 “현재값”
              onSelect={setSelectedId}
            />
          ))}
        </MapContainer>
      </div>

      {/* 우측 그래프 */}
      <div style={{ width: "30%", padding: 20 }}>
        <h3>메탄 농도 변화 (장치 {selectedId})</h3>
        <div style={{ marginBottom: 8 }}>
          최신값: <b>{latestSelectedPpm == null ? "-" : latestSelectedPpm.toLocaleString()}</b> ppm / 상태:{" "}
          <b>{selectedStatus}</b>
        </div>

        <Line
          data={{
            labels: time,
            datasets: [
              {
                label: "메탄 농도(ppm)",
                data: methaneTrend,
                fill: true,
                borderColor: statusColor[selectedStatus],
                backgroundColor: statusFillColor[selectedStatus],
                tension: 0.3,
                pointRadius: 3,
                pointHoverRadius: 6,
              },
            ],
          }}
          options={{
            plugins: {
              legend: { display: false },
              // ✅ Chart.js v3는 tooltip (소문자)!!
              tooltip: {
                enabled: true,
                callbacks: {
                  title: (items) => `시간: ${items[0].label} min`,
                  label: (item) => `농도: ${item.parsed.y.toLocaleString()} ppm`,
                },
              },
            },
            interaction: { mode: "nearest", intersect: false },
            scales: {
              x: {
                ticks: { color: "#ffffff" },
                title: { display: true, text: "시간 (min, 10분 단위)", color: "#ffffff" },
              },
              y: {
                min: 0,
                max: yMax,
                ticks: { color: "#ffffff" },
                title: { display: true, text: "농도 (ppm)", color: "#ffffff" },
              },
            },
          }}
        />
      </div>
    </div>
  );
}
