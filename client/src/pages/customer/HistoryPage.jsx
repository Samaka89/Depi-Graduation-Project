// ============================================================================
// OWNER: SAMA — CLIENT: PICK UP HISTORY (Filters, Reschedule & Cancel)
// ============================================================================
import { useState } from "react";
import { CalendarClock, History } from "lucide-react";
import { api } from "../../api";
import { useAutoRefresh } from "../../sync";
import { useLang } from "../../i18n";
import { PageHead, Panel } from "../../components/CustomerUI";
import PickupList from "../../components/PickupList";

const STATUS_OPTIONS = [
  "All",
  "Pending",
  "Assigned",
  "In Progress",
  "Completed",
  "Awarded",
  "Cancelled",
];

export default function HistoryPage() {
  const { t, tStatus } = useLang();
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("All");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await api("/pickups");
      setRows(res.pickups);
    } catch (err) {
      setError(err.message);
    }
  }

  useAutoRefresh(load, []);

  async function cancel(id) {
    if (!confirm("Cancel this pickup?")) return;
    try {
      await api(`/pickups/${id}/cancel`, { method: "PATCH" });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveReschedule(e) {
    e.preventDefault();
    if (!editing) return;
    setError("");
    try {
      await api(`/pickups/${editing.id}/reschedule`, {
        method: "PATCH",
        body: JSON.stringify({
          pickupDate: editing.pickupDate,
          pickupTime: editing.pickupTime,
        }),
      });
      setEditing(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const list = rows.filter((x) => filter === "All" || x.status === filter);

  return (
    <>
      <PageHead tag={t("yourActivity")} title={t("historyTitle")} desc={t("historyDesc")} />
      <Panel title={t("allRequests")}>
        <div className="filter">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {tStatus(s)}
              </option>
            ))}
          </select>
        </div>

        {error && <p className="error">{error}</p>}

        {editing && (
          <form className="reschedule-box" onSubmit={saveReschedule}>
            <b>
              <CalendarClock size={15} /> {t("reschedule")} #{editing.code}
            </b>
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              required
              value={editing.pickupDate}
              onChange={(e) => setEditing({ ...editing, pickupDate: e.target.value })}
            />
            <select
              value={editing.pickupTime}
              onChange={(e) => setEditing({ ...editing, pickupTime: e.target.value })}
            >
              <option value="Morning">{t("slotMorning")}</option>
              <option value="Afternoon">{t("slotAfternoon")}</option>
              <option value="Evening">{t("slotEvening")}</option>
            </select>
            <button type="submit" className="primary">
              {t("save")}
            </button>
            <button type="button" className="secondary" onClick={() => setEditing(null)}>
              {t("close")}
            </button>
          </form>
        )}

        {!list.length ? (
          <div className="empty">
            <History />
            <b>{t("noRequestsFound")}</b>
          </div>
        ) : (
          <PickupList
            rows={list}
            renderActions={(x) =>
              ["Pending", "Confirmed"].includes(x.status) && (
                <>
                  <button
                    type="button"
                    className="btn-resched"
                    onClick={() =>
                      setEditing({
                        id: x._id,
                        code: x.requestCode || x._id.slice(-6).toUpperCase(),
                        pickupDate: new Date(x.pickupDate).toISOString().slice(0, 10),
                        pickupTime: x.pickupTime || "Morning",
                      })
                    }
                  >
                    {t("reschedule")}
                  </button>
                  <button type="button" className="btn-cancel" onClick={() => cancel(x._id)}>
                    {t("cancel")}
                  </button>
                </>
              )
            }
          />
        )}
      </Panel>
    </>
  );
}
