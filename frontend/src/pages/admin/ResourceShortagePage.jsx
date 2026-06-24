import { useEffect, useState } from "react";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";

const ResourceShortagePage = () => {
  const [shortages, setShortages] = useState([]);

  useEffect(() => {
    const loadShortages = async () => {
      try {
        const { data } = await api.get("/resources/shortages");
        setShortages(data);
      } catch (_error) {}
    };

    loadShortages();
  }, []);

  return (
    <div className="space-y-6">
      <SectionTitle title="Resource Shortages" subtitle="Automatic warnings when stock is at or below the defined threshold." />
      <div className="grid gap-4 md:grid-cols-2">
        {shortages.map((resource) => (
          <div key={resource._id} className="panel p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold">{resource.name}</h3>
                <p className="mt-1 text-slate-500">
                  {resource.zone} • Only {resource.quantity} {resource.unit} left
                </p>
              </div>
              <StatusBadge tone="critical">Low stock</StatusBadge>
            </div>
          </div>
        ))}
        {shortages.length === 0 ? <div className="panel p-6 text-slate-500">No active shortages detected.</div> : null}
      </div>
    </div>
  );
};

export default ResourceShortagePage;

