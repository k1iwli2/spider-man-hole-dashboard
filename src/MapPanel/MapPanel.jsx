import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";

// ✅ Leaflet 기본 마커 아이콘 깨짐 방지(필요한 경우가 많음)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function DeviceMarker({ device, isSelected, onSelect, latestPpm }) {
  const markerRef = useRef(null);

  // ✅ 핀 클릭(선택)되면 팝업 자동 오픈
  useEffect(() => {
    if (isSelected && markerRef.current) {
      markerRef.current.openPopup();
    }
  }, [isSelected]);

  // ✅ 팝업에 표시될 값 = 오른쪽 그래프 최신값
  const ppmText = useMemo(() => {
    if (!isSelected) return "-";
    return latestPpm == null ? "-" : latestPpm.toLocaleString();
  }, [isSelected, latestPpm]);

  return (
    <Marker
      position={[device.lat, device.lng]}
      ref={markerRef}
      eventHandlers={{
        click: () => onSelect(device.id),
      }}
    >
      <Popup autoPan>
        <div style={{ minWidth: 200 }}>
          <div style={{ fontWeight: 700 }}>장치: {device.id}</div>
          <div style={{ marginTop: 6 }}>
            메탄: <b>{ppmText}</b> ppm
          </div>
          <div style={{ opacity: 0.7, marginTop: 4, fontSize: 12 }}>
            (오른쪽 그래프 최신값 연동)
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

export default function MapPanel({ devices, selectedDeviceId, setSelectedDeviceId, latestPpm }) {
  const center = devices?.length
    ? [devices[0].lat, devices[0].lng]
    : [37.5665, 126.978]; // fallback: Seoul

  return (
    <div style={{ height: 520, borderRadius: 12, overflow: "hidden" }}>
      <MapContainer center={center} zoom={13} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />

        {devices.map((d) => (
          <DeviceMarker
            key={d.id}
            device={d}
            isSelected={d.id === selectedDeviceId}
            onSelect={setSelectedDeviceId}
            latestPpm={latestPpm}
          />
        ))}
      </MapContainer>
    </div>
  );
}
