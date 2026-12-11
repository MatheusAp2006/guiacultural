
import { useEffect, useState } from "react";

function Lugares({ volverInicio }) {
  const [lugares, setLugares] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("todas");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        setCargando(true);
        setError("");

        const respuestaLugares = await fetch(
          "http://127.0.0.1:8000/api/sitios/"
        );

        const respuestaCategorias = await fetch(
          "http://127.0.0.1:8000/api/categorias/"
        );

        if (!respuestaLugares.ok || !respuestaCategorias.ok) {
          throw new Error("No se pudo obtener la información.");
        }

        const datosLugares = await respuestaLugares.json();
        const datosCategorias = await respuestaCategorias.json();

        setLugares(datosLugares.resultados);
        setCategorias(datosCategorias.resultados);
      } catch (error) {
        setError("No fue posible cargar los lugares culturales.");
      } finally {
        setCargando(false);
      }
    };

    cargarDatos();
  }, []);

  const lugaresFiltrados = lugares.filter((lugar) => {
    const texto = busqueda.toLowerCase();

    const coincideBusqueda =
      lugar.nombre.toLowerCase().includes(texto) ||
      lugar.descripcion.toLowerCase().includes(texto) ||
      lugar.direccion.toLowerCase().includes(texto);

    const coincideCategoria =
      categoriaSeleccionada === "todas" ||
      String(lugar.categoria) === categoriaSeleccionada;

    return coincideBusqueda && coincideCategoria;
  });

  return (
    <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">

      {/* Encabezado */}
      <header className="border-b border-[#D8D2C5]">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-8 py-6">

          <a href="#inicio" onClick={volverInicio} className="text-xl font-bold tracking-tight">
            GUÍA<span className="text-xl font-bold tracking-tight">CULTURAL</span>
          </a>

          <div className="hidden items-center gap-9 text-base md:flex">
            <button onClick={volverInicio} className="hover:text-[#A45C43]">
              Inicio
            </button>

            <a href="#lugares" className="text-[#A45C43]">
              Lugares
            </a>

            <a href="#eventos" className="hover:text-[#A45C43]">
              Eventos
            </a>

            <a href="#rutas" className="hover:text-[#A45C43]">
              Rutas
            </a>
          </div>

          <a
            href="#login"
            className="border border-[#30382F] px-5 py-2 transition hover:bg-[#30382F] hover:text-[#F2EFE6]"
          >
            Iniciar sesión
          </a>

        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-8 py-20">

        {/* Presentación */}
        <section className="mb-14 max-w-3xl">

          <p className="mb-6 text-sm font-semibold uppercase tracking-[0.25em] text-[#A45C43]">
            01 / Espacios culturales
          </p>

          <h1 className="font-serif text-5xl leading-tight md:text-6xl">
            Lugares para descubrir.
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-8 text-[#686A60]">
            Conoce los espacios que conservan nuestra historia,
            nuestro patrimonio y nuestra identidad cultural.
          </p>

        </section>

        {/* Búsqueda */}
        <section className="mb-10">

          <label
            htmlFor="busqueda"
            className="mb-3 block text-sm font-medium"
          >
            Buscar lugares culturales
          </label>

          <input
            id="busqueda"
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Escribe el nombre de un lugar..."
            className="w-full max-w-xl border border-[#CFC8B9] bg-transparent px-5 py-4 outline-none transition focus:border-[#A45C43]"
          />

        </section>

        {/* Filtros */}
        <section className="mb-12">

          <p className="mb-4 text-sm font-medium">
            Filtrar por categoría
          </p>

          <div className="flex flex-wrap gap-3">

            <button
              onClick={() => setCategoriaSeleccionada("todas")}
              className={`border px-5 py-2 transition ${
                categoriaSeleccionada === "todas"
                  ? "border-[#30382F] bg-[#30382F] text-white"
                  : "border-[#CFC8B9] hover:border-[#A45C43]"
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
                className={`border px-5 py-2 transition ${
                  categoriaSeleccionada === String(categoria.id)
                    ? "border-[#30382F] bg-[#30382F] text-white"
                    : "border-[#CFC8B9] hover:border-[#A45C43]"
                }`}
              >
                {categoria.nombre}
              </button>
            ))}

          </div>

        </section>

        {/* Resultados */}
        <section>

          <div className="mb-8 flex items-center justify-between border-b border-[#D8D2C5] pb-4">

            <h2 className="font-serif text-3xl">
              Explora los lugares
            </h2>

            <span className="text-sm text-[#858477]">
              {lugaresFiltrados.length} resultados
            </span>

          </div>

          {cargando && (
            <p className="py-12 text-center text-[#686A60]">
              Cargando lugares culturales...
            </p>
          )}

          {!cargando && error && (
            <p className="py-12 text-center text-[#A45C43]">
              {error}
            </p>
          )}

          {!cargando && !error && lugaresFiltrados.length === 0 && (
            <div className="border-t border-[#D8D2C5] py-16 text-center">

              <h3 className="font-serif text-2xl">
                No encontramos lugares
              </h3>

              <p className="mt-3 text-[#686A60]">
                {lugares.length === 0
                  ? "Todavía no hay lugares culturales registrados."
                  : "Intenta cambiar la búsqueda o seleccionar otra categoría."}
              </p>

            </div>
          )}

          {!cargando && !error && lugaresFiltrados.length > 0 && (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">

              {lugaresFiltrados.map((lugar) => (
                <article
                  key={lugar.id}
                  className="border-t-2 border-[#30382F] py-6"
                >

                  <p className="text-xs uppercase tracking-wider text-[#A45C43]">
                    {lugar.categoria_nombre}
                  </p>

                  <h3 className="mt-4 font-serif text-2xl">
                    {lugar.nombre}
                  </h3>

                  <p className="mt-4 leading-7 text-[#686A60]">
                    {lugar.descripcion}
                  </p>

                  <div className="mt-6 space-y-2 text-sm text-[#686A60]">

                    <p>
                      <strong>Dirección:</strong>{" "}
                      {lugar.direccion || "No especificada"}
                    </p>

                    <p>
                      <strong>Horario:</strong>{" "}
                      {lugar.hora_apertura && lugar.hora_cierre
                        ? `${lugar.hora_apertura} - ${lugar.hora_cierre}`
                        : "No especificado"}
                    </p>

                    <p>
                      <strong>Entrada:</strong>{" "}
                      {lugar.costo_entrada === 0
                        ? "Gratuita"
                        : lugar.costo_entrada
                          ? lugar.costo_entrada
                          : "Por consultar"}
                    </p>

                  </div>

                </article>
              ))}

            </div>
          )}

        </section>

      </main>

      {/* Pie de página */}
      <footer className="border-t border-[#D8D2C5]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-8 py-6 text-xs text-[#858477] md:flex-row">
          <span>GUÍA CULTURAL</span>
          <span>Descubre. Explora. Conoce.</span>
        </div>
      </footer>

    </div>
  );
}

export default Lugares;
