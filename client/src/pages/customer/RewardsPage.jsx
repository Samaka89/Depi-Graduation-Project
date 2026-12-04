// ============================================================================
// OWNER: MOHAMED — CLIENT: REWARD & IMPACT POINTS
// ============================================================================
import { useState } from "react";
import { Gift } from "lucide-react";
import { api } from "../../api";
import { useAutoRefresh } from "../../sync";
import { useLang } from "../../i18n";
import { PageHead, Panel } from "../../components/CustomerUI";

export default function RewardsPage() {
  const { t } = useLang();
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
      ? t("tierHero")
      : data.points >= 500
        ? t("tierChamp")
        : data.points >= 200
          ? t("tierExplorer")
          : t("tierSeedling");

  return (
    <>
      <PageHead tag={t("rewardsTag")} title={t("rewardsTitle")} desc={t("rewardsDesc")} />

      <div className="rewards-hero">
        <div className="points">
          <div>
            <span className="tier-pill">{tier}</span>
            <span>{t("availEcoPoints")}</span>
            <strong>{data.points}</strong>
            <small className="points-sub">{t("earnMoreSub")}</small>
          </div>
          <Gift size={54} />
        </div>

        <div className="panel impact-card">
          <h2>{t("envImpact")}</h2>
          <div className="impact-grid">
            <div>
              <strong>{data.totalRecycledKg} kg</strong>
              <span>{t("recycledWaste")}</span>
            </div>
            <div>
              <strong>{data.co2SavedKg} kg</strong>
              <span>{t("co2Prevented")}</span>
            </div>
            <div>
              <strong>{data.completedPickups}</strong>
              <span>{t("completedPickupsLbl")}</span>
            </div>
          </div>
        </div>
      </div>

      {voucherBanner && (
        <div className="voucher-banner">
          <div>
            <b>
              {t("rewardUnlocked")} {voucherBanner.title}
            </b>
            <p>{t("voucherHint")}</p>
          </div>
          <div className="voucher-code-box">
            <code>{voucherBanner.code}</code>
            <button type="button" className="secondary" onClick={() => copyCode(voucherBanner.code)}>
              {copied === voucherBanner.code ? t("copied") : t("copy")}
            </button>
          </div>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <h2 className="subhead">{t("rewardsCatalog")}</h2>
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
                    <small className="muted">
                      {t("needMorePts").replace("{pts}", x.points - data.points)}
                    </small>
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
                  {busyId === x.id
                    ? t("redeeming")
                    : canRedeem
                      ? t("redeemReward")
                      : t("locked")}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: "26px" }}>
        <Panel title={t("txHistory")}>
          {!data.transactions.length ? (
            <div className="empty">
              <Gift />
              <b>{t("noTxYet")}</b>
              <p>{t("noTxDesc")}</p>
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
                          title={t("copy")}
                        >
                          {copied === tx.voucherCode ? t("copied") : tx.voucherCode}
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
