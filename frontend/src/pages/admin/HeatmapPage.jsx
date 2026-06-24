import { useEffect, useState } from "react";
import api from "../../api/client";
import MapPanel from "../../components/MapPanel";
import SectionTitle from "../../components/SectionTitle";

const HeatmapPage = () => {
  const [dangerZones, setDangerZones] = useState([]);
  const [sosRequests, setSosRequests] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [zoneResponse, sosResponse] = await Promise.all([api.get("/danger-zones"), api.get("/sos")]);
        setDangerZones(zoneResponse.data);
        setSosRequests(sosResponse.data);
      } catch (_error) {}
    };

    loadData();
  }, []);

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Admin heatmap"
        title="Heatmap"
        subtitle="Live geographic heatmap based on SOS density, critical incidents, and danger zones, using a green-to-red severity feel in the overlays."
      />
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "SOS Density", value: sosRequests.length },
          { label: "Critical Incidents", value: sosRequests.filter((item) => item.priority === "critical").length },
          { label: "Danger Zones", value: dangerZones.length },
          { label: "Alerts", value: "Live" }
        ].map((item) => (
          <div key={item.label} className="panel bg-white/75 p-5 backdrop-blur-xl">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{item.label}</p>
            <p className="mt-4 text-4xl font-extrabold text-ink">{item.value}</p>
          </div>
        ))}
      </div>
      <MapPanel dangerZones={dangerZones} sosRequests={sosRequests} height="78vh" heatMode />
    </div>
  );
};

export default HeatmapPage;
