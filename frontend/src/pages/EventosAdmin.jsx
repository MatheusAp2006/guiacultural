
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";

const API_EVENTOS = "http://127.0.0.1:8000/api/eventos/";
const API_SITIOS = "http://127.0.0.1:8000/api/sitios/";
const API_CATEGORIAS = "http://127.0.0.1:8000/api/categorias/";

const formularioInicial = {
  sitio: "",
  categoria: "",
  nombre: "",
  tipo: "",
  descripcion: "",
  fecha: "",
  hora: "",
};

function EventosAdmin({ usuario, navegar, cerrarSesion }) {
  const [eventos, setEventos] = useState([]);
  const [sitios, setSitios] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [formulario, setFormulario] = useState(formularioInicial);
  const [eventoEditando, setEventoEditando] = useState(null);
  const [mostrarInactivos, setMostrarInactivos] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const obtenerToken = () => localStorage.getItem("access");

  const obtenerResultados = (datos) => {
    if (Array.isArray(datos)) return datos;
    return datos.resultados || datos.results || [];
  };

  const cargarDatos = async () => {
    const token = obtenerToken();

    if (!token) {
      setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
      setCargando(false);
      return;
    }

    setCargando(true);
    setError("");

    try {
      const rutaEventos = mostrarInactivos
        ? `${API_EVENTOS}inactivos/`
        : API_EVENTOS;

      const [respuestaEventos, respuestaSitios, respuestaCategorias] =
        await Promise.all([
          fetch(rutaEventos, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(API_SITIOS),
          fetch(API_CATEGORIAS),
        ]);

      if (!respuestaEventos.ok) {
        throw new Error("No se pudieron cargar los eventos.");
      }

      if (!respuestaSitios.ok || !respuestaCategorias.ok) {
        throw new Error("No se pudieron cargar los sitios o las categorías.");
      }

      const datosEventos = await respuestaEventos.json();
      const datosSitios = await respuestaSitios.json();
      const datosCategorias = await respuestaCategorias.json();

      setEventos(obtenerResultados(datosEventos));
      setSitios(obtenerResultados(datosSitios));
      setCategorias(obtenerResultados(datosCategorias));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (usuario?.rol === "ADMIN") {
      cargarDatos();
    } else {
      setCargando(false);
    }
  }, [usuario, mostrarInactivos]);

  const cambiarCampo = (e) => {
    const { name, value } = e.target;

    setFormulario((actual) => ({
      ...actual,
      [name]: value,
    }));
  };

  const limpiarFormulario = () => {
    setFormulario(formularioInicial);
    setEventoEditando(null);
  };

  const guardarEvento = async (e) => {
    e.preventDefault();

    const token = obtenerToken();

    if (!token) {
      setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
      return;
    }

    setMensaje("");
    setError("");

    if (
      !formulario.sitio ||
      !formulario.categoria ||
      !formulario.nombre.trim() ||
      !formulario.tipo.trim() ||
      !formulario.descripcion.trim() ||
      !formulario.fecha ||
      !formulario.hora
    ) {
      setError("Completa todos los campos obligatorios.");
      return;
    }

    try {
      setGuardando(true);

      const datos = {
        ...formulario,
        sitio: Number(formulario.sitio),
        categoria: Number(formulario.categoria),
      };

      const url = eventoEditando
        ? `${API_EVENTOS}${eventoEditando}/`
        : API_EVENTOS;

      const respuesta = await fetch(url, {
        method: eventoEditando ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(datos),
      });

      const resultado = await respuesta.json().catch(() => ({}));

      if (!respuesta.ok) {
        const errores = resultado.errores || resultado;
        const primerError = Object.values(errores)
          .flat()
          .find((valor) => typeof valor === "string");

        throw new Error(
          primerError ||
          resultado.mensaje ||
          resultado.detail ||
          "No se pudo guardar el evento."
        );
      }

      setMensaje(
        eventoEditando
          ? "Evento actualizado correctamente."
          : "Evento creado correctamente."
      );

      limpiarFormulario();
      await cargarDatos();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const editarEvento = (evento) => {
    setEventoEditando(evento.id);

    setFormulario({
      sitio: String(evento.sitio),
      categoria: String(evento.categoria),
      nombre: evento.nombre || "",
      tipo: evento.tipo || "",
      descripcion: evento.descripcion || "",
      fecha: evento.fecha || "",
      hora: evento.hora?.slice(0, 5) || "",
    });

    setError("");
    setMensaje("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const desactivarEvento = async (id) => {
    if (!window.confirm("¿Deseas desactivar este evento?")) {
      return;
    }

    const token = obtenerToken();

    if (!token) {
      setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
      return;
    }

    setError("");
    setMensaje("");

    try {
      const respuesta = await fetch(`${API_EVENTOS}${id}/`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!respuesta.ok) {
        throw new Error("No se pudo desactivar el evento.");
      }

      setMensaje("Evento desactivado correctamente.");
      await cargarDatos();
    } catch (err) {
      setError(err.message);
    }
  };

  const reactivarEvento = async (id) => {
    const token = obtenerToken();

    if (!token) {
      setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
      return;
    }

    setError("");
    setMensaje("");

    try {
      const respuesta = await fetch(`${API_EVENTOS}${id}/reactivar/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!respuesta.ok) {
        throw new Error("No se pudo reactivar el evento.");
      }

      setMensaje("Evento reactivado correctamente.");
      await cargarDatos();
    } catch (err) {
      setError(err.message);
    }
  };

  if (usuario?.rol !== "ADMIN") {
    return <p className="p-8">No tienes permiso para acceder a esta sección.</p>;
  }

  return (
    <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">
      <Encabezado
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
        pantalla="eventos-admin"
      />

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Administrar eventos</h1>
            <p className="mt-2 text-[#6B7168]">
              Crea, edita y administra los eventos culturales.
            </p>
          </div>

          <button
            onClick={() => navegar("eventos")}
            className="rounded-lg border border-[#D8D2C5] px-4 py-2 hover:bg-white"
          >
            Ver eventos
          </button>
        </div>

        {mensaje && (
          <p className="mb-4 rounded-lg bg-green-100 p-3 text-green-800">
            {mensaje}
          </p>
        )}

        {error && (
          <p className="mb-4 rounded-lg bg-red-100 p-3 text-red-800">
            {error}
          </p>
        )}

        <section className="mb-8 rounded-xl border border-[#D8D2C5] bg-white p-6">
          <h2 className="mb-5 text-xl font-semibold">
            {eventoEditando ? "Editar evento" : "Registrar evento"}
          </h2>

          <form onSubmit={guardarEvento} className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Nombre del evento
              </label>
              <input
                name="nombre"
                value={formulario.nombre}
                onChange={cambiarCampo}
                required
                maxLength={150}
                className="w-full rounded-lg border border-[#D8D2C5] p-3"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Tipo de evento
              </label>
              <input
                name="tipo"
                value={formulario.tipo}
                onChange={cambiarCampo}
                required
                maxLength={80}
                className="w-full rounded-lg border border-[#D8D2C5] p-3"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Sitio cultural
              </label>
              <select
                name="sitio"
                value={formulario.sitio}
                onChange={cambiarCampo}
                required
                className="w-full rounded-lg border border-[#D8D2C5] p-3"
              >
                <option value="">Selecciona un sitio</option>
                {sitios
                  .filter((sitio) => sitio.activo !== false)
                  .map((sitio) => (
                    <option key={sitio.id} value={sitio.id}>
                      {sitio.nombre}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Categoría
              </label>
              <select
                name="categoria"
                value={formulario.categoria}
                onChange={cambiarCampo}
                required
                className="w-full rounded-lg border border-[#D8D2C5] p-3"
              >
                <option value="">Selecciona una categoría</option>
                {categorias
                  .filter((categoria) => categoria.activo !== false)
                  .map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nombre}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Fecha</label>
              <input
                type="date"
                name="fecha"
                value={formulario.fecha}
                onChange={cambiarCampo}
                required
                className="w-full rounded-lg border border-[#D8D2C5] p-3"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Hora</label>
              <input
                type="time"
                name="hora"
                value={formulario.hora}
                onChange={cambiarCampo}
                required
                className="w-full rounded-lg border border-[#D8D2C5] p-3"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium">
                Descripción
              </label>
              <textarea
                name="descripcion"
                value={formulario.descripcion}
                onChange={cambiarCampo}
                required
                rows={4}
                className="w-full rounded-lg border border-[#D8D2C5] p-3"
              />
            </div>

            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={guardando}
                className="rounded-lg bg-[#A45C43] px-5 py-3 font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {guardando
                  ? "Guardando..."
                  : eventoEditando
                    ? "Guardar cambios"
                    : "Crear evento"}
              </button>

              {eventoEditando && (
                <button
                  type="button"
                  onClick={() => {
                    limpiarFormulario();
                    setError("");
                    setMensaje("");
                  }}
                  className="rounded-lg border border-[#D8D2C5] px-5 py-3"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">
              {mostrarInactivos ? "Eventos inactivos" : "Eventos registrados"}
            </h2>

            <button
              onClick={() => {
                limpiarFormulario();
                setMostrarInactivos((actual) => !actual);
                setMensaje("");
                setError("");
              }}
              className="rounded-lg border border-[#D8D2C5] px-4 py-2 hover:bg-white"
            >
              {mostrarInactivos ? "Ver activos" : "Ver inactivos"}
            </button>
          </div>

          {cargando ? (
            <p>Cargando eventos...</p>
          ) : eventos.length === 0 ? (
            <p className="rounded-lg bg-white p-5">
              No hay eventos para mostrar.
            </p>
          ) : (
            <div className="grid gap-4">
              {eventos.map((evento) => (
                <article
                  key={evento.id}
                  className="rounded-xl border border-[#D8D2C5] bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold">
                        {evento.nombre}
                      </h3>

                      <p className="mt-1 text-sm text-[#6B7168]">
                        {evento.tipo} · {evento.fecha} · {evento.hora}
                      </p>

                      <p className="mt-2 text-sm">
                        Sitio: {evento.sitio_nombre}
                      </p>

                      <p className="text-sm">
                        Categoría: {evento.categoria_nombre}
                      </p>

                      <p className="mt-2">{evento.descripcion}</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {mostrarInactivos ? (
                        <button
                          onClick={() => reactivarEvento(evento.id)}
                          className="rounded-lg bg-green-700 px-4 py-2 text-white"
                        >
                          Reactivar
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => editarEvento(evento)}
                            className="rounded-lg border border-[#D8D2C5] px-4 py-2"
                          >
                            Editar
                          </button>

                          <button
                            onClick={() => desactivarEvento(evento.id)}
                            className="rounded-lg bg-[#A45C43] px-4 py-2 text-white"
                          >
                            Desactivar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default EventosAdmin;
