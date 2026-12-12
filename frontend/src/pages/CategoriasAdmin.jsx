
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";

function CategoriasAdmin({ usuario, navegar, cerrarSesion }) {
    const [categorias, setCategorias] = useState([]);
    const [nombre, setNombre] = useState("");
    const [descripcion, setDescripcion] = useState("");
    const [categoriaEditando, setCategoriaEditando] = useState(null);
    const [mostrarInactivas, setMostrarInactivas] = useState(false);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");

    const token = localStorage.getItem("access");
    const url = "http://127.0.0.1:8000/api/categorias/";

    const cargarCategorias = async () => {
        setCargando(true);
        setError("");

        try {
            if (!token) {
                throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
            }

            const respuesta = await fetch(
                mostrarInactivas ? `${url}inactivos/` : url,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!respuesta.ok) {
                throw new Error("No fue posible cargar las categorías.");
            }

            const datos = await respuesta.json();

            setCategorias(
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
        if (usuario?.rol === "ADMIN") {
            cargarCategorias();
        } else {
            setCargando(false);
        }
    }, [usuario, mostrarInactivas]);

    const limpiarFormulario = () => {
        setNombre("");
        setDescripcion("");
        setCategoriaEditando(null);
    };

    const guardarCategoria = async (e) => {
        e.preventDefault();
        setGuardando(true);
        setError("");
        setMensaje("");

        const datos = {
            nombre,
            descripcion,
        };

        try {
            if (!token) {
                throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
            }

            const respuesta = await fetch(
                categoriaEditando
                    ? `${url}${categoriaEditando}/`
                    : url,
                {
                    method: categoriaEditando ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(datos),
                }
            );

            if (!respuesta.ok) {
                const resultado = await respuesta.json();

                throw new Error(
                    resultado.nombre?.[0] ||
                    resultado.mensaje ||
                    resultado.detail ||
                    "No fue posible guardar la categoría."
                );
            }

            limpiarFormulario();

            setMensaje(
                categoriaEditando
                    ? "Categoría actualizada correctamente."
                    : "Categoría creada correctamente."
            );

            await cargarCategorias();
        } catch (error) {
            setError(error.message);
        } finally {
            setGuardando(false);
        }
    };

    const editarCategoria = (categoria) => {
        setCategoriaEditando(categoria.id);
        setNombre(categoria.nombre);
        setDescripcion(categoria.descripcion || "");
        setMensaje("");
        setError("");

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const desactivarCategoria = async (id) => {
        if (!window.confirm("¿Deseas desactivar esta categoría?")) {
            return;
        }

        setError("");
        setMensaje("");

        try {
            if (!token) {
                throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
            }

            const respuesta = await fetch(`${url}${id}/`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!respuesta.ok) {
                throw new Error("No fue posible desactivar la categoría.");
            }

            setMensaje("Categoría desactivada correctamente.");
            await cargarCategorias();
        } catch (error) {
            setError(error.message);
        }
    };

    const reactivarCategoria = async (id) => {
        setError("");
        setMensaje("");

        try {
            if (!token) {
                throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
            }

            const respuesta = await fetch(`${url}${id}/reactivar/`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!respuesta.ok) {
                throw new Error("No fue posible reactivar la categoría.");
            }

            setMensaje("Categoría reactivada correctamente.");
            await cargarCategorias();
        } catch (error) {
            setError(error.message);
        }
    };

    if (usuario?.rol !== "ADMIN") {
        return (
            <div className="min-h-screen bg-[#F2EFE6] p-10 text-[#30382F]">
                <p>No tienes permisos para consultar esta sección.</p>

                <button
                    onClick={() => navegar("inicio")}
                    className="mt-4 underline"
                >
                    Volver al inicio
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">
            <Encabezado
                pantalla="categorias"
                usuario={usuario}
                navegar={navegar}
                cerrarSesion={cerrarSesion}
            />

            <main className="mx-auto max-w-7xl px-8 py-12">
                <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#A45C43]">
                    Administración
                </p>

                <h1 className="mb-8 font-serif text-4xl">
                    Gestión de categorías
                </h1>

                <form
                    onSubmit={guardarCategoria}
                    className="mb-12 max-w-2xl border border-[#D8D2C5] bg-white p-6"
                >
                    <h2 className="mb-6 font-serif text-2xl">
                        {categoriaEditando
                            ? "Editar categoría"
                            : "Nueva categoría"}
                    </h2>

                    <label className="mb-2 block text-sm font-medium">
                        Nombre
                    </label>

                    <input
                        type="text"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        maxLength={100}
                        required
                        className="mb-5 w-full border border-[#D8D2C5] px-4 py-3 outline-none focus:border-[#A45C43]"
                    />

                    <label className="mb-2 block text-sm font-medium">
                        Descripción
                    </label>

                    <textarea
                        value={descripcion}
                        onChange={(e) => setDescripcion(e.target.value)}
                        rows={3}
                        className="mb-6 w-full border border-[#D8D2C5] px-4 py-3 outline-none focus:border-[#A45C43]"
                    />

                    <div className="flex flex-wrap gap-3">
                        <button
                            type="submit"
                            disabled={guardando}
                            className="bg-[#30382F] px-6 py-3 text-white hover:bg-[#A45C43] disabled:opacity-50"
                        >
                            {guardando
                                ? "Guardando..."
                                : categoriaEditando
                                    ? "Guardar cambios"
                                    : "Crear categoría"}
                        </button>

                        {categoriaEditando && (
                            <button
                                type="button"
                                onClick={limpiarFormulario}
                                className="border border-[#30382F] px-6 py-3"
                            >
                                Cancelar
                            </button>
                        )}
                    </div>
                </form>

                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <h2 className="font-serif text-2xl">
                        {mostrarInactivas
                            ? "Categorías inactivas"
                            : "Categorías activas"}
                    </h2>

                    <button
                        onClick={() => {
                            limpiarFormulario();
                            setMostrarInactivas(!mostrarInactivas);
                            setMensaje("");
                            setError("");
                        }}
                        className="border border-[#30382F] px-5 py-3 hover:bg-[#30382F] hover:text-white"
                    >
                        {mostrarInactivas ? "Ver activas" : "Ver inactivas"}
                    </button>
                </div>

                {mensaje && (
                    <p className="mb-5 text-green-800">{mensaje}</p>
                )}

                {error && (
                    <p className="mb-5 text-red-700">{error}</p>
                )}

                {cargando && <p>Cargando categorías...</p>}

                {!cargando && !error && categorias.length === 0 && (
                    <p>No hay categorías para mostrar.</p>
                )}

                {!cargando && categorias.length > 0 && (
                    <div className="border-t border-[#D8D2C5]">
                        {categorias.map((categoria) => (
                            <article
                                key={categoria.id}
                                className="flex flex-wrap items-center justify-between gap-5 border-b border-[#D8D2C5] py-6"
                            >
                                <div className="max-w-2xl">
                                    <h3 className="font-serif text-xl">
                                        {categoria.nombre}
                                    </h3>

                                    <p className="mt-2 text-sm text-[#62685E]">
                                        {categoria.descripcion || "Sin descripción"}
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-3">
                                    {mostrarInactivas ? (
                                        <button
                                            onClick={() => reactivarCategoria(categoria.id)}
                                            className="border border-[#30382F] px-4 py-2 hover:bg-[#30382F] hover:text-white"
                                        >
                                            Reactivar
                                        </button>
                                    ) : (
                                        <>
                                            <button
                                                onClick={() => editarCategoria(categoria)}
                                                className="border border-[#30382F] px-4 py-2 hover:bg-[#30382F] hover:text-white"
                                            >
                                                Editar
                                            </button>

                                            <button
                                                onClick={() => desactivarCategoria(categoria.id)}
                                                className="border border-[#A45C43] px-4 py-2 text-[#A45C43] hover:bg-[#A45C43] hover:text-white"
                                            >
                                                Desactivar
                                            </button>
                                        </>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default CategoriasAdmin;
