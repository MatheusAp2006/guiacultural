
import { useEffect, useState } from "react";

function Resenas({ tipo, elementoId, usuario, navegar }) {
    const [resenas, setResenas] = useState([]);
    const [promedio, setPromedio] = useState(null);
    const [total, setTotal] = useState(0);
    const [puntuacion, setPuntuacion] = useState(5);
    const [comentario, setComentario] = useState("");
    const [cargando, setCargando] = useState(true);
    const [enviando, setEnviando] = useState(false);
    const [procesando, setProcesando] = useState([]);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");

    const esAdministrador = usuario?.rol === "ADMIN";

    const cargarResenas = async () => {
        try {
            setCargando(true);
            setError("");

            let consulta = `?${tipo}=${elementoId}`;

            if (esAdministrador) {
                consulta += "&incluir_ocultas=true";
            }

            const token = localStorage.getItem("access");

            const [respuestaResenas, respuestaPromedio] = await Promise.all([
                fetch(`http://127.0.0.1:8000/api/resenas/${consulta}`, {
                    headers: token
                        ? { Authorization: `Bearer ${token}` }
                        : {},
                }),
                fetch(
                    `http://127.0.0.1:8000/api/resenas/promedio/?${tipo}=${elementoId}`
                ),
            ]);

            if (!respuestaResenas.ok || !respuestaPromedio.ok) {
                throw new Error("No se pudieron cargar las reseñas.");
            }

            const datosResenas = await respuestaResenas.json();
            const datosPromedio = await respuestaPromedio.json();

            setResenas(
                Array.isArray(datosResenas)
                    ? datosResenas
                    : datosResenas.resultados || datosResenas.results || []
            );

            setPromedio(datosPromedio.promedio);
            setTotal(datosPromedio.total);
        } catch (error) {
            setError(error.message);
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarResenas();
    }, [tipo, elementoId, usuario?.rol]);

    const publicarResena = async (e) => {
        e.preventDefault();

        if (!usuario) {
            navegar("login");
            return;
        }

        const token = localStorage.getItem("access");

        if (!token) {
            setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
            return;
        }

        try {
            setEnviando(true);
            setError("");
            setMensaje("");

            const respuesta = await fetch(
                "http://127.0.0.1:8000/api/resenas/",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        [tipo]: elementoId,
                        puntuacion: puntuacion,
                        comentario: comentario,
                    }),
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.mensaje ||
                    datos.detail ||
                    "No se pudo publicar la reseña."
                );
            }

            setComentario("");
            setPuntuacion(5);
            setMensaje("Tu reseña se publicó correctamente.");

            await cargarResenas();
        } catch (error) {
            setError(error.message);
        } finally {
            setEnviando(false);
        }
    };

    const eliminarResena = async (id) => {
        const token = localStorage.getItem("access");

        if (!token) {
            setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
            return;
        }

        try {
            setError("");
            setProcesando((actuales) => [...actuales, id]);

            const respuesta = await fetch(
                `http://127.0.0.1:8000/api/resenas/${id}/`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!respuesta.ok) {
                throw new Error("No se pudo eliminar la reseña.");
            }

            setMensaje("La reseña fue eliminada.");
            await cargarResenas();
        } catch (error) {
            setError(error.message);
        } finally {
            setProcesando((actuales) =>
                actuales.filter((actual) => actual !== id)
            );
        }
    };

    const cambiarModeracion = async (resena) => {
        const token = localStorage.getItem("access");

        if (!token) {
            setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
            return;
        }

        const accion = resena.oculta ? "mostrar" : "ocultar";

        try {
            setError("");
            setProcesando((actuales) => [...actuales, resena.id]);

            const respuesta = await fetch(
                `http://127.0.0.1:8000/api/resenas/${resena.id}/${accion}/`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!respuesta.ok) {
                throw new Error("No se pudo cambiar el estado de la reseña.");
            }

            setMensaje(
                resena.oculta
                    ? "La reseña volvió a mostrarse."
                    : "La reseña fue ocultada."
            );

            await cargarResenas();
        } catch (error) {
            setError(error.message);
        } finally {
            setProcesando((actuales) =>
                actuales.filter((actual) => actual !== resena.id)
            );
        }
    };

    return (
        <section className="mt-8 border-t border-[#D8D2C5] pt-6">
            <h4 className="font-serif text-xl">Opiniones y calificaciones</h4>

            <div className="mt-3 text-sm text-[#686A60]">
                {promedio !== null ? (
                    <p>
                        <strong className="text-[#A45C43]">
                            {Number(promedio).toFixed(1)} / 5
                        </strong>
                        {" "}· {total} {total === 1 ? "reseña" : "reseñas"}
                    </p>
                ) : (
                    <p>Sin calificaciones todavía.</p>
                )}
            </div>

            {error && (
                <p className="mt-4 text-sm text-[#A45C43]">{error}</p>
            )}

            {mensaje && (
                <p className="mt-4 text-sm text-[#30382F]">{mensaje}</p>
            )}

            <div className="mt-5 space-y-4">
                {cargando ? (
                    <p className="text-sm text-[#686A60]">
                        Cargando reseñas...
                    </p>
                ) : resenas.length === 0 ? (
                    <p className="text-sm text-[#686A60]">
                        Todavía no hay opiniones para este elemento.
                    </p>
                ) : (
                    resenas.map((resena) => {
                        const esPropia =
                            usuario &&
                            String(resena.usuario) === String(usuario.id);

                        return (
                            <article
                                key={resena.id}
                                className="border-t border-[#D8D2C5] pt-4"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-semibold">
                                        Usuario
                                    </p>

                                    <span className="text-sm text-[#A45C43]">
                                        {"★".repeat(resena.puntuacion)}
                                        {"☆".repeat(5 - resena.puntuacion)}
                                    </span>
                                </div>

                                {resena.comentario && (
                                    <p className="mt-2 text-sm leading-6 text-[#686A60]">
                                        {resena.comentario}
                                    </p>
                                )}

                                {resena.oculta && esAdministrador && (
                                    <p className="mt-2 text-xs text-[#A45C43]">
                                        Esta reseña está oculta para el público.
                                    </p>
                                )}

                                <div className="mt-3 flex flex-wrap gap-3">
                                    {esPropia && (
                                        <button
                                            onClick={() => eliminarResena(resena.id)}
                                            disabled={procesando.includes(resena.id)}
                                            className="text-xs text-[#A45C43] underline disabled:opacity-50"
                                        >
                                            Eliminar mi reseña
                                        </button>
                                    )}

                                    {esAdministrador && (
                                        <button
                                            onClick={() => cambiarModeracion(resena)}
                                            disabled={procesando.includes(resena.id)}
                                            className="text-xs text-[#686A60] underline disabled:opacity-50"
                                        >
                                            {resena.oculta ? "Mostrar reseña" : "Ocultar reseña"}
                                        </button>
                                    )}
                                </div>
                            </article>
                        );
                    })
                )}
            </div>

            <div className="mt-6 border-t border-[#D8D2C5] pt-5">
                <h5 className="font-serif text-lg">Comparte tu opinión</h5>

                {usuario ? (
                    <form onSubmit={publicarResena} className="mt-4">
                        <label className="mb-2 block text-sm">
                            Tu calificación
                        </label>

                        <select
                            value={puntuacion}
                            onChange={(e) => setPuntuacion(Number(e.target.value))}
                            className="border border-[#CFC8B9] bg-transparent px-4 py-2 outline-none focus:border-[#A45C43]"
                        >
                            <option value={5}>5 - Excelente</option>
                            <option value={4}>4 - Muy bueno</option>
                            <option value={3}>3 - Bueno</option>
                            <option value={2}>2 - Regular</option>
                            <option value={1}>1 - Malo</option>
                        </select>

                        <label className="mb-2 mt-4 block text-sm">
                            Comentario
                        </label>

                        <textarea
                            value={comentario}
                            onChange={(e) => setComentario(e.target.value)}
                            maxLength={500}
                            rows={3}
                            placeholder="Escribe tu experiencia..."
                            className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3 outline-none focus:border-[#A45C43]"
                        />

                        <p className="mt-1 text-right text-xs text-[#858477]">
                            {comentario.length}/500 caracteres
                        </p>

                        <button
                            type="submit"
                            disabled={enviando}
                            className="mt-3 border border-[#30382F] bg-[#30382F] px-5 py-3 text-sm text-white transition hover:bg-[#A45C43] disabled:opacity-50"
                        >
                            {enviando ? "Publicando..." : "Publicar reseña"}
                        </button>
                    </form>
                ) : (
                    <button
                        onClick={() => navegar("login")}
                        className="mt-4 border border-[#30382F] px-5 py-3 text-sm transition hover:bg-[#30382F] hover:text-white"
                    >
                        Inicia sesión para dejar una reseña
                    </button>
                )}
            </div>
        </section>
    );
}

export default Resenas;
