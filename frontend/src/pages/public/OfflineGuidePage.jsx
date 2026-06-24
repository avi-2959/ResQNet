import { useState } from "react";
import { Link } from "react-router-dom";
import { offlineGuides } from "../../data/offlineGuides";
import SectionTitle from "../../components/SectionTitle";
import { useAuth } from "../../context/AuthContext";

const OfflineGuidePage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(offlineGuides[0].key);
  const currentGuide = offlineGuides.find((guide) => guide.key === activeTab) || offlineGuides[0];
  const backTo = user?.role === "citizen" ? "/citizen" : user?.role === "volunteer" ? "/volunteer" : "/";

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Emergency guide"
        title="Emergency Guide"
        subtitle="Review the safety rules for each available guide so you know the first actions to take during a disaster."
        action={
          <Link to={backTo} className="btn-secondary">
            Back
          </Link>
        }
      />

      <div className="panel p-6 sm:p-8">
        <div className="flex flex-wrap gap-3">
          {offlineGuides.map((guide) => (
            <button
              key={guide.key}
              type="button"
              onClick={() => setActiveTab(guide.key)}
              className={`rounded-full px-4 py-2 font-semibold ${
                guide.key === activeTab ? "bg-ink text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {guide.key}
            </button>
          ))}
        </div>

        <div className="mt-8 rounded-[2rem] bg-slate-50 p-6">
          <h2 className="font-display text-3xl font-bold text-ink">{currentGuide.key}</h2>
          <div className="mt-5 space-y-3">
            {currentGuide.tips.map((tip, index) => (
              <div key={tip} className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-slate-700">
                <span className="mr-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                  {index + 1}
                </span>
                {tip}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfflineGuidePage;
