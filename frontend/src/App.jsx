import React, { useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function money(v) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(v || 0);
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function statusClass(estado) {
  if (estado === "pendiente") return "badge gray";
  if (estado === "en_proceso") return "badge blue";
  if (estado === "terminado") return "badge green";
  if (estado === "entregado") return "badge cyan";
  return "badge red";
}

function statusLabel(estado) {
  const map = {
    pendiente: "Pendiente",
    en_proceso: "En proceso",
    terminado: "Terminado",
    entregado: "Entregado",
    cancelado: "Cancelado",
  };
  return map[estado] || estado;
}

async function api(path, options = {}) {
  const token = localStorage.getItem("jng_token");
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    let msg = "Error";
    try {
      const data = await res.json();
      msg = data.error || msg;
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}

export default function App() {
  const [tokenChecked, setTokenChecked] = useState(false);
  const [session, setSession] = useState(null);
  const [login, setLogin] = useState({ username: "julian", password: "1234" });
  const [loginError, setLoginError] = useState("");

  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [turns, setTurns] = useState([]);

  const [tab, setTab] = useState("dashboard");
  const [clientSearch, setClientSearch] = useState("");
  const [turnSearch, setTurnSearch] = useState("");
  const [turnDateFilter, setTurnDateFilter] = useState(todayISO());
  const [selectedSummaryMonth, setSelectedSummaryMonth] = useState(todayISO().slice(0, 7));

  const [newClient, setNewClient] = useState({ nombre: "", telefono: "", patente: "", vehiculo: "", notas: "" });
  const [newService, setNewService] = useState({ nombre: "", precio: "", duracion: "", publico: true });
  const [newTurn, setNewTurn] = useState({ cliente_id: "", servicio_id: "", fecha: todayISO(), hora: "10:00", notas: "" });

  const [editingClient, setEditingClient] = useState(null);
  const [editingTurn, setEditingTurn] = useState(null);

  const [showNewClient, setShowNewClient] = useState(false);
  const [showNewTurn, setShowNewTurn] = useState(false);
  const [showNewService, setShowNewService] = useState(false);
  const [showEditClient, setShowEditClient] = useState(false);
  const [showEditTurn, setShowEditTurn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("jng_token");
    const sessionRaw = localStorage.getItem("jng_session");
    if (token && sessionRaw) {
      setSession(JSON.parse(sessionRaw));
    }
    setTokenChecked(true);
  }, []);

  async function loadAll() {
    const [c, s, t] = await Promise.all([
      api("/clients"),
      api("/services"),
      api("/turns"),
    ]);
    setClients(c);
    setServices(s);
    setTurns(t);
  }

  useEffect(() => {
    if (session) loadAll().catch(console.error);
  }, [session]);

  async function handleLogin(e) {
    e?.preventDefault?.();
    try {
      const data = await api("/login", {
        method: "POST",
        body: JSON.stringify(login),
      });
      localStorage.setItem("jng_token", data.token);
      localStorage.setItem("jng_session", JSON.stringify(data.user));
      setSession(data.user);
      setLoginError("");
    } catch (err) {
      setLoginError(err.message);
    }
  }

  function logout() {
    localStorage.removeItem("jng_token");
    localStorage.removeItem("jng_session");
    setSession(null);
  }

  const turnsDetailed = useMemo(() => {
    return turns
      .map((t) => ({
        ...t,
        cliente: clients.find((c) => c.id === t.cliente_id),
        servicio: services.find((s) => s.id === t.servicio_id),
      }))
      .sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
  }, [turns, clients, services]);

  const todayTurns = turnsDetailed.filter((t) => t.fecha === todayISO());
  const filteredTurns = turnsDetailed.filter((t) => {
    const matchesDate = !turnDateFilter || t.fecha === turnDateFilter;
    const query = turnSearch.toLowerCase();
    const matchesSearch = [t.cliente?.nombre, t.cliente?.patente, t.cliente?.vehiculo, t.servicio?.nombre]
      .join(" ")
      .toLowerCase()
      .includes(query);
    return matchesDate && matchesSearch;
  });

  const filteredClients = clients.filter((c) =>
    [c.nombre, c.telefono, c.patente, c.vehiculo].join(" ").toLowerCase().includes(clientSearch.toLowerCase())
  );

  const inProgress = todayTurns.filter((t) => t.estado === "en_proceso").length;
  const finished = todayTurns.filter((t) => t.estado === "terminado" || t.estado === "entregado").length;
  const dayTotal = todayTurns.filter((t) => t.cobrado).reduce((acc, t) => acc + (t.servicio?.precio || 0), 0);
  const totalCobrado = turnsDetailed.filter((t) => t.cobrado).reduce((acc, t) => acc + (t.servicio?.precio || 0), 0);
  const selectedDayTotal = turnsDetailed
    .filter((t) => t.cobrado && (!turnDateFilter || t.fecha === turnDateFilter))
    .reduce((acc, t) => acc + (t.servicio?.precio || 0), 0);
  const selectedMonthTotal = turnsDetailed
    .filter((t) => t.cobrado && t.fecha.startsWith(selectedSummaryMonth))
    .reduce((acc, t) => acc + (t.servicio?.precio || 0), 0);
  const selectedMonthCount = turnsDetailed.filter((t) => t.fecha.startsWith(selectedSummaryMonth)).length;

  async function addClient(e) {
    e?.preventDefault?.();
    await api("/clients", { method: "POST", body: JSON.stringify(newClient) });
    setNewClient({ nombre: "", telefono: "", patente: "", vehiculo: "", notas: "" });
    setShowNewClient(false);
    loadAll();
  }

  async function saveEditedClient(e) {
    e?.preventDefault?.();
    await api(`/clients/${editingClient.id}`, { method: "PUT", body: JSON.stringify(editingClient) });
    setEditingClient(null);
    setShowEditClient(false);
    loadAll();
  }

  async function addService(e) {
    e?.preventDefault?.();
    await api("/services", {
      method: "POST",
      body: JSON.stringify({
        ...newService,
        precio: Number(newService.precio),
        duracion: Number(newService.duracion),
      }),
    });
    setNewService({ nombre: "", precio: "", duracion: "", publico: true });
    setShowNewService(false);
    loadAll();
  }

  async function addTurn(e) {
    e?.preventDefault?.();
    await api("/turns", {
      method: "POST",
      body: JSON.stringify({
        ...newTurn,
        cliente_id: Number(newTurn.cliente_id),
        servicio_id: Number(newTurn.servicio_id),
      }),
    });
    setNewTurn({ cliente_id: "", servicio_id: "", fecha: todayISO(), hora: "10:00", notas: "" });
    setShowNewTurn(false);
    loadAll();
  }

  async function saveEditedTurn(e) {
    e?.preventDefault?.();
    await api(`/turns/${editingTurn.id}`, {
      method: "PUT",
      body: JSON.stringify({
        ...editingTurn,
        cliente_id: Number(editingTurn.cliente_id),
        servicio_id: Number(editingTurn.servicio_id),
      }),
    });
    setEditingTurn(null);
    setShowEditTurn(false);
    loadAll();
  }

  async function deleteTurn(id) {
    if (!window.confirm("¿Eliminar este turno?")) return;
    await api(`/turns/${id}`, { method: "DELETE" });
    loadAll();
  }

  async function advanceTurn(id) {
    const t = turns.find((x) => x.id === id);
    const flow = ["pendiente", "en_proceso", "terminado", "entregado"];
    const idx = flow.indexOf(t.estado);
    const next = idx >= 0 && idx < flow.length - 1 ? flow[idx + 1] : t.estado;
    await api(`/turns/${id}`, { method: "PUT", body: JSON.stringify({ ...t, estado: next }) });
    loadAll();
  }

  async function chargeTurn(id, medio_pago) {
    const t = turns.find((x) => x.id === id);
    await api(`/turns/${id}`, {
      method: "PUT",
      body: JSON.stringify({ ...t, cobrado: true, medio_pago }),
    });
    loadAll();
  }

  if (!tokenChecked) return null;

  if (!session) {
    return (
      <div className="page login-page">
        <div className="login-wrap">
          <div className="card login-card">
            <div className="brand-row">
              <div className="logo-mark">🚗</div>
              <div>
                <h1>JN Garage Detail</h1>
                <p>Panel del lavadero</p>
              </div>
            </div>
            <div className="hero-box">
              <span className="eyebrow">Berazategui · Detailing</span>
              <h2>Lavadero, agenda y caja en un solo lugar</h2>
              <p>Entrá con tu usuario para manejar clientes, turnos, servicios y cobros.</p>
            </div>
            <form className="form-grid" onSubmit={handleLogin}>
              <label>Usuario<input value={login.username} onChange={(e) => setLogin({ ...login, username: e.target.value })} /></label>
              <label>Contraseña<input type="password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} /></label>
              {loginError ? <div className="alert error">{loginError}</div> : null}
              <button className="btn primary" type="submit">Entrar</button>
              <div className="demo-help">Demo: usuario <b>julian</b> y clave <b>1234</b></div>
            </form>
          </div>
          <div className="card side-card">
            <h3>Versión con backend real</h3>
            <ul className="feature-list">
              <li>API Flask</li>
              <li>Base PostgreSQL o SQLite local</li>
              <li>Login con token</li>
              <li>Clientes, turnos, servicios y caja</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="app-shell">
        <header className="topbar card">
          <div>
            <h1>JN Garage Detail</h1>
            <p>Berazategui · WhatsApp 1157933932 · @JNGarageDetail</p>
          </div>
          <div className="top-actions">
            <span className="badge outline">{session.nombre} · {session.rol}</span>
            <button className="btn ghost" onClick={logout}>Salir</button>
          </div>
        </header>

        <section className="summary-grid">
          <SummaryCard title="Turnos de hoy" value={todayTurns.length} />
          <SummaryCard title="En proceso" value={inProgress} />
          <SummaryCard title="Terminados" value={finished} />
          <SummaryCard title="Caja del día" value={money(dayTotal)} />
        </section>

        <nav className="tabs">
          {["dashboard", "clientes", "turnos", "servicios", "caja"].map((name) => (
            <button key={name} className={`tab ${tab === name ? "active" : ""}`} onClick={() => setTab(name)}>
              {name === "dashboard" ? "Dashboard" : name.charAt(0).toUpperCase() + name.slice(1)}
            </button>
          ))}
        </nav>

        {tab === "dashboard" && (
          <section className="card section-card">
            <div className="section-head"><h2>Agenda del día</h2></div>
            <div className="filters two">
              <input placeholder="Buscar por patente, cliente o servicio" value={turnSearch} onChange={(e) => setTurnSearch(e.target.value)} />
              <input type="date" value={turnDateFilter} onChange={(e) => setTurnDateFilter(e.target.value)} />
            </div>
            <div className="stack">
              {todayTurns.map((t) => (
                <div key={t.id} className="item-card">
                  <div>
                    <div className="item-title">{t.hora} · {t.cliente?.nombre}</div>
                    <div className="item-sub">{t.cliente?.vehiculo} · {t.cliente?.patente || "Sin patente"}</div>
                    <div className="item-sub">{t.servicio?.nombre} · {money(t.servicio?.precio)} · canal {t.canal}</div>
                  </div>
                  <div className="action-wrap">
                    <span className={statusClass(t.estado)}>{statusLabel(t.estado)}</span>
                    <button className="btn ghost" onClick={() => advanceTurn(t.id)}>Avanzar estado</button>
                    {!t.cobrado ? (
                      <>
                        <button className="btn ghost" onClick={() => chargeTurn(t.id, "efectivo")}>Efectivo</button>
                        <button className="btn primary" onClick={() => chargeTurn(t.id, "transferencia")}>Transferencia</button>
                      </>
                    ) : (
                      <span className="badge outline">Cobrado · {t.medio_pago || t.medioPago}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "clientes" && (
          <section className="card section-card">
            <div className="section-head">
              <h2>Clientes</h2>
              <button className="btn primary" onClick={() => setShowNewClient(true)}>Nuevo cliente</button>
            </div>
            <div className="filters">
              <input placeholder="Buscar por nombre, patente o vehículo" value={clientSearch} onChange={(e) => setClientSearch(e.target.value)} />
            </div>
            <div className="grid-cards">
              {filteredClients.map((c) => (
                <div key={c.id} className="mini-card">
                  <div className="item-title">{c.nombre}</div>
                  <div className="item-sub">{c.vehiculo}</div>
                  <div className="text-line">Tel: {c.telefono}</div>
                  <div className="text-line">Patente: {c.patente || "—"}</div>
                  <div className="item-sub">{c.notas || "Sin notas"}</div>
                  <button className="btn ghost full" onClick={() => { setEditingClient(c); setShowEditClient(true); }}>Editar cliente</button>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "turnos" && (
          <section className="card section-card">
            <div className="section-head">
              <h2>Turnos</h2>
              <button className="btn primary" onClick={() => setShowNewTurn(true)}>Nuevo turno</button>
            </div>
            <div className="stack">
              {filteredTurns.map((t) => (
                <div key={t.id} className="item-card">
                  <div>
                    <div className="item-title">{t.fecha} · {t.hora} · {t.cliente?.nombre}</div>
                    <div className="item-sub">{t.cliente?.vehiculo} · {t.cliente?.patente || "Sin patente"}</div>
                    <div className="item-sub">{t.servicio?.nombre} · {t.canal}</div>
                  </div>
                  <div className="action-wrap">
                    <span className={statusClass(t.estado)}>{statusLabel(t.estado)}</span>
                    <button className="btn ghost" onClick={() => advanceTurn(t.id)}>Estado</button>
                    <button className="btn ghost" onClick={() => { setEditingTurn({ ...t }); setShowEditTurn(true); }}>Editar</button>
                    <button className="btn danger" onClick={() => deleteTurn(t.id)}>Eliminar</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "servicios" && (
          <section className="card section-card">
            <div className="section-head">
              <h2>Servicios</h2>
              <button className="btn primary" onClick={() => setShowNewService(true)}>Agregar</button>
            </div>
            <div className="grid-cards">
              {services.map((s) => (
                <div key={s.id} className="mini-card">
                  <div className="item-title">{s.nombre}</div>
                  <div className="item-sub">{s.duracion} min</div>
                  <div className="price">{money(s.precio)}</div>
                  <div className="badge-row">
                    <span className={`badge ${s.activo ? "green" : "gray"}`}>{s.activo ? "Activo" : "Inactivo"}</span>
                    <span className="badge outline">{s.publico ? "Online" : "Interno"}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "caja" && (
          <>
            <section className="card section-card">
              <div className="section-head"><h2>Resumen diario y mensual</h2></div>
              <div className="summary-2">
                <div>
                  <label>Filtrar día</label>
                  <input type="date" value={turnDateFilter} onChange={(e) => setTurnDateFilter(e.target.value)} />
                  <div className="soft-box">Total del día filtrado: <b>{money(selectedDayTotal)}</b></div>
                </div>
                <div>
                  <label>Mes del resumen</label>
                  <input type="month" value={selectedSummaryMonth} onChange={(e) => setSelectedSummaryMonth(e.target.value)} />
                  <div className="soft-box">
                    Total mensual: <b>{money(selectedMonthTotal)}</b><br />
                    Turnos del mes: <b>{selectedMonthCount}</b>
                  </div>
                </div>
              </div>
            </section>
            <section className="summary-grid four">
              <SummaryCard title="Cobrado hoy" value={money(dayTotal)} />
              <SummaryCard title="Cobrado total" value={money(totalCobrado)} />
              <SummaryCard title="Pendientes de cobro" value={todayTurns.filter((t) => !t.cobrado).length} />
              <SummaryCard title="Total mensual" value={money(selectedMonthTotal)} />
            </section>
          </>
        )}
      </div>

      {showNewClient && (
        <Modal title="Agregar cliente" onClose={() => setShowNewClient(false)}>
          <form className="form-grid" onSubmit={addClient}>
            <input placeholder="Nombre" value={newClient.nombre} onChange={(e) => setNewClient({ ...newClient, nombre: e.target.value })} />
            <input placeholder="Teléfono" value={newClient.telefono} onChange={(e) => setNewClient({ ...newClient, telefono: e.target.value })} />
            <input placeholder="Patente" value={newClient.patente} onChange={(e) => setNewClient({ ...newClient, patente: e.target.value })} />
            <input placeholder="Vehículo" value={newClient.vehiculo} onChange={(e) => setNewClient({ ...newClient, vehiculo: e.target.value })} />
            <textarea placeholder="Notas" value={newClient.notas} onChange={(e) => setNewClient({ ...newClient, notas: e.target.value })} />
            <button className="btn primary" type="submit">Guardar cliente</button>
          </form>
        </Modal>
      )}

      {showEditClient && editingClient && (
        <Modal title="Editar cliente" onClose={() => { setShowEditClient(false); setEditingClient(null); }}>
          <form className="form-grid" onSubmit={saveEditedClient}>
            <input placeholder="Nombre" value={editingClient.nombre} onChange={(e) => setEditingClient({ ...editingClient, nombre: e.target.value })} />
            <input placeholder="Teléfono" value={editingClient.telefono} onChange={(e) => setEditingClient({ ...editingClient, telefono: e.target.value })} />
            <input placeholder="Patente" value={editingClient.patente} onChange={(e) => setEditingClient({ ...editingClient, patente: e.target.value })} />
            <input placeholder="Vehículo" value={editingClient.vehiculo} onChange={(e) => setEditingClient({ ...editingClient, vehiculo: e.target.value })} />
            <textarea placeholder="Notas" value={editingClient.notas || ""} onChange={(e) => setEditingClient({ ...editingClient, notas: e.target.value })} />
            <button className="btn primary" type="submit">Guardar cambios</button>
          </form>
        </Modal>
      )}

      {showNewTurn && (
        <Modal title="Agregar turno" onClose={() => setShowNewTurn(false)}>
          <form className="form-grid" onSubmit={addTurn}>
            <select value={newTurn.cliente_id} onChange={(e) => setNewTurn({ ...newTurn, cliente_id: e.target.value })}>
              <option value="">Seleccioná cliente</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.nombre} · {c.patente || "sin patente"}</option>)}
            </select>
            <select value={newTurn.servicio_id} onChange={(e) => setNewTurn({ ...newTurn, servicio_id: e.target.value })}>
              <option value="">Seleccioná servicio</option>
              {services.filter((s) => s.activo).map((s) => <option key={s.id} value={s.id}>{s.nombre} · {money(s.precio)}</option>)}
            </select>
            <input type="date" value={newTurn.fecha} onChange={(e) => setNewTurn({ ...newTurn, fecha: e.target.value })} />
            <input type="time" value={newTurn.hora} onChange={(e) => setNewTurn({ ...newTurn, hora: e.target.value })} />
            <textarea placeholder="Notas" value={newTurn.notas} onChange={(e) => setNewTurn({ ...newTurn, notas: e.target.value })} />
            <button className="btn primary" type="submit">Guardar turno</button>
          </form>
        </Modal>
      )}

      {showEditTurn && editingTurn && (
        <Modal title="Editar turno" onClose={() => { setShowEditTurn(false); setEditingTurn(null); }}>
          <form className="form-grid" onSubmit={saveEditedTurn}>
            <select value={editingTurn.cliente_id} onChange={(e) => setEditingTurn({ ...editingTurn, cliente_id: e.target.value })}>
              <option value="">Seleccioná cliente</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.nombre} · {c.patente || "sin patente"}</option>)}
            </select>
            <select value={editingTurn.servicio_id} onChange={(e) => setEditingTurn({ ...editingTurn, servicio_id: e.target.value })}>
              <option value="">Seleccioná servicio</option>
              {services.filter((s) => s.activo).map((s) => <option key={s.id} value={s.id}>{s.nombre} · {money(s.precio)}</option>)}
            </select>
            <input type="date" value={editingTurn.fecha} onChange={(e) => setEditingTurn({ ...editingTurn, fecha: e.target.value })} />
            <input type="time" value={editingTurn.hora} onChange={(e) => setEditingTurn({ ...editingTurn, hora: e.target.value })} />
            <select value={editingTurn.estado} onChange={(e) => setEditingTurn({ ...editingTurn, estado: e.target.value })}>
              <option value="pendiente">Pendiente</option>
              <option value="en_proceso">En proceso</option>
              <option value="terminado">Terminado</option>
              <option value="entregado">Entregado</option>
              <option value="cancelado">Cancelado</option>
            </select>
            <textarea placeholder="Notas" value={editingTurn.notas || ""} onChange={(e) => setEditingTurn({ ...editingTurn, notas: e.target.value })} />
            <button className="btn primary" type="submit">Guardar cambios</button>
          </form>
        </Modal>
      )}

      {showNewService && (
        <Modal title="Nuevo servicio" onClose={() => setShowNewService(false)}>
          <form className="form-grid" onSubmit={addService}>
            <input placeholder="Nombre del servicio" value={newService.nombre} onChange={(e) => setNewService({ ...newService, nombre: e.target.value })} />
            <input type="number" placeholder="Precio" value={newService.precio} onChange={(e) => setNewService({ ...newService, precio: e.target.value })} />
            <input type="number" placeholder="Duración en minutos" value={newService.duracion} onChange={(e) => setNewService({ ...newService, duracion: e.target.value })} />
            <select value={String(newService.publico)} onChange={(e) => setNewService({ ...newService, publico: e.target.value === "true" })}>
              <option value="true">Mostrar online</option>
              <option value="false">Solo interno</option>
            </select>
            <button className="btn primary" type="submit">Guardar servicio</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function SummaryCard({ title, value }) {
  return (
    <div className="card summary-card">
      <div className="summary-title">{title}</div>
      <div className="summary-value">{value}</div>
    </div>
  );
}

function Modal({ title, children, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn ghost" onClick={onClose}>Cerrar</button>
        </div>
        {children}
      </div>
    </div>
  );
}
