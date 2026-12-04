// ============================================================================
// OWNER: SAMA — CLIENT: PICK UP & PICK UP HISTORY (Live 5-Stage Timeline)
// ============================================================================
import { Award, Check, CheckCircle2, Clock, Truck, UserCheck, XCircle } from "lucide-react";
import { useLang } from "../i18n";

export const WASTE_POINT_RATES = {
  Electronics: 25,
  Metals: 20,
  Plastics: 15,
  Glass: 12,
  "Paper & Cardboard": 10,
  Organic: 8,
};

const PICKUP_STEPS = [
  { key: "Pending", label: "Pending", color: "amber", Icon: Clock },
  { key: "Assigned", label: "Assigned", color: "blue", Icon: UserCheck },
  { key: "In Progress", label: "In Progress", color: "cyan", Icon: Truck },
  { key: "Completed", label: "Completed", color: "green", Icon: CheckCircle2 },
  { key: "Awarded", label: "Awarded", color: "emerald", Icon: Award },
];

export default function PickupTimeline({ status, driver }) {
  const { t } = useLang();

  if (status === "Cancelled") {
    return (
      <div className="timeline-cancelled-bar">
        <XCircle size={15} /> Request Cancelled
      </div>
    );
  }

  const normalized = status === "Confirmed" ? "Pending" : status;
  const activeIdx = Math.max(
    PICKUP_STEPS.findIndex((s) => s.key === normalized),
    0
  );
  const currentStep = PICKUP_STEPS[activeIdx];
  const progressPct = Math.round(((activeIdx + 1) / PICKUP_STEPS.length) * 100);
  const trackFillPct = (activeIdx / (PICKUP_STEPS.length - 1)) * 100;

  return (
    <div className="pickup-timeline-pro">
      <div className={`timeline-stage-banner tone-${currentStep.color}`}>
        <span className="timeline-banner-left">
          <span className="timeline-pulse" />
          <strong>
            {t("currentStage")}: {currentStep.label}
          </strong>
        </span>
        <span className="timeline-banner-right">
          {t("stepOf")} {activeIdx + 1} {t("ofTotal")} {PICKUP_STEPS.length} · {progressPct}%
        </span>
      </div>

      <div className="timeline-track-wrap">
        <div className="timeline-track-bg" />
        <div className="timeline-track-fill" style={{ width: `${trackFillPct}%` }} />
        <div className="timeline-nodes">
          {PICKUP_STEPS.map((step, idx) => {
            const StepIcon = step.Icon;
            const state = idx < activeIdx ? "done" : idx === activeIdx ? "current" : "upcoming";
            return (
              <div key={step.key} className={`timeline-node ${state} tone-${step.color}`}>
                <span className="timeline-badge">
                  {state === "done" ? <Check size={14} strokeWidth={2.8} /> : <StepIcon size={14} />}
                </span>
                <span className="timeline-label">{step.label}</span>
                {state === "current" && <span className="timeline-now-tag">{t("nowBadge")}</span>}
              </div>
            );
          })}
        </div>
      </div>

      {driver?.name && (
        <div className="timeline-driver">
          <Truck size={14} /> <span>{driver.name}</span>
          {driver.vehicleType ? <small>· {driver.vehicleType}</small> : null}
        </div>
      )}
    </div>
  );
}
