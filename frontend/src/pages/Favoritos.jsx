
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";

function Favoritos({ usuario, navegar, cerrarSesion }) {
    const [favoritos, setFavoritos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [eliminando, setEliminando] = useState(null);

    const cargarFavoritos = async () => {
        const access = localStorage.getItem("access");

        if (!access) {
            setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
            setCargando(false);
            return;
        }

        try {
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
                Array.isArray(datos) ? datos : datos.resultados || datos.results || []
            );
        } catch (error) {
            setError(error.message);
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarFavoritos();
    }, []);

    const eliminarFavorito = async (id) => {
        const access = localStorage.getItem("access");

        if (!access) {
            setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
            return;
        }

        setEliminando(id);
        setError("");

        try {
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
                usuario={usuario}
                navegar={navegar}
                cerrarSesion={cerrarSesion}
            />

            <main className="mx-auto max-w-6xl px-6 py-10">
                <div className="mb-8">
                    <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-[#A45C43]">
                        Tu colección
                    </p>

                    <h1 className="text-3xl font-bold">
                        Mis favoritos
                    </h1>

                    <p className="mt-2 text-[#62685D]">
                        Aquí puedes consultar los lugares culturales que has guardado.
                    </p>
                </div>

                {error && (
                    <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                        {error}
                    </div>
                )}

                {cargando ? (
                    <div className="py-12 text-center text-[#62685D]">
                        Cargando tus favoritos...
                    </div>
                ) : favoritos.length === 0 ? (
                    <div className="rounded-xl border border-[#D8D2C5] bg-white p-10 text-center">
                        <h2 className="text-xl font-semibold">
                            Aún no tienes favoritos
                        </h2>

                        <p className="mt-3 text-[#62685D]">
                            Explora los lugares culturales y guarda los que más te interesen.
                        </p>

                        <button
                            onClick={() => navegar("lugares")}
                            className="mt-6 rounded-lg bg-[#A45C43] px-6 py-3 font-semibold text-white transition hover:bg-[#874a36]"
                        >
                            Explorar lugares
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {favoritos.map((favorito) => {
                            const sitio = favorito.sitio_detalle;

                            return (
                                <article
                                    key={favorito.id}
                                    className="flex flex-col rounded-xl border border-[#D8D2C5] bg-white p-6 shadow-sm"
                                >
                                    <div className="flex-1">
                                        <p className="mb-2 text-sm font-semibold text-[#A45C43]">
                                            {sitio?.categoria_nombre || "Lugar cultural"}
                                        </p>

                                        <h2 className="text-xl font-bold">
                                            {sitio?.nombre || "Lugar sin nombre"}
                                        </h2>

                                        <p className="mt-3 text-sm leading-relaxed text-[#62685D]">
                                            {sitio?.descripcion || "No hay descripción disponible."}
                                        </p>

                                        {sitio?.direccion && (
                                            <p className="mt-4 text-sm text-[#62685D]">
                                                <span className="font-semibold">Dirección:</span>{" "}
                                                {sitio.direccion}
                                            </p>
                                        )}

                                        {sitio?.costo_entrada != null && (
                                            <p className="mt-2 text-sm text-[#62685D]">
                                                <span className="font-semibold">Entrada:</span>{" "}
                                                {Number(sitio.costo_entrada) === 0
                                                    ? "Gratuita"
                                                    : `$${Number(sitio.costo_entrada).toLocaleString("es-CO")}`}
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-6 flex flex-col gap-3">
                                        <button
                                            onClick={() => navegar("lugares")}
                                            className="rounded-lg border border-[#A45C43] px-4 py-2 font-semibold text-[#A45C43] transition hover:bg-[#F8F1EC]"
                                        >
                                            Ver lugares
                                        </button>

                                        <button
                                            onClick={() => eliminarFavorito(favorito.id)}
                                            disabled={eliminando === favorito.id}
                                            className="rounded-lg bg-[#A45C43] px-4 py-2 font-semibold text-white transition hover:bg-[#874a36] disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {eliminando === favorito.id
                                                ? "Eliminando..."
                                                : "Quitar de favoritos"}
                                        </button>
                                    </div>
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
