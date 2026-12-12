
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";

function Favoritos({ usuario, navegar, cerrarSesion }) {
  const [favoritos, setFavoritos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [eliminando, setEliminando] = useState(null);

  useEffect(() => {
    const cargarFavoritos = async () => {
      try {
        const access = localStorage.getItem("access");

        const respuesta = await fetch(
          "http://127.0.0.1:8000/api/favoritos/",
          {
            headers: {
              Authorization: `Bearer ${access}`,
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
        setError(error.message);
      } finally {
        setCargando(false);
      }
    };

    cargarFavoritos();
  }, []);

  const eliminarFavorito = async (id) => {
    setEliminando(id);
    setError("");

    try {
      const access = localStorage.getItem("access");

      const respuesta = await fetch(
        `http://127.0.0.1:8000/api/favoritos/${id}/`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${access}`,
          },
        }
      );

      if (!respuesta.ok) {
        throw new Error("No se pudo eliminar el favorito.");
      }

      setFavoritos((actuales) =>
        actuales.filter((favorito) => favorito.id !== id)
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setEliminando(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">
      <Encabezado
        pantalla="favoritos"
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />

      <main className="mx-auto max-w-7xl px-8 py-16">
        <div className="mb-10">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#A45C43]">
            Tu colección
          </p>

          <h1 className="font-serif text-4xl md:text-5xl">
            Mis favoritos
          </h1>

          <p className="mt-4 text-[#686A60]">
            Aquí encontrarás los lugares culturales que has guardado.
          </p>
        </div>

        {cargando ? (
          <p>Cargando favoritos...</p>
        ) : error ? (
          <p className="text-red-700">{error}</p>
        ) : favoritos.length === 0 ? (
          <div className="border-t border-[#D8D2C5] py-10">
            <p className="font-serif text-2xl">
              Todavía no tienes favoritos.
            </p>

            <p className="mt-3 text-[#686A60]">
              Explora los lugares culturales y guarda los que más te interesen.
            </p>

            <button
              onClick={() => navegar("lugares")}
              className="mt-6 bg-[#30382F] px-7 py-3 text-white transition hover:bg-[#A45C43]"
            >
              Explorar lugares
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {favoritos.map((favorito) => {
              const sitio = favorito.sitio_detalle || {};

              return (
                <article
                  key={favorito.id}
                  className="border-t-2 border-[#30382F] bg-[#F7F5EF] p-6"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A45C43]">
                    {sitio.categoria_nombre || "Lugar cultural"}
                  </p>

                  <h2 className="mt-4 font-serif text-2xl">
                    {sitio.nombre || "Sitio cultural"}
                  </h2>

                  <p className="mt-3 text-sm leading-6 text-[#686A60]">
                    {sitio.descripcion || "Sin descripción disponible."}
                  </p>

                  <p className="mt-4 text-sm text-[#686A60]">
                    {sitio.direccion || "Dirección no disponible"}
                  </p>

                  <button
                    onClick={() => eliminarFavorito(favorito.id)}
                    disabled={eliminando === favorito.id}
                    className="mt-6 border-b border-[#A45C43] pb-1 text-sm transition hover:text-[#A45C43] disabled:opacity-50"
                  >
                    {eliminando === favorito.id
                      ? "Eliminando..."
                      : "Quitar de favoritos"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default Favoritos;
