// ============================================================================
// OWNER: SAMA — CLIENT: OVERVIEW PAGE
// ============================================================================
import { useState } from "react";
import { NavLink } from "react-router-dom";
import { CheckCircle2, Gift, MapPin, Plus, Recycle } from "lucide-react";
import { api } from "../../api";
import { useAutoRefresh } from "../../sync";
import { useLang } from "../../i18n";
import { PageHead, Panel } from "../../components/CustomerUI";
import PickupList from "../../components/PickupList";

export default function OverviewPage({ user }) {
  const { t } = useLang();
  const [data, setData] = useState({ pickups: [], points: 0, addresses: [] });
  const [error, setError] = useState("");

  useAutoRefresh(() => {
    Promise.all([api("/pickups"), api("/rewards"), api("/addresses")])
      .then(([p, r, a]) => {
        setError("");
        setData({ pickups: p.pickups, points: r.points, addresses: a.addresses });
      })
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <PageHead
        tag={t("greenJourney")}
        title={`${t("hello")} ${user.name.split(" ")[0]} 👋`}
        desc={t("dashDesc")}
        action={
          <NavLink className="primary" to="/schedule">
            <Plus size={16} /> {t("schedule")}
          </NavLink>
        }
      />

      {error && <p className="error">{error}</p>}

      <div className="stats">
        <div>
          <Recycle />
          <small>{t("totalPickups")}</small>
          <b>{data.pickups.length}</b>
        </div>
        <div>
          <CheckCircle2 />
          <small>{t("completed")}</small>
          <b>{data.pickups.filter((x) => ["Completed", "Awarded"].includes(x.status)).length}</b>
        </div>
        <div>
          <Gift />
          <small>{t("ecoPoints")}</small>
          <b>{data.points}</b>
        </div>
        <div>
          <MapPin />
          <small>{t("savedAddresses")}</small>
          <b>{data.addresses.length}</b>
        </div>
      </div>

      <Panel title={t("recentPickups")}>
        <PickupList rows={data.pickups.slice(0, 6)} />
      </Panel>
    </>
  );
}
