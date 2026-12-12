
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";

const URL_SITIOS = "http://127.0.0.1:8000/api/sitios/";
const URL_CATEGORIAS = "http://127.0.0.1:8000/api/categorias/";

const formularioInicial = {
    categoria: "",
    nombre: "",
    descripcion: "",
    direccion: "",
    latitud: "",
    longitud: "",
    url_web: "",
    hora_apertura: "",
    hora_cierre: "",
    costo_entrada: "0",
};

function SitiosAdmin({ usuario, navegar, cerrarSesion }) {
    const [sitios, setSitios] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [formulario, setFormulario] = useState(formularioInicial);
    const [editando, setEditando] = useState(null);
    const [mostrarInactivos, setMostrarInactivos] = useState(false);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");

    const obtenerToken = () => localStorage.getItem("access");

    const cargarDatos = async () => {
        try {
            setCargando(true);
            setError("");

            const token = obtenerToken();

            if (!token) {
                throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
            }

            const urlSitios = mostrarInactivos
                ? `${URL_SITIOS}inactivos/`
                : URL_SITIOS;

            const [respuestaSitios, respuestaCategorias] = await Promise.all([
                fetch(urlSitios, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }),
                fetch(URL_CATEGORIAS),
            ]);

            if (!respuestaSitios.ok || !respuestaCategorias.ok) {
                throw new Error("No se pudo cargar la información.");
            }

            const datosSitios = await respuestaSitios.json();
            const datosCategorias = await respuestaCategorias.json();

            setSitios(
                Array.isArray(datosSitios)
                    ? datosSitios
                    : datosSitios.resultados || datosSitios.results || []
            );

            setCategorias(
                Array.isArray(datosCategorias)
                    ? datosCategorias
                    : datosCategorias.resultados || datosCategorias.results || []
            );
        } catch (error) {
            setError(error.message);
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        if (usuario?.rol === "ADMIN") {
            cargarDatos();
        } else {
            setCargando(false);
        }
    }, [usuario, mostrarInactivos]);

    const cambiarCampo = (e) => {
        const { name, value } = e.target;

        setFormulario((actual) => ({
            ...actual,
            [name]: value,
        }));
    };

    const limpiarFormulario = () => {
        setFormulario(formularioInicial);
        setEditando(null);
        setError("");
    };

    const editarSitio = (sitio) => {
        setFormulario({
            categoria: String(sitio.categoria),
            nombre: sitio.nombre || "",
            descripcion: sitio.descripcion || "",
            direccion: sitio.direccion || "",
            latitud: sitio.latitud ?? "",
            longitud: sitio.longitud ?? "",
            url_web: sitio.url_web || "",
            hora_apertura: sitio.hora_apertura || "",
            hora_cierre: sitio.hora_cierre || "",
            costo_entrada: sitio.costo_entrada ?? "0",
        });

        setEditando(sitio.id);
        setError("");
        setMensaje("");

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const guardarSitio = async (e) => {
        e.preventDefault();

        const token = obtenerToken();

        if (!token) {
            setError("Tu sesión ha expirado. Inicia sesión nuevamente.");
            return;
        }

        const latitud = Number(formulario.latitud);
        const longitud = Number(formulario.longitud);
        const costo = Number(formulario.costo_entrada);

        if (
            formulario.latitud.trim() === "" ||
            !Number.isFinite(latitud) ||
            latitud < -90 ||
            latitud > 90
        ) {
            setError("Ingresa una latitud válida entre -90 y 90.");
            return;
        }

        if (
            formulario.longitud.trim() === "" ||
            !Number.isFinite(longitud) ||
            longitud < -180 ||
            longitud > 180
        ) {
            setError("Ingresa una longitud válida entre -180 y 180.");
            return;
        }

        if (
            !formulario.hora_apertura ||
            !formulario.hora_cierre ||
            formulario.hora_cierre <= formulario.hora_apertura
        ) {
            setError("La hora de cierre debe ser posterior a la hora de apertura.");
            return;
        }

        if (!Number.isFinite(costo) || costo < 0) {
            setError("Ingresa un costo de entrada válido.");
            return;
        }

        try {
            setGuardando(true);
            setError("");
            setMensaje("");

            const datos = {
                ...formulario,
                categoria: Number(formulario.categoria),
                latitud,
                longitud,
                costo_entrada: costo,
            };

            const respuesta = await fetch(
                editando ? `${URL_SITIOS}${editando}/` : URL_SITIOS,
                {
                    method: editando ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(datos),
                }
            );

            const resultado = await respuesta.json().catch(() => ({}));

            if (!respuesta.ok) {
                const errores = resultado.errores || resultado;
                const primerError = Object.values(errores)
                    .flat()
                    .find((valor) => typeof valor === "string");

                throw new Error(
                    primerError ||
                    resultado.mensaje ||
                    resultado.detail ||
                    "No se pudo guardar el sitio."
                );
            }

            setMensaje(
                editando
                    ? "Sitio actualizado correctamente."
                    : "Sitio registrado correctamente."
            );

            limpiarFormulario();
            await cargarDatos();
        } catch (error) {
            setError(error.message);
        } finally {
            setGuardando(false);
        }
    };

    const desactivarSitio = async (id) => {
        if (!window.confirm("¿Deseas desactivar este sitio cultural?")) {
            return;
        }

        setError("");
        setMensaje("");

        try {
            const token = obtenerToken();

            if (!token) {
                throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
            }

            const respuesta = await fetch(`${URL_SITIOS}${id}/`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!respuesta.ok) {
                throw new Error("No se pudo desactivar el sitio.");
            }

            setMensaje("Sitio desactivado correctamente.");
            await cargarDatos();
        } catch (error) {
            setError(error.message);
        }
    };

    const reactivarSitio = async (id) => {
        setError("");
        setMensaje("");

        try {
            const token = obtenerToken();

            if (!token) {
                throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
            }

            const respuesta = await fetch(`${URL_SITIOS}${id}/reactivar/`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!respuesta.ok) {
                throw new Error("No se pudo reactivar el sitio.");
            }

            setMensaje("Sitio reactivado correctamente.");
            await cargarDatos();
        } catch (error) {
            setError(error.message);
        }
    };

    if (usuario?.rol !== "ADMIN") {
        return null;
    }

    return (
        <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">
            <Encabezado
                pantalla="sitios-admin"
                usuario={usuario}
                navegar={navegar}
                cerrarSesion={cerrarSesion}
            />

            <main className="mx-auto max-w-7xl px-8 py-16">
                <section className="mb-12">
                    <p className="mb-5 text-sm font-semibold uppercase tracking-[0.25em] text-[#A45C43]">
                        Administración
                    </p>

                    <h1 className="font-serif text-5xl">
                        Sitios culturales.
                    </h1>

                    <p className="mt-5 text-lg text-[#686A60]">
                        Registra y administra los espacios culturales de la plataforma.
                    </p>
                </section>

                <section className="mb-16 border-t border-[#D8D2C5] pt-8">
                    <h2 className="mb-8 font-serif text-3xl">
                        {editando ? "Editar sitio" : "Registrar sitio"}
                    </h2>

                    <form onSubmit={guardarSitio} className="grid gap-6 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm">Categoría *</label>

                            <select
                                name="categoria"
                                value={formulario.categoria}
                                onChange={cambiarCampo}
                                required
                                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3"
                            >
                                <option value="">Selecciona una categoría</option>

                                {categorias
                                    .filter((categoria) => categoria.activo !== false)
                                    .map((categoria) => (
                                        <option key={categoria.id} value={categoria.id}>
                                            {categoria.nombre}
                                        </option>
                                    ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm">Nombre *</label>

                            <input
                                name="nombre"
                                value={formulario.nombre}
                                onChange={cambiarCampo}
                                required
                                maxLength={150}
                                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-2 block text-sm">Descripción *</label>

                            <textarea
                                name="descripcion"
                                value={formulario.descripcion}
                                onChange={cambiarCampo}
                                required
                                rows={3}
                                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-2 block text-sm">Dirección *</label>

                            <input
                                name="direccion"
                                value={formulario.direccion}
                                onChange={cambiarCampo}
                                required
                                maxLength={255}
                                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm">Latitud *</label>

                            <input
                                name="latitud"
                                type="number"
                                step="any"
                                min="-90"
                                max="90"
                                value={formulario.latitud}
                                onChange={cambiarCampo}
                                required
                                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm">Longitud *</label>

                            <input
                                name="longitud"
                                type="number"
                                step="any"
                                min="-180"
                                max="180"
                                value={formulario.longitud}
                                onChange={cambiarCampo}
                                required
                                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-2 block text-sm">Página web</label>

                            <input
                                name="url_web"
                                type="url"
                                value={formulario.url_web}
                                onChange={cambiarCampo}
                                maxLength={255}
                                placeholder="https://ejemplo.com"
                                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm">Hora de apertura *</label>

                            <input
                                name="hora_apertura"
                                type="time"
                                value={formulario.hora_apertura}
                                onChange={cambiarCampo}
                                required
                                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm">Hora de cierre *</label>

                            <input
                                name="hora_cierre"
                                type="time"
                                value={formulario.hora_cierre}
                                onChange={cambiarCampo}
                                required
                                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm">Costo de entrada</label>

                            <input
                                name="costo_entrada"
                                type="number"
                                min="0"
                                step="0.01"
                                value={formulario.costo_entrada}
                                onChange={cambiarCampo}
                                required
                                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3"
                            />
                        </div>

                        {error && (
                            <p className="text-sm text-[#A45C43] md:col-span-2">
                                {error}
                            </p>
                        )}

                        {mensaje && (
                            <p className="text-sm text-green-700 md:col-span-2">
                                {mensaje}
                            </p>
                        )}

                        <div className="flex flex-wrap gap-4 md:col-span-2">
                            <button
                                type="submit"
                                disabled={guardando}
                                className="bg-[#30382F] px-7 py-3 text-white transition hover:bg-[#A45C43] disabled:opacity-50"
                            >
                                {guardando
                                    ? "Guardando..."
                                    : editando
                                        ? "Guardar cambios"
                                        : "Registrar sitio"}
                            </button>

                            {editando && (
                                <button
                                    type="button"
                                    onClick={limpiarFormulario}
                                    className="border border-[#CFC8B9] px-7 py-3"
                                >
                                    Cancelar edición
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                <section className="border-t border-[#D8D2C5] pt-8">
                    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                        <h2 className="font-serif text-3xl">
                            {mostrarInactivos
                                ? "Sitios inactivos"
                                : "Sitios registrados"}
                        </h2>

                        <button
                            onClick={() => {
                                limpiarFormulario();
                                setMensaje("");
                                setError("");
                                setMostrarInactivos((actual) => !actual);
                            }}
                            className="border border-[#30382F] px-5 py-3 transition hover:bg-[#30382F] hover:text-white"
                        >
                            {mostrarInactivos
                                ? "Ver sitios activos"
                                : "Ver sitios inactivos"}
                        </button>
                    </div>

                    {cargando && <p>Cargando sitios...</p>}

                    {!cargando && error && (
                        <p className="mb-6 text-[#A45C43]">{error}</p>
                    )}

                    {!cargando && !error && sitios.length === 0 && (
                        <p className="py-10 text-[#686A60]">
                            No hay sitios para mostrar.
                        </p>
                    )}

                    {!cargando && sitios.length > 0 && (
                        <div className="space-y-5">
                            {sitios.map((sitio) => (
                                <article
                                    key={sitio.id}
                                    className="flex flex-col justify-between gap-5 border-t border-[#D8D2C5] py-6 md:flex-row md:items-center"
                                >
                                    <div>
                                        <p className="text-xs uppercase tracking-wider text-[#A45C43]">
                                            {sitio.categoria_nombre || "Categoría"}
                                        </p>

                                        <h3 className="mt-2 font-serif text-2xl">
                                            {sitio.nombre}
                                        </h3>

                                        <p className="mt-2 text-sm text-[#686A60]">
                                            {sitio.direccion}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap gap-3">
                                        {mostrarInactivos ? (
                                            <button
                                                onClick={() => reactivarSitio(sitio.id)}
                                                className="border border-[#30382F] px-5 py-2 hover:bg-[#30382F] hover:text-white"
                                            >
                                                Reactivar
                                            </button>
                                        ) : (
                                            <>
                                                <button
                                                    onClick={() => editarSitio(sitio)}
                                                    className="border border-[#CFC8B9] px-5 py-2 hover:border-[#A45C43]"
                                                >
                                                    Editar
                                                </button>

                                                <button
                                                    onClick={() => desactivarSitio(sitio.id)}
                                                    className="border border-[#A45C43] px-5 py-2 text-[#A45C43]"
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
                </section>
            </main>
        </div>
    );
}

export default SitiosAdmin;
