
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";

function Rutas({ usuario, navegar, cerrarSesion }) {
  const [rutas, setRutas] = useState([]);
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

        const [respuestaRutas, respuestaCategorias] = await Promise.all([
          fetch("http://127.0.0.1:8000/api/rutas/"),
          fetch("http://127.0.0.1:8000/api/categorias/"),
        ]);

        if (!respuestaRutas.ok || !respuestaCategorias.ok) {
          throw new Error("No fue posible cargar la información.");
        }

        const datosRutas = await respuestaRutas.json();
        const datosCategorias = await respuestaCategorias.json();

        setRutas(
          Array.isArray(datosRutas)
            ? datosRutas
            : datosRutas.resultados || datosRutas.results || []
        );

        setCategorias(
          Array.isArray(datosCategorias)
            ? datosCategorias
            : datosCategorias.resultados || datosCategorias.results || []
        );
      } catch (error) {
        setError("No pudimos cargar las rutas. Intenta nuevamente.");
      } finally {
        setCargando(false);
      }
    }

    cargarDatos();
  }, []);

  const rutasFiltradas = rutas.filter((ruta) => {
    const nombre = (ruta.nombre || "").toLowerCase();
    const descripcion = (ruta.descripcion || "").toLowerCase();
    const texto = busqueda.toLowerCase();

    const coincideBusqueda =
      nombre.includes(texto) || descripcion.includes(texto);

    const coincideCategoria =
      categoriaSeleccionada === "" ||
      String(ruta.categoria) === categoriaSeleccionada;

    return coincideBusqueda && coincideCategoria;
  });

  return (
    <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">
      <Encabezado
        pantalla="rutas"
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />

      <main className="mx-auto max-w-7xl px-8 py-16">
        <section className="mb-14">
          <p className="mb-4 text-sm uppercase tracking-[0.25em] text-[#A45C43]">
            Recorridos culturales
          </p>

          <h1 className="mb-6 font-serif text-5xl md:text-7xl">
            Historias que conectan lugares.
          </h1>

          <p className="max-w-2xl text-lg leading-relaxed text-[#30382F]/70">
            Descubre recorridos que reúnen diferentes espacios culturales
            y permiten conocer nuevas historias a través de cada parada.
          </p>
        </section>

        <section className="mb-12">
          <label className="mb-3 block text-sm font-semibold">
            Buscar rutas
          </label>

          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Busca por nombre o descripción..."
            className="w-full border border-[#30382F]/30 bg-transparent px-5 py-4 outline-none transition focus:border-[#A45C43]"
          />

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => setCategoriaSeleccionada("")}
              className={`border px-5 py-2 text-sm transition ${
                categoriaSeleccionada === ""
                  ? "border-[#30382F] bg-[#30382F] text-[#F2EFE6]"
                  : "border-[#30382F]/30 hover:border-[#A45C43]"
              }`}
            >
              Todas
            </button>

            {categorias.map((categoria) => (
              <button
                key={categoria.id}
                onClick={() =>
                  setCategoriaSeleccionada(String(categoria.id))
                }
                className={`border px-5 py-2 text-sm transition ${
                  categoriaSeleccionada === String(categoria.id)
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
            <h2 className="font-serif text-3xl">Rutas disponibles</h2>

            <span className="text-sm text-[#30382F]/60">
              {rutasFiltradas.length} resultados
            </span>
          </div>

          {cargando ? (
            <p className="py-12 text-center text-[#30382F]/60">
              Cargando rutas...
            </p>
          ) : error ? (
            <p className="py-12 text-center text-[#A45C43]">{error}</p>
          ) : rutasFiltradas.length === 0 ? (
            <div className="border border-[#30382F]/20 px-6 py-16 text-center">
              <h3 className="mb-3 font-serif text-2xl">
                Todavía no hay rutas disponibles.
              </h3>

              <p className="text-[#30382F]/60">
                Pronto encontrarás aquí nuevos recorridos culturales.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {rutasFiltradas.map((ruta) => (
                <article
                  key={ruta.id}
                  className="border border-[#30382F]/20 p-6 transition hover:border-[#A45C43]"
                >
                  <p className="mb-3 text-xs uppercase tracking-widest text-[#A45C43]">
                    {ruta.categoria_nombre || "Sin categoría"}
                  </p>

                  <h3 className="mb-3 font-serif text-2xl">
                    {ruta.nombre}
                  </h3>

                  <p className="mb-6 text-sm leading-relaxed text-[#30382F]/70">
                    {ruta.descripcion}
                  </p>

                  <div className="border-t border-[#30382F]/20 pt-5">
                    <h4 className="mb-4 text-sm font-semibold">
                      Paradas del recorrido
                    </h4>

                    <ol className="space-y-4">
                      {(ruta.paradas || []).map((parada, indice) => (
                        <li
                          key={parada.sitio || indice}
                          className="flex gap-4"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#30382F] text-xs text-[#F2EFE6]">
                            {parada.orden || indice + 1}
                          </span>

                          <div>
                            <p className="font-medium">
                              {parada.nombre || "Lugar sin nombre"}
                            </p>

                            <p className="mt-1 text-sm text-[#30382F]/60">
                              {parada.direccion || "Sin dirección"}
                            </p>

                            <p className="mt-1 text-xs text-[#30382F]/60">
                              Horario: {parada.hora_apertura || "--"} -{" "}
                              {parada.hora_cierre || "--"}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="mt-6 border-t border-[#30382F]/20 pt-4">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-sm text-[#30382F]/70">
                        Costo total de entrada
                      </span>

                      <span className="font-semibold">
                        $
                        {Number(ruta.costo_total || 0).toLocaleString("es-CO")}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-[#30382F]/20 px-8 py-8 text-center text-sm text-[#30382F]/60">
        GUÍA CULTURAL — Descubre. Explora. Conoce.
      </footer>
    </div>
  );
}

export default Rutas;
