import React, { useEffect, useState } from "react";
import { api, rows } from "../api.js";
import { Form, PageHead, Spinner, useToast } from "../ui.jsx";

// Admin: feature flags / config and master data.
export default function Settings() {
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [masters, setMasters] = useState(null);
  const load = () => {
    api("/admin/settings").then((j) => setSettings(rows(j))).catch((e) => toast(e.message, "bad"));
    api("/masters").then((j) => setMasters(j.data || {})).catch(() => setMasters({}));
  };
  useEffect(load, []); // eslint-disable-line

  const save = async (key, value) => {
    try { await api(`/admin/settings/${key}`, { method: "PUT", body: { value } }); toast("Saved"); load(); } catch (e) { toast(e.message, "bad"); }
  };
  if (!settings || !masters) return <Spinner />;
  const types = Object.keys(masters);

  return (
    <>
      <PageHead title="Settings" sub="Feature flags, defaults and master data used across the platform." />
      <section className="panel">
        <h2 className="section">Feature flags and defaults</h2>
        {settings.map((s) => {
          const isBool = s.setting_value === "true" || s.setting_value === "false";
          return (
            <div className="line" key={s.setting_key}>
              <div><strong>{s.setting_key.replace(/_/g, " ")}</strong><small>{s.description}</small></div>
              {isBool
                ? <button className={`btn sm ${s.setting_value === "true" ? "primary" : "ghost"}`} onClick={() => save(s.setting_key, s.setting_value === "true" ? "false" : "true")}>{s.setting_value === "true" ? "On" : "Off"}</button>
                : <input style={{ width: 90 }} defaultValue={s.setting_value} onBlur={(e) => e.target.value !== s.setting_value && save(s.setting_key, e.target.value)} />}
            </div>
          );
        })}
      </section>
      <section className="panel" style={{ marginTop: 18 }}>
        <h2 className="section">Master data</h2>
        {types.map((t) => (
          <div key={t} style={{ marginBottom: 12 }}>
            <strong>{t.replace(/_/g, " ")}</strong>
            <div className="muted">{masters[t].map((m) => m.label).join(" · ")}</div>
          </div>
        ))}
        <h3 className="section" style={{ marginTop: 16 }}>Add a value</h3>
        <Form
          fields={[
            { name: "master_type", label: "Type", options: types.length ? types : ["GOODS_CATEGORY"], required: true },
            { name: "code", label: "Code", required: true, placeholder: "e.g. CEMENT" },
            { name: "label", label: "Label", required: true, placeholder: "e.g. Cement" },
          ]}
          submitLabel="Add"
          onSubmit={async (v) => { await api("/masters", { method: "POST", body: v }); toast("Added"); load(); }}
        />
      </section>
    </>
  );
}
