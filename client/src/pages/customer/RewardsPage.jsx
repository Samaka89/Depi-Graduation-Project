import { useState } from "react";
import { Gift } from "lucide-react";
import { api } from "../../api";
import { useAutoRefresh } from "../../sync";
import { PageHead, Panel } from "../../components/CustomerUI";

export default function RewardsPage() {
  const [data, setData] = useState({
    points: 0,
    totalRecycledKg: 0,
    co2SavedKg: 0,
    completedPickups: 0,
    rewards: [],
    transactions: [],
  });
  const [busyId, setBusyId] = useState("");
  const [voucherBanner, setVoucherBanner] = useState(null);
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");

  function loadRewards() {
    api("/rewards")
      .then((res) => {
        setError("");
        setData({
          points: res.points || 0,
          totalRecycledKg: res.totalRecycledKg || 0,
          co2SavedKg: res.co2SavedKg || 0,
          completedPickups: res.completedPickups || 0,
          rewards: res.rewards || [],
          transactions: res.transactions || [],
        });
      })
      .catch((err) => setError(err.message));
  }

  useAutoRefresh(loadRewards, []);

  async function handleRedeem(reward) {
    setError("");
    setBusyId(reward.id);
    try {
      const res = await api("/rewards/redeem", {
        method: "POST",
        body: JSON.stringify({ rewardId: reward.id }),
      });
      setVoucherBanner({ title: reward.title, code: res.voucherCode });
      loadRewards();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  function copyCode(code) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(""), 2000);
  }

  const tier =
    data.points >= 1000
      ? "Planet Hero"
      : data.points >= 500
        ? "Green Champion"
        : data.points >= 200
          ? "Eco Explorer"
          : "Seedling";

  return (
    <>
      <PageHead
        tag="REWARDS & IMPACT"
        title="Your green rewards"
        desc="Redeem ECO points for real perks and track your environmental impact."
      />

      <div className="rewards-hero">
        <div className="points">
          <div>
            <span className="tier-pill">{tier}</span>
            <span>AVAILABLE ECO POINTS</span>
            <strong>{data.points}</strong>
            <small className="points-sub">Earn more points from every completed pickup</small>
          </div>
          <Gift size={54} />
        </div>

        <div className="panel impact-card">
          <h2>Environmental impact</h2>
          <div className="impact-grid">
            <div>
              <strong>{data.totalRecycledKg} kg</strong>
              <span>Recycled waste</span>
            </div>
            <div>
              <strong>{data.co2SavedKg} kg</strong>
              <span>CO2 prevented</span>
            </div>
            <div>
              <strong>{data.completedPickups}</strong>
              <span>Completed pickups</span>
            </div>
          </div>
        </div>
      </div>

      {voucherBanner && (
        <div className="voucher-banner">
          <div>
            <b>Reward Unlocked: {voucherBanner.title}</b>
            <p>Present this voucher code at checkout or partner stores:</p>
          </div>
          <div className="voucher-code-box">
            <code>{voucherBanner.code}</code>
            <button type="button" className="secondary" onClick={() => copyCode(voucherBanner.code)}>
              {copied === voucherBanner.code ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <h2 className="subhead">Rewards catalogue</h2>
      <div className="rewards">
        {data.rewards.map((x) => {
          const canRedeem = data.points >= x.points;
          const pct = Math.min(100, Math.round((data.points / x.points) * 100));
          return (
            <div className="panel reward-card" key={x.id}>
              <div className="reward-top">
                <span className="reward-cat">{x.category || "Eco Perk"}</span>
                <Gift size={24} />
              </div>
              <h3>{x.title}</h3>
              <p>{x.description}</p>
              <div className="reward-footer">
                <div className="reward-cost">
                  <b>{x.points} ECO pts</b>
                  {!canRedeem && (
                    <small className="muted">Need {x.points - data.points} more pts</small>
                  )}
                </div>
                {!canRedeem && (
                  <div className="reward-bar">
                    <div style={{ width: `${pct}%` }} />
                  </div>
                )}
                <button
                  type="button"
                  className={canRedeem ? "primary reward-btn" : "secondary reward-btn"}
                  disabled={!canRedeem || busyId === x.id}
                  onClick={() => handleRedeem(x)}
                >
                  {busyId === x.id ? "Redeeming..." : canRedeem ? "Redeem Reward" : "Locked"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: "26px" }}>
        <Panel title="Points & voucher history">
          {!data.transactions.length ? (
            <div className="empty">
              <Gift />
              <b>No reward transactions yet</b>
              <p>Complete pickups to earn ECO points or redeem rewards above.</p>
            </div>
          ) : (
            <div className="tx-list">
              {data.transactions.map((tx) => {
                const isEarned = tx.type === "earned";
                return (
                  <div className="tx-row" key={tx._id}>
                    <div>
                      <b>{tx.title}</b>
                      <p className="muted">
                        {new Date(tx.createdAt).toLocaleString()}
                        {tx.reason ? ` · ${tx.reason}` : ""}
                      </p>
                    </div>
                    <div className="tx-right">
                      {tx.voucherCode && (
                        <button
                          type="button"
                          className="voucher-chip"
                          onClick={() => copyCode(tx.voucherCode)}
                          title="Copy voucher code"
                        >
                          {copied === tx.voucherCode ? "Copied!" : tx.voucherCode}
                        </button>
                      )}
                      <span className={isEarned ? "tx-pts earned" : "tx-pts redeemed"}>
                        {isEarned ? `+${tx.points}` : `-${tx.points}`} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
