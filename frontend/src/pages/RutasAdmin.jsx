
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";

const API_RUTAS = "http://127.0.0.1:8000/api/rutas/";
const API_SITIOS = "http://127.0.0.1:8000/api/sitios/";
const API_CATEGORIAS = "http://127.0.0.1:8000/api/categorias/";

const formularioInicial = {
  nombre: "",
  descripcion: "",
  categoria: "",
  sitios: ["", ""],
};

function RutasAdmin({ usuario, navegar, cerrarSesion }) {
  const [rutas, setRutas] = useState([]);
  const [sitiosDisponibles, setSitiosDisponibles] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [formulario, setFormulario] = useState(formularioInicial);
  const [rutaEditando, setRutaEditando] = useState(null);
  const [mostrarInactivos, setMostrarInactivos] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("access");

  if (!token) {
    throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
  }
  const obtenerResultados = (datos) => {
    if (Array.isArray(datos)) return datos;
    return datos.resultados || datos.results || [];
  };

  const cargarDatos = async () => {
    setCargando(true);
    setError("");

    try {
      if (!token) {
        throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
      }

      const rutaRutas = mostrarInactivos
        ? `${API_RUTAS}inactivos/`
        : API_RUTAS;

      const [resRutas, resSitios, resCategorias] = await Promise.all([
        fetch(rutaRutas, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(API_SITIOS),
        fetch(API_CATEGORIAS),
      ]);

      if (!resRutas.ok || !resSitios.ok || !resCategorias.ok) {
        throw new Error("No se pudieron cargar los datos.");
      }

      const datosRutas = await resRutas.json();
      const datosSitios = await resSitios.json();
      const datosCategorias = await resCategorias.json();

      setRutas(obtenerResultados(datosRutas));
      setSitiosDisponibles(obtenerResultados(datosSitios));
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
    }
  }, [usuario?.rol, mostrarInactivos]);

  const cambiarCampo = (e) => {
    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value,
    });
  };

  const cambiarSitio = (indice, valor) => {
    const nuevosSitios = [...formulario.sitios];
    nuevosSitios[indice] = valor;

    setFormulario({
      ...formulario,
      sitios: nuevosSitios,
    });
  };

  const agregarParada = () => {
    setFormulario({
      ...formulario,
      sitios: [...formulario.sitios, ""],
    });
  };

  const quitarParada = (indice) => {
    if (formulario.sitios.length <= 2) return;

    setFormulario({
      ...formulario,
      sitios: formulario.sitios.filter((_, i) => i !== indice),
    });
  };

  const limpiarFormulario = () => {
    setFormulario(formularioInicial);
    setRutaEditando(null);
  };

  const guardarRuta = async (e) => {
    e.preventDefault();
    setMensaje("");
    setError("");

    if (!token) {
      setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
      return;
    }

    if (formulario.sitios.some((sitio) => !sitio)) {
      setError("Debes seleccionar todos los sitios de la ruta.");
      return;
    }

    if (new Set(formulario.sitios).size !== formulario.sitios.length) {
      setError("No puedes repetir un sitio dentro de la misma ruta.");
      return;
    }

    const datos = {
      nombre: formulario.nombre,
      descripcion: formulario.descripcion,
      categoria: Number(formulario.categoria),
      sitios: formulario.sitios.map((sitio, indice) => ({
        sitio: Number(sitio),
        orden: indice + 1,
      })),
    };

    try {
      const respuesta = await fetch(
        rutaEditando ? `${API_RUTAS}${rutaEditando}/` : API_RUTAS,
        {
          method: rutaEditando ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(datos),
        }
      );

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        const detalle = resultado.errores
          ? Object.values(resultado.errores).flat().join(" ")
          : resultado.mensaje || JSON.stringify(resultado);

        throw new Error(detalle || "No se pudo guardar la ruta.");
      }

      setMensaje(
        rutaEditando
          ? "Ruta actualizada correctamente."
          : "Ruta creada correctamente."
      );

      limpiarFormulario();
      cargarDatos();
    } catch (err) {
      setError(err.message);
    }
  };

  const editarRuta = (ruta) => {
    setRutaEditando(ruta.id);

    setFormulario({
      nombre: ruta.nombre,
      descripcion: ruta.descripcion || "",
      categoria: String(ruta.categoria),
      sitios: [...(ruta.paradas || [])]
        .sort((a, b) => a.orden - b.orden)
        .map((parada) => String(parada.sitio)),
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const desactivarRuta = async (id) => {
    if (!token) {
      setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
      return;
    }

    if (!window.confirm("¿Deseas desactivar esta ruta?")) return;

    try {
      const respuesta = await fetch(`${API_RUTAS}${id}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!respuesta.ok) {
        throw new Error("No se pudo desactivar la ruta.");
      }

      setMensaje("Ruta desactivada correctamente.");
      cargarDatos();
    } catch (err) {
      setError(err.message);
    }
  };

  const reactivarRuta = async (id) => {
    if (!token) {
      setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
      return;
    }

    try {
      const respuesta = await fetch(`${API_RUTAS}${id}/reactivar/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!respuesta.ok) {
        throw new Error("No se pudo reactivar la ruta.");
      }

      setMensaje("Ruta reactivada correctamente.");
      cargarDatos();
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
        pantalla="rutas-admin"
      />

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Administrar rutas</h1>
            <p className="mt-2 text-[#6B7168]">
              Organiza rutas culturales y sus sitios en orden de visita.
            </p>
          </div>

          <button
            onClick={() => navegar("rutas")}
            className="rounded-lg border border-[#D8D2C5] px-4 py-2 hover:bg-white"
          >
            Ver rutas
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
            {rutaEditando ? "Editar ruta" : "Registrar ruta"}
          </h2>

          <form onSubmit={guardarRuta} className="grid gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Nombre de la ruta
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
                {categorias.map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Descripción
              </label>
              <textarea
                name="descripcion"
                value={formulario.descripcion}
                onChange={cambiarCampo}
                rows={3}
                className="w-full rounded-lg border border-[#D8D2C5] p-3"
              />
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">Sitios de la ruta</h3>
                <button
                  type="button"
                  onClick={agregarParada}
                  className="rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm hover:bg-[#F2EFE6]"
                >
                  + Agregar sitio
                </button>
              </div>

              <div className="grid gap-3">
                {formulario.sitios.map((sitio, indice) => (
                  <div key={indice} className="flex items-center gap-3">
                    <span className="w-20 text-sm font-medium">
                      Parada {indice + 1}
                    </span>

                    <select
                      value={sitio}
                      onChange={(e) => cambiarSitio(indice, e.target.value)}
                      required
                      className="min-w-0 flex-1 rounded-lg border border-[#D8D2C5] p-3"
                    >
                      <option value="">Selecciona un sitio</option>
                      {sitiosDisponibles.map((opcion) => (
                        <option
                          key={opcion.id}
                          value={opcion.id}
                          disabled={formulario.sitios.some(
                            (seleccionado, i) =>
                              i !== indice && seleccionado === String(opcion.id)
                          )}
                        >
                          {opcion.nombre}
                        </option>
                      ))}
                    </select>

                    {formulario.sitios.length > 2 && (
                      <button
                        type="button"
                        onClick={() => quitarParada(indice)}
                        className="rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <p className="mt-2 text-sm text-[#6B7168]">
                Una ruta necesita mínimo dos sitios y no permite repetirlos.
                El orden corresponde al orden de visita.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className="rounded-lg bg-[#A45C43] px-5 py-3 font-medium text-white hover:opacity-90"
              >
                {rutaEditando ? "Guardar cambios" : "Crear ruta"}
              </button>

              {rutaEditando && (
                <button
                  type="button"
                  onClick={limpiarFormulario}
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
              {mostrarInactivos ? "Rutas inactivas" : "Rutas registradas"}
            </h2>

            <button
              onClick={() => {
                setMostrarInactivos(!mostrarInactivos);
                setMensaje("");
                setError("");
                limpiarFormulario();
              }}
              className="rounded-lg border border-[#D8D2C5] px-4 py-2 hover:bg-white"
            >
              {mostrarInactivos ? "Ver activas" : "Ver inactivas"}
            </button>
          </div>

          {cargando ? (
            <p>Cargando rutas...</p>
          ) : rutas.length === 0 ? (
            <p className="rounded-lg bg-white p-5">
              No hay rutas para mostrar.
            </p>
          ) : (
            <div className="grid gap-4">
              {rutas.map((ruta) => (
                <article
                  key={ruta.id}
                  className="rounded-xl border border-[#D8D2C5] bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold">{ruta.nombre}</h3>
                      <p className="mt-1 text-sm text-[#6B7168]">
                        Categoría: {ruta.categoria_nombre}
                      </p>
                      <p className="mt-2">{ruta.descripcion}</p>

                      <p className="mt-3 font-medium">
                        Costo total: ${ruta.costo_total}
                      </p>

                      <div className="mt-3">
                        <p className="mb-2 text-sm font-semibold">
                          Paradas:
                        </p>
                        <ol className="list-inside list-decimal space-y-1 text-sm">
                          {ruta.paradas?.map((parada) => (
                            <li key={parada.orden}>
                              {parada.nombre} — {parada.direccion}
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {mostrarInactivos ? (
                        <button
                          onClick={() => reactivarRuta(ruta.id)}
                          className="rounded-lg bg-green-700 px-4 py-2 text-white"
                        >
                          Reactivar
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => editarRuta(ruta)}
                            className="rounded-lg border border-[#D8D2C5] px-4 py-2"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => desactivarRuta(ruta.id)}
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

export default RutasAdmin;
