import React, { useEffect, useState } from "react";
import { api, rows, fmtDateTime } from "../api.js";
import { Badge, Empty, PageHead, Spinner } from "../ui.jsx";

// Broker: follow loads that a transporter has taken. Shows only what the broker is allowed to see.
export default function LoadTracking() {
  const [list, setList] = useState(null);
  useEffect(() => {
    (async () => {
      const freights = rows(await api("/freights", { query: { limit: 100 } }).catch(() => ({ data: [] }))).filter((f) => f.status !== "DRAFT");
      const out = await Promise.all(freights.map(async (f) => {
        const p = await api(`/vendors/progress/${f.id}`).then((j) => j.data).catch(() => null);
        return { f, p };
      }));
      setList(out);
    })();
  }, []);
  return (
    <>
      <PageHead title="Load tracking" sub="See which transporter took your load and how far it has moved." />
      {!list ? <Spinner /> : list.length === 0 ? <Empty title="No published loads yet" text="Publish a freight to start tracking it." /> : (
        <div className="cards">
          {list.map(({ f, p }) => (
            <section className="panel" key={f.id}>
              <h2 className="section">{f.source_city || "—"} → {f.destination_city || "—"}</h2>
              <div className="line"><div><strong>{f.freight_id}</strong><small>{f.goods_type} · {f.vehicle_type}</small></div><Badge value={f.status} /></div>
              {p?.taken ? (
                <>
                  <div className="line"><div><strong>{p.transporter_name}</strong><small>Transporter</small></div></div>
                  <div className="line"><div><strong>{[p.driver_first_name, p.driver_last_name].filter(Boolean).join(" ") || "—"}</strong><small>Driver · {p.vehicle_number || "no vehicle yet"}</small></div></div>
                  <div className="line"><div><strong>{p.trip_status ? p.trip_status.replace(/_/g, " ") : "Not started"}</strong><small>{p.delivered_at ? `Delivered ${fmtDateTime(p.delivered_at)}` : p.in_transit_at ? `In transit since ${fmtDateTime(p.in_transit_at)}` : "Trip status"}</small></div></div>
                </>
              ) : <p className="muted">Waiting for a transporter to take this load.</p>}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
