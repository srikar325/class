import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getPartners,
  addPartner,
  updatePartner,
  deletePartner,
} from "../services/deliveryservice.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import "./Pages.css";
import "./Admin.css";

const VEHICLES = ["Bike", "Scooter", "Bicycle", "Van", "Auto"];

const css = `
.dp-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
.dp-card { padding: 16px; background: #fffaf5; border: 1px solid #fde4cf; border-radius: 18px; }
.dp-card.off { opacity: 0.6; }
.dp-name { font-weight: 700; color: #1c1917; }
.dp-sub { margin-top: 2px; font-size: 13px; color: #78716c; }
.dp-pill { display: inline-block; margin-top: 8px; padding: 3px 10px; font-size: 12px; font-weight: 700; border-radius: 999px; color: #9a3412; background: #ffedd5; }
.dp-pill.free { color: #166534; background: #e7f8ee; }
.dp-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.dp-form-field select { padding: 12px 14px; font-family: inherit; font-size: 15px; background: #fdf3ea; border: 2px solid transparent; border-radius: 12px; }
`;

function AdminDeliveryPartners() {
  const [partners, setPartners] = useState([]);
  const [form, setForm] = useState({ name: "", phone: "", vehicle: "Bike", area: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    try {
      const data = await getPartners();
      setPartners(data.partners);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleAdd = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (form.name.trim().length < 2) {
      setError("Enter the partner's name");
      return;
    }

    if (!/^\d{10}$/.test(form.phone.trim())) {
      setError("Phone number must be 10 digits");
      return;
    }

    setSaving(true);

    try {
      await addPartner(form);
      setForm({ name: "", phone: "", vehicle: "Bike", area: "" });
      setMessage("Delivery partner added");
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (partner) => {
    setError("");
    setMessage("");
    setBusyId(partner._id);

    try {
      await updatePartner(partner._id, { isActive: !partner.isActive });
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = async (partner) => {
    if (!window.confirm(`Delete ${partner.name}? This cannot be undone.`)) return;

    setError("");
    setMessage("");
    setBusyId(partner._id);

    try {
      await deletePartner(partner._id);
      setMessage("Delivery partner deleted");
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="admin-wrap">
      <style>{css}</style>

      <div className="admin-head">
        <h2>Delivery partners</h2>
        <Link to="/admin" className="admin-btn admin-btn-ghost">
          ← Dashboard
        </Link>
      </div>

      {message && <p className="notice notice-success">{message}</p>}
      {error && <p className="notice notice-error">{error}</p>}

      <form className="admin-card" onSubmit={handleAdd} noValidate>
        <h3>Add a delivery partner</h3>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="dp-name">Name</label>
            <input id="dp-name" name="name" value={form.name} onChange={handleChange} placeholder="Ravi Kumar" />
          </div>

          <div className="form-field">
            <label htmlFor="dp-phone">Phone (10 digits)</label>
            <input id="dp-phone" name="phone" value={form.phone} onChange={handleChange} inputMode="numeric" maxLength={10} placeholder="9876543210" />
          </div>

          <div className="form-field dp-form-field">
            <label htmlFor="dp-vehicle">Vehicle</label>
            <select id="dp-vehicle" name="vehicle" value={form.vehicle} onChange={handleChange}>
              {VEHICLES.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="dp-area">Area they cover (optional)</label>
            <input id="dp-area" name="area" value={form.area} onChange={handleChange} placeholder="Vizianagaram" />
          </div>
        </div>

        <div className="form-actions" style={{ marginTop: "18px" }}>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
            {saving ? "Adding..." : "Add partner"}
          </button>
        </div>
      </form>

      <div className="admin-card">
        <h3>All partners</h3>

        {loading ? (
          <p className="admin-empty">Loading...</p>
        ) : partners.length === 0 ? (
          <p className="admin-empty">No delivery partners yet. Add your first one above.</p>
        ) : (
          <div className="dp-list">
            {partners.map((p) => (
              <div className={`dp-card ${p.isActive ? "" : "off"}`} key={p._id}>
                <p className="dp-name">{p.name}</p>
                <p className="dp-sub">📞 {p.phone}</p>
                <p className="dp-sub">
                  🛵 {p.vehicle}
                  {p.area && ` · 📍 ${p.area}`}
                </p>

                <span className={`dp-pill ${p.openOrders === 0 ? "free" : ""}`}>
                  {p.isActive
                    ? p.openOrders === 0
                      ? "Free"
                      : `${p.openOrders} open order${p.openOrders === 1 ? "" : "s"}`
                    : "Switched off"}
                </span>

                <div className="dp-actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost admin-btn-small"
                    disabled={busyId === p._id}
                    onClick={() => toggleActive(p)}
                  >
                    {p.isActive ? "Switch off" : "Switch on"}
                  </button>

                  <button
                    type="button"
                    className="admin-btn admin-btn-danger admin-btn-small"
                    disabled={busyId === p._id}
                    onClick={() => handleDelete(p)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDeliveryPartners;