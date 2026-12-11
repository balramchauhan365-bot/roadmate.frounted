import React, { useEffect, useState } from "react";
import { api, rows, fetchAll, money } from "../api.js";
import { PageHead, Spinner, useToast } from "../ui.jsx";

const Bars = ({ title, items }) => {
  const max = Math.max(1, ...items.map((i) => i.total));
  return (
    <section className="panel">
      <h2 className="section">{title}</h2>
      {items.length === 0 && <p className="muted">No data yet</p>}
      {items.map((i) => <div className="bar" key={i.label}><span>{String(i.label).replace(/_/g, " ").toLowerCase()}</span><div><i style={{ width: `${(i.total / max) * 100}%` }} /></div><b>{i.total}</b></div>)}
    </section>
  );
};
const fromStatus = (list) => list.map((r) => ({ label: r.status, total: Number(r.count) }));

export default function ReportsLite() {
  const toast = useToast();
  const [range, setRange] = useState({ from: "", to: "" });
  const [d, setD] = useState(null);
  const load = async (r = range) => {
    try {
      const [s, payments] = await Promise.all([api("/reports/summary", { query: r }), fetchAll("/payments").catch(() => [])]);
      setD({ ...s.data, payments });
    } catch (e) { toast(e.message, "bad"); setD({ freight_by_status: [], trips_by_status: [], vehicle_utilization: [], driver_activity: [], financial: {}, delivery: {}, payments: [] }); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);
  if (!d) return <Spinner label="Building reports" />;

  const freightTotal = d.freight_by_status.reduce((s, r) => s + Number(r.count), 0);
  const delivered = d.trips_by_status.filter((r) => ["DELIVERED", "CLOSED"].includes(r.status)).reduce((s, r) => s + Number(r.count), 0);
  const vehiclesUsed = d.vehicle_utilization.filter((v) => Number(v.trips) > 0).length;
  const util = d.vehicle_utilization.length ? Math.round((vehiclesUsed / d.vehicle_utilization.length) * 100) : 0;
  const paid = d.payments.filter((p) => ["PAID", "COMPLETED"].includes(p.status)).reduce((s, p) => s + Number(p.amount || 0), 0);
  const pending = d.payments.filter((p) => p.status === "PENDING").reduce((s, p) => s + Number(p.amount || 0), 0);
  const name = (x) => [x.first_name, x.last_name].filter(Boolean).join(" ") || "Driver";

  return (
    <>
      <PageHead title="Reports" sub="Freight, vehicle use, driver activity, deliveries and money, from your own records." />
      <div className="form-actions" style={{ justifyContent: "flex-start", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <label>From <input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>
        <label>To <input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>
        <button className="btn primary sm" onClick={() => load(range)}>Apply</button>
        <button className="btn ghost sm" onClick={() => { const r = { from: "", to: "" }; setRange(r); load(r); }}>Clear</button>
      </div>
      <div className="kpis">
        <div className="kpi"><span className="kpi-v">{freightTotal}</span><span className="kpi-l">Freight posted</span></div>
        <div className="kpi"><span className="kpi-v">{delivered}</span><span className="kpi-l">Trips delivered</span></div>
        <div className="kpi"><span className="kpi-v">{util}%</span><span className="kpi-l">Vehicles used</span></div>
        <div className="kpi"><span className="kpi-v">{d.delivery?.avg_hours_pickup_to_delivery ?? "—"}</span><span className="kpi-l">Avg hours, pickup to delivery</span></div>
        <div className="kpi gold"><span className="kpi-v">{money(d.financial?.total_freight_value)}</span><span className="kpi-l">Delivered freight value</span></div>
        <div className="kpi"><span className="kpi-v">{money(paid)}</span><span className="kpi-l">Payments recorded paid</span></div>
        <div className="kpi"><span className="kpi-v">{money(pending)}</span><span className="kpi-l">Payments pending</span></div>
      </div>
      <div className="cards" style={{ marginTop: 18 }}>
        <Bars title="Freight by status" items={fromStatus(d.freight_by_status)} />
        <Bars title="Delivery status (trips)" items={fromStatus(d.trips_by_status)} />
        <Bars title="Vehicle utilisation (trips)" items={d.vehicle_utilization.slice(0, 8).map((v) => ({ label: v.vehicle_number, total: Number(v.trips) }))} />
        <Bars title="Driver activity (trips)" items={d.driver_activity.slice(0, 8).map((x) => ({ label: name(x), total: Number(x.trips) }))} />
      </div>
    </>
  );
}
