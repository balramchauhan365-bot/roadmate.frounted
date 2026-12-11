import React, { useEffect, useState } from "react";
import { api, rows, fmtDateTime, money } from "../api.js";
import { Empty, Form, Modal, PageHead, Spinner, useToast } from "../ui.jsx";

// Transporter: loads published by linked brokers. Taking a load creates the transporter's own working copy.
export default function VendorLoads() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [sel, setSel] = useState(null);
  const load = () => api("/vendors/loads").then((j) => setList(rows(j))).catch((e) => { toast(e.message, "bad"); setList([]); });
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  return (
    <>
      <PageHead title="Vendor loads" sub="Loads published by brokers you are linked with. Take a load with one of your verified drivers and vehicles." />
      {!list ? <Spinner /> : list.length === 0 ? <Empty title="No vendor loads right now" text="Link a broker under Vendors & brokers. When they publish a load it appears here." /> : (
        <div className="cards">
          {list.map((f) => (
            <section className="panel" key={f.id}>
              <h2 className="section">{f.source_city} → {f.destination_city}</h2>
              <div className="line"><div><strong>{money(f.rate ?? f.fare)}</strong><small>{f.vehicle_type} · {f.required_capacity} {f.capacity_unit} · {f.goods_type}</small></div></div>
              <small className="muted">Pickup {fmtDateTime(f.pickup_start)} · From {f.vendor_company_name}</small>
              <div style={{ marginTop: 10 }}><button className="btn primary" onClick={() => setSel(f)}>Take this load</button></div>
            </section>
          ))}
        </div>
      )}
      {sel && (
        <Modal title={`Take load: ${sel.source_city} → ${sel.destination_city}`} onClose={() => setSel(null)}>
          <p className="muted">Choose a verified, available driver and a verified vehicle of type {sel.vehicle_type} with enough capacity.</p>
          <Form
            fields={[{ name: "driver_id", label: "Driver", source: "driver", required: true }, { name: "vehicle_id", label: "Vehicle", source: "vehicle", required: true }]}
            submitLabel="Take load"
            onCancel={() => setSel(null)}
            onSubmit={async (v) => { await api(`/vendors/loads/${sel.id}/take`, { method: "POST", body: v }); toast("Load taken. The driver has received your offer."); setSel(null); load(); }}
          />
        </Modal>
      )}
    </>
  );
}
