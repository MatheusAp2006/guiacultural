import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";

function MisResenas({ usuario, navegar, cerrarSesion }) {
    const [resenas, setResenas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");
    const [editando, setEditando] = useState(null);
    const [puntuacion, setPuntuacion] = useState(5);
    const [comentario, setComentario] = useState("");
    const [procesando, setProcesando] = useState(false);
    const cargarResenas = async () => {
        try {
            setCargando(true);
            setError("");

            const token = localStorage.getItem("access");

            if (!token) {
                throw new Error(
                    "Tu sesión ha expirado. Inicia sesión nuevamente."
                );
            }

            const respuesta = await fetch(
                "http://127.0.0.1:8000/api/resenas/?mias=true",
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!respuesta.ok) {
                throw new Error("No se pudieron cargar tus reseñas.");
            }

            const datos = await respuesta.json();

            setResenas(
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

    useEffect(() => {
        cargarResenas();
    }, []);

    const iniciarEdicion = (resena) => {
        setEditando(resena.id);
        setPuntuacion(resena.puntuacion);
        setComentario(resena.comentario || "");
        setError("");
        setMensaje("");
    };

    const cancelarEdicion = () => {
        setEditando(null);
        setPuntuacion(5);
        setComentario("");
    };

    const guardarCambios = async (e) => {
        e.preventDefault();

        const token = localStorage.getItem("access");

        if (!token) {
            setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
            return;
        }

        if (puntuacion < 1 || puntuacion > 5) {
            setError("La puntuación debe estar entre 1 y 5.");
            return;
        }

        if (comentario.length > 500) {
            setError("El comentario no puede superar los 500 caracteres.");
            return;
        }

        try {
            setProcesando(true);
            setError("");
            setMensaje("");

            const respuesta = await fetch(
                `http://127.0.0.1:8000/api/resenas/${editando}/`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        puntuacion: Number(puntuacion),
                        comentario: comentario.trim(),
                    }),
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.mensaje ||
                    datos.detail ||
                    "No se pudo actualizar la reseña."
                );
            }

            setMensaje("Tu reseña fue actualizada correctamente.");
            cancelarEdicion();
            await cargarResenas();
        } catch (error) {
            setError(error.message);
        } finally {
            setProcesando(false);
        }
    };

    const eliminarResena = async (id) => {
        const token = localStorage.getItem("access");

        if (!token) {
            setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
            return;
        }

        try {
            setProcesando(true);
            setError("");
            setMensaje("");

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

            setMensaje("La reseña fue eliminada correctamente.");
            await cargarResenas();
        } catch (error) {
            setError(error.message);
        } finally {
            setProcesando(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">
            <Encabezado
                pantalla="mis-resenas"
                usuario={usuario}
                navegar={navegar}
                cerrarSesion={cerrarSesion}
            />

            <main className="mx-auto max-w-5xl px-6 py-10">
                <div className="mb-8">
                    <h2 className="font-serif text-3xl text-[#30382F]">
                        Mis reseñas
                    </h2>

                    <p className="mt-2 text-sm text-[#686A60]">
                        Consulta y administra las opiniones que has compartido.
                    </p>
                </div>

                {error && (
                    <p className="mb-4 text-sm text-[#A45C43]">{error}</p>
                )}

                {mensaje && (
                    <p className="mb-4 text-sm text-[#30382F]">{mensaje}</p>
                )}

                {cargando ? (
                    <p className="text-sm text-[#686A60]">
                        Cargando tus reseñas...
                    </p>
                ) : resenas.length === 0 ? (
                    <div className="border border-[#D8D2C5] p-6">
                        <p className="text-sm text-[#686A60]">
                            Todavía no has publicado reseñas.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {resenas.map((resena) => (
                            <article
                                key={resena.id}
                                className="border border-[#D8D2C5] p-6"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h3 className="font-serif text-xl text-[#30382F]">
                                            {resena.sitio_nombre ||
                                                resena.evento_nombre ||
                                                "Elemento cultural"}
                                        </h3>

                                        <p className="mt-1 text-xs text-[#686A60]">
                                            {resena.sitio
                                                ? "Reseña de un sitio cultural"
                                                : "Reseña de un evento cultural"}
                                        </p>
                                    </div>

                                    <span className="text-[#A45C43]">
                                        {"★".repeat(resena.puntuacion)}
                                        {"☆".repeat(5 - resena.puntuacion)}
                                    </span>
                                </div>

                                {editando === resena.id ? (
                                    <form
                                        onSubmit={guardarCambios}
                                        className="mt-5"
                                    >
                                        <label className="mb-2 block text-sm">
                                            Calificación
                                        </label>

                                        <select
                                            value={puntuacion}
                                            onChange={(e) =>
                                                setPuntuacion(Number(e.target.value))
                                            }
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
                                            onChange={(e) =>
                                                setComentario(e.target.value)
                                            }
                                            maxLength={500}
                                            rows={3}
                                            className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3 outline-none focus:border-[#A45C43]"
                                        />

                                        <div className="mt-1 text-right text-xs text-[#858477]">
                                            {comentario.length}/500 caracteres
                                        </div>

                                        <div className="mt-4 flex flex-wrap gap-3">
                                            <button
                                                type="submit"
                                                disabled={procesando}
                                                className="bg-[#30382F] px-5 py-3 text-sm text-white transition hover:bg-[#A45C43] disabled:opacity-50"
                                            >
                                                Guardar cambios
                                            </button>

                                            <button
                                                type="button"
                                                onClick={cancelarEdicion}
                                                disabled={procesando}
                                                className="border border-[#D8D2C5] px-5 py-3 text-sm"
                                            >
                                                Cancelar
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <>
                                        {resena.comentario && (
                                            <p className="mt-4 text-sm leading-6 text-[#686A60]">
                                                {resena.comentario}
                                            </p>
                                        )}

                                        <div className="mt-5 flex flex-wrap gap-4">
                                            <button
                                                onClick={() => iniciarEdicion(resena)}
                                                disabled={procesando}
                                                className="text-sm text-[#30382F] underline disabled:opacity-50"
                                            >
                                                Editar
                                            </button>

                                            <button
                                                onClick={() =>
                                                    eliminarResena(resena.id)
                                                }
                                                disabled={procesando}
                                                className="text-sm text-[#A45C43] underline disabled:opacity-50"
                                            >
                                                Eliminar
                                            </button>
                                        </div>
                                    </>
                                )}
                            </article>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default MisResenas;