import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";

const resourceTypes = ["fuel", "water", "clothes", "food", "appliances"];
const unitOptions = ["pounds", "kgs", "litres", "gallons"];

const createEmptyEntries = () =>
  resourceTypes.reduce((accumulator, type) => {
    accumulator[type] = { quantity: "", threshold: "", unit: unitOptions[0] };
    return accumulator;
  }, {});

const ResourceTrackingPage = () => {
  const [resources, setResources] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [zone, setZone] = useState("Central");
  const [location, setLocation] = useState("");
  const [entries, setEntries] = useState(createEmptyEntries());

  const loadResources = async () => {
    try {
      const { data } = await api.get("/resources");
      setResources(Array.isArray(data) ? data : []);
    } catch (_error) {}
  };

  useEffect(() => {
    loadResources();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedTypes.length) {
      toast.error("Pick at least one resource type.");
      return;
    }

    try {
      await Promise.all(
        selectedTypes.map((type) =>
          api.post("/resources", {
            name: humanize(type),
            category: type,
            quantity: Number(entries[type].quantity),
            threshold: Number(entries[type].threshold),
            zone,
            location,
            unit: entries[type].unit
          })
        )
      );

      toast.success("Resources added");
      setSelectedTypes([]);
      setZone("Central");
      setLocation("");
      setEntries(createEmptyEntries());
      loadResources();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to add resources");
    }
  };

  const adjustQuantity = async (resource, delta) => {
    try {
      await api.patch(`/resources/${resource._id}`, {
        quantity: Math.max(0, resource.quantity + delta)
      });
      loadResources();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update quantity");
    }
  };

  const groupedResources = useMemo(
    () => [...resources].sort((left, right) => new Date(right.updatedAt) - new Date(left.updatedAt)),
    [resources]
  );

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Admin resources"
        title="Resources"
        subtitle="Select one or more resource categories, then add quantity, threshold, zone, location, and unit for each selected type."
      />
      <div className="grid gap-4 lg:grid-cols-[0.98fr_1.02fr]">
        <form className="panel grid gap-4 bg-white/75 p-6 backdrop-blur-xl" onSubmit={handleSubmit}>
          <div>
            <p className="mb-3 text-sm font-semibold text-slate-600">Resource type</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {resourceTypes.map((type) => (
                <label key={type} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/70 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes(type)}
                    onChange={(event) =>
                      setSelectedTypes((current) =>
                        event.target.checked ? [...current, type] : current.filter((item) => item !== type)
                      )
                    }
                  />
                  <span className="font-medium capitalize text-slate-700">{type}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <input className="input border-white/50 bg-white/80" placeholder="Zone" value={zone} onChange={(event) => setZone(event.target.value)} required />
            <input className="input border-white/50 bg-white/80" placeholder="Location" value={location} onChange={(event) => setLocation(event.target.value)} required />
          </div>

          {selectedTypes.map((type) => (
            <div key={type} className="rounded-[1.5rem] border border-slate-200 bg-slate-50/80 p-4">
              <h3 className="text-lg font-semibold capitalize text-ink">{type}</h3>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <input
                  className="input bg-white"
                  placeholder="Quantity added"
                  value={entries[type].quantity}
                  onChange={(event) =>
                    setEntries((current) => ({
                      ...current,
                      [type]: { ...current[type], quantity: event.target.value }
                    }))
                  }
                  required
                />
                <input
                  className="input bg-white"
                  placeholder="Threshold"
                  value={entries[type].threshold}
                  onChange={(event) =>
                    setEntries((current) => ({
                      ...current,
                      [type]: { ...current[type], threshold: event.target.value }
                    }))
                  }
                  required
                />
                <select
                  className="input bg-white"
                  value={entries[type].unit}
                  onChange={(event) =>
                    setEntries((current) => ({
                      ...current,
                      [type]: { ...current[type], unit: event.target.value }
                    }))
                  }
                >
                  {unitOptions.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}

          <button type="submit" className="btn-primary">
            Add resources
          </button>
        </form>

        <div className="grid gap-4">
          {groupedResources.map((resource) => (
            <div key={resource._id} className="panel bg-white/75 p-5 backdrop-blur-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-ink">{resource.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {resource.location || "No location"} - {resource.zone}
                  </p>
                </div>
                <StatusBadge tone={resource.quantity <= resource.threshold ? "critical" : "low"}>
                  {resource.quantity} {resource.unit}
                </StatusBadge>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                <span>Type: {resource.category}</span>
                <span>Threshold: {resource.threshold}</span>
              </div>
              <div className="mt-4 flex gap-3">
                <button type="button" className="btn-secondary" onClick={() => adjustQuantity(resource, -1)}>
                  -1
                </button>
                <button type="button" className="btn-primary" onClick={() => adjustQuantity(resource, 1)}>
                  +1
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const humanize = (value) => value.charAt(0).toUpperCase() + value.slice(1);

export default ResourceTrackingPage;
