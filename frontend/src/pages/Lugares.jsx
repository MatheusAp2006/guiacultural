
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";
import Resenas from "../components/Resenas";

function Lugares({ usuario, navegar, cerrarSesion }) {
  const [lugares, setLugares] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [favoritos, setFavoritos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("todas");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [errorFavoritos, setErrorFavoritos] = useState("");
  const [procesando, setProcesando] = useState([]);

  // Cargar lugares y categorías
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

        setLugares(
          Array.isArray(datosLugares)
            ? datosLugares
            : datosLugares.resultados || datosLugares.results || []
        );

        setCategorias(
          Array.isArray(datosCategorias)
            ? datosCategorias
            : datosCategorias.resultados || datosCategorias.results || []
        );
      } catch (error) {
        setError("No fue posible cargar los lugares culturales.");
      } finally {
        setCargando(false);
      }
    };

    cargarDatos();
  }, []);

  // Cargar favoritos del usuario
  useEffect(() => {
    const cargarFavoritos = async () => {
      if (!usuario) {
        setFavoritos([]);
        setErrorFavoritos("");
        return;
      }

      const token = localStorage.getItem("access");

      if (!token) {
        setErrorFavoritos("No se encontró el token de sesión.");
        return;
      }

      try {
        setErrorFavoritos("");

        const respuesta = await fetch(
          "http://127.0.0.1:8000/api/favoritos/",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!respuesta.ok) {
          throw new Error("No se pudieron cargar tus favoritos.");
        }

        const datos = await respuesta.json();

        setFavoritos(
          Array.isArray(datos)
            ? datos
            : datos.resultados || datos.results || []
        );
      } catch (error) {
        setErrorFavoritos(error.message);
      }
    };

    cargarFavoritos();
  }, [usuario]);

  // Agregar o quitar un lugar de favoritos
  const cambiarFavorito = async (lugar) => {
    if (!usuario) {
      navegar("login");
      return;
    }

    const token = localStorage.getItem("access");

    if (!token) {
      setErrorFavoritos("Debes iniciar sesión nuevamente.");
      return;
    }

    if (procesando.includes(lugar.id)) {
      return;
    }

    const favoritoExistente = favoritos.find(
      (favorito) => String(favorito.sitio) === String(lugar.id)
    );

    try {
      setErrorFavoritos("");
      setProcesando((actuales) => [...actuales, lugar.id]);

      let respuesta;

      if (favoritoExistente) {
        respuesta = await fetch(
          `http://127.0.0.1:8000/api/favoritos/${favoritoExistente.id}/`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!respuesta.ok) {
          throw new Error("No se pudo quitar el lugar de favoritos.");
        }

        setFavoritos((actuales) =>
          actuales.filter(
            (favorito) => favorito.id !== favoritoExistente.id
          )
        );
      } else {
        respuesta = await fetch(
          "http://127.0.0.1:8000/api/favoritos/",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              sitio: lugar.id,
            }),
          }
        );

        if (!respuesta.ok) {
          throw new Error("No se pudo agregar el lugar a favoritos.");
        }

        const nuevoFavorito = await respuesta.json();

        setFavoritos((actuales) => [...actuales, nuevoFavorito]);
      }
    } catch (error) {
      setErrorFavoritos(error.message);
    } finally {
      setProcesando((actuales) =>
        actuales.filter((id) => id !== lugar.id)
      );
    }
  };

  // Aplicar búsqueda y filtros
  const lugaresFiltrados = lugares.filter((lugar) => {
    const texto = busqueda.toLowerCase();

    const nombre = (lugar.nombre || "").toLowerCase();
    const descripcion = (lugar.descripcion || "").toLowerCase();
    const direccion = (lugar.direccion || "").toLowerCase();

    const coincideBusqueda =
      nombre.includes(texto) ||
      descripcion.includes(texto) ||
      direccion.includes(texto);

    const coincideCategoria =
      categoriaSeleccionada === "todas" ||
      String(lugar.categoria) === categoriaSeleccionada;

    return coincideBusqueda && coincideCategoria;
  });

  return (
    <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">

      <Encabezado
        pantalla="lugares"
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />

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
              className={`border px-5 py-2 transition ${categoriaSeleccionada === "todas"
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
                className={`border px-5 py-2 transition ${categoriaSeleccionada === String(categoria.id)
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

          {errorFavoritos && (
            <p className="mb-6 text-sm text-[#A45C43]">
              {errorFavoritos}
            </p>
          )}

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

              {lugaresFiltrados.map((lugar) => {
                const esFavorito = favoritos.some(
                  (favorito) =>
                    String(favorito.sitio) === String(lugar.id)
                );

                const estaProcesando = procesando.includes(lugar.id);

                return (
                  <article
                    key={lugar.id}
                    className="border-t-2 border-[#30382F] py-6"
                  >

                    <p className="text-xs uppercase tracking-wider text-[#A45C43]">
                      {lugar.categoria_nombre || "Categoría"}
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
                        {lugar.costo_entrada !== null &&
                          Number(lugar.costo_entrada) === 0
                          ? "Gratuita"
                          : lugar.costo_entrada !== null &&
                            lugar.costo_entrada !== ""
                            ? `$${Number(lugar.costo_entrada).toLocaleString("es-CO")}`
                            : "Por consultar"}
                      </p>

                    </div>

                    <button
                      onClick={() => cambiarFavorito(lugar)}
                      disabled={estaProcesando}
                      className={`mt-6 w-full border px-5 py-3 text-sm transition ${esFavorito
                        ? "border-[#A45C43] bg-[#A45C43] text-white"
                        : "border-[#CFC8B9] hover:border-[#A45C43] hover:text-[#A45C43]"
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      {estaProcesando
                        ? "Procesando..."
                        : esFavorito
                          ? "Quitar de favoritos"
                          : "Agregar a favoritos"}
                    </button>

                    <Resenas
                      tipo="sitio"
                      elementoId={lugar.id}
                      usuario={usuario}
                      navegar={navegar}
                    />

                  </article>
                );
              })}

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
