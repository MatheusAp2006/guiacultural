
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";
import Resenas from "../components/Resenas";

function Eventos({ usuario, navegar, cerrarSesion }) {
  const [eventos, setEventos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarDatos() {
      try {
        setCargando(true);
        setError("");

        const [respuestaEventos, respuestaCategorias] = await Promise.all([
          fetch("http://127.0.0.1:8000/api/eventos/"),
          fetch("http://127.0.0.1:8000/api/categorias/"),
        ]);

        if (!respuestaEventos.ok || !respuestaCategorias.ok) {
          throw new Error("No fue posible cargar la información.");
        }

        const datosEventos = await respuestaEventos.json();
        const datosCategorias = await respuestaCategorias.json();

        setEventos(
          Array.isArray(datosEventos)
            ? datosEventos
            : datosEventos.resultados || datosEventos.results || []
        );

        setCategorias(
          Array.isArray(datosCategorias)
            ? datosCategorias
            : datosCategorias.resultados || datosCategorias.results || []
        );
      } catch (error) {
        setError("No pudimos cargar los eventos. Intenta nuevamente.");
      } finally {
        setCargando(false);
      }
    }

    cargarDatos();
  }, []);

  const eventosFiltrados = eventos.filter((evento) => {
    const texto = busqueda.toLowerCase();

    const nombre = (evento.nombre || "").toLowerCase();
    const tipo = (evento.tipo || "").toLowerCase();
    const descripcion = (evento.descripcion || "").toLowerCase();

    const coincideBusqueda =
      nombre.includes(texto) ||
      tipo.includes(texto) ||
      descripcion.includes(texto);

    const coincideCategoria =
      categoriaSeleccionada === "" ||
      String(evento.categoria) === categoriaSeleccionada;

    return coincideBusqueda && coincideCategoria;
  });

  return (
    <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">
      <Encabezado
        pantalla="eventos"
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />

      <main className="mx-auto max-w-7xl px-8 py-16">
        <section className="mb-14">
          <p className="mb-4 text-sm uppercase tracking-[0.25em] text-[#A45C43]">
            Agenda cultural
          </p>

          <h1 className="mb-6 font-serif text-5xl md:text-7xl">
            Eventos que cuentan historias.
          </h1>

          <p className="max-w-2xl text-lg leading-relaxed text-[#30382F]/70">
            Descubre actividades, encuentros y experiencias culturales
            que conectan a las personas con la historia y el arte.
          </p>
        </section>

        <section className="mb-12">
          <label className="mb-3 block text-sm font-semibold">
            Buscar eventos
          </label>

          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Busca por nombre, tipo o descripción..."
            className="w-full border border-[#30382F]/30 bg-transparent px-5 py-4 outline-none transition focus:border-[#A45C43]"
          />

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => setCategoriaSeleccionada("")}
              className={`border px-5 py-2 text-sm transition ${categoriaSeleccionada === ""
                ? "border-[#30382F] bg-[#30382F] text-[#F2EFE6]"
                : "border-[#30382F]/30 hover:border-[#A45C43]"
                }`}
            >
              Todos
            </button>

            {categorias.map((categoria) => (
              <button
                key={categoria.id}
                onClick={() =>
                  setCategoriaSeleccionada(String(categoria.id))
                }
                className={`border px-5 py-2 text-sm transition ${categoriaSeleccionada === String(categoria.id)
                  ? "border-[#30382F] bg-[#30382F] text-[#F2EFE6]"
                  : "border-[#30382F]/30 hover:border-[#A45C43]"
                  }`}
              >
                {categoria.nombre}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-8 flex items-center justify-between border-b border-[#30382F]/20 pb-4">
            <h2 className="font-serif text-3xl">Próximos eventos</h2>
            <span className="text-sm text-[#30382F]/60">
              {eventosFiltrados.length} resultados
            </span>
          </div>

          {cargando ? (
            <p className="py-12 text-center text-[#30382F]/60">
              Cargando eventos...
            </p>
          ) : error ? (
            <p className="py-12 text-center text-[#A45C43]">{error}</p>
          ) : eventosFiltrados.length === 0 ? (
            <div className="border border-[#30382F]/20 px-6 py-16 text-center">
              <h3 className="mb-3 font-serif text-2xl">
                Todavía no hay eventos disponibles.
              </h3>
              <p className="text-[#30382F]/60">
                Pronto encontrarás aquí nuevas experiencias culturales.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {eventosFiltrados.map((evento) => (
                <article
                  key={evento.id}
                  className="border border-[#30382F]/20 p-6 transition hover:border-[#A45C43]"
                >
                  <p className="mb-3 text-xs uppercase tracking-widest text-[#A45C43]">
                    {evento.tipo}
                  </p>

                  <h3 className="mb-3 font-serif text-2xl">
                    {evento.nombre}
                  </h3>

                  <p className="mb-5 text-sm leading-relaxed text-[#30382F]/70">
                    {evento.descripcion}
                  </p>

                  <div className="space-y-2 border-t border-[#30382F]/20 pt-4 text-sm">
                    <p>
                      <span className="font-semibold">Fecha:</span>{" "}
                      {evento.fecha
                        ? new Date(`${evento.fecha}T00:00:00`).toLocaleDateString("es-CO")
                        : "No especificada"}
                    </p>

                    <p>
                      <span className="font-semibold">Hora:</span>{" "}
                      {evento.hora || "No especificada"}
                    </p>

                    <p>
                      <span className="font-semibold">Lugar:</span>{" "}
                      {evento.sitio_nombre || "No especificado"}
                    </p>

                    <p>
                      <span className="font-semibold">Categoría:</span>{" "}
                      {evento.categoria_nombre || "Sin categoría"}
                    </p>
                  </div>

                  <Resenas
                    tipo="evento"
                    elementoId={evento.id}
                    usuario={usuario}
                    navegar={navegar}
                  />

                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-[#30382F]/20 px-8 py-8 text-center text-sm text-[#30382F]/60">
        GUÍA CULTURAL — Descubre la riqueza cultural de cada lugar.
      </footer>
    </div>
  );
}

export default Eventos;
