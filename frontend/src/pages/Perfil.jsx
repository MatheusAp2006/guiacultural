
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";

function Perfil({ usuario, navegar, cerrarSesion, actualizarUsuario }) {
    const [perfil, setPerfil] = useState(usuario || {});
    const [nombre, setNombre] = useState(usuario?.first_name || "");
    const [apellido, setApellido] = useState(usuario?.last_name || "");
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        const cargarPerfil = async () => {
            try {
                const access = localStorage.getItem("access");

                if (!access) {
                    throw new Error(
                        "Tu sesión no está disponible. Inicia sesión nuevamente."
                    );
                }

                const respuesta = await fetch(
                    "http://127.0.0.1:8000/api/auth/yo/",
                    {
                        headers: {
                            Authorization: `Bearer ${access}`,
                        },
                    }
                );

                if (!respuesta.ok) {
                    throw new Error("No se pudo cargar la información del perfil.");
                }

                const datos = await respuesta.json();

                setPerfil(datos);
                setNombre(datos.first_name || "");
                setApellido(datos.last_name || "");
            } catch (error) {
                setError(error.message);
            } finally {
                setCargando(false);
            }
        };

        cargarPerfil();
    }, []);

    const guardarCambios = async (e) => {
        e.preventDefault();
        setError("");
        setMensaje("");
        setGuardando(true);

        try {
            const access = localStorage.getItem("access");

            if (!access) {
                throw new Error(
                    "Tu sesión no está disponible. Inicia sesión nuevamente."
                );
            }

            const respuesta = await fetch(
                "http://127.0.0.1:8000/api/auth/yo/",
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${access}`,
                    },
                    body: JSON.stringify({
                        first_name: nombre.trim(),
                        last_name: apellido.trim(),
                    }),
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.mensaje || "No se pudieron guardar los cambios."
                );
            }

            setPerfil(datos);
            actualizarUsuario(datos);
            setMensaje("Los datos del perfil se actualizaron correctamente.");
        } catch (error) {
            setError(error.message);
        } finally {
            setGuardando(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">
            <Encabezado
                pantalla="perfil"
                usuario={usuario}
                navegar={navegar}
                cerrarSesion={cerrarSesion}
            />

            <main className="mx-auto max-w-4xl px-6 py-16">
                <div className="mb-10">
                    <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#A45C43]">
                        Tu cuenta
                    </p>

                    <h1 className="font-serif text-4xl md:text-5xl">
                        Mi perfil
                    </h1>

                    <p className="mt-4 text-[#686A60]">
                        Consulta y actualiza tu información personal.
                    </p>
                </div>

                {cargando ? (
                    <p>Cargando información del perfil...</p>
                ) : (
                    <form
                        onSubmit={guardarCambios}
                        className="border border-[#D8D2C5] bg-[#F7F5EF] p-6 md:p-10"
                    >
                        <div className="grid gap-6 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Nombre
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={nombre}
                                    onChange={(e) => setNombre(e.target.value)}
                                    className="w-full border border-[#D8D2C5] bg-white px-4 py-3 outline-none focus:border-[#A45C43]"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Apellido
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={apellido}
                                    onChange={(e) => setApellido(e.target.value)}
                                    className="w-full border border-[#D8D2C5] bg-white px-4 py-3 outline-none focus:border-[#A45C43]"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Nombre de usuario
                                </label>
                                <input
                                    type="text"
                                    value={perfil.username || ""}
                                    readOnly
                                    className="w-full border border-[#D8D2C5] bg-[#EAE7DE] px-4 py-3 text-[#686A60]"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Correo electrónico
                                </label>
                                <input
                                    type="email"
                                    value={perfil.email || ""}
                                    readOnly
                                    className="w-full border border-[#D8D2C5] bg-[#EAE7DE] px-4 py-3 text-[#686A60]"
                                />
                            </div>
                        </div>

                        <div className="mt-6 border-t border-[#D8D2C5] pt-6">
                            <p className="text-sm text-[#686A60]">
                                Tipo de usuario:{" "}
                                <span className="font-semibold text-[#30382F]">
                                    {perfil.rol_descripcion || perfil.rol || "Usuario"}
                                </span>
                            </p>
                        </div>

                        {mensaje && (
                            <p className="mt-5 text-sm text-green-700">{mensaje}</p>
                        )}

                        {error && (
                            <p className="mt-5 text-sm text-red-700">{error}</p>
                        )}

                        <div className="mt-8 flex flex-wrap gap-4">
                            <button
                                type="submit"
                                disabled={guardando}
                                className="bg-[#30382F] px-7 py-3 text-white transition hover:bg-[#A45C43] disabled:opacity-50"
                            >
                                {guardando ? "Guardando..." : "Guardar cambios"}
                            </button>

                            <button
                                type="button"
                                onClick={() => navegar("inicio")}
                                className="border border-[#CFC8B9] px-7 py-3 transition hover:border-[#A45C43]"
                            >
                                Volver al inicio
                            </button>
                        </div>
                    </form>
                )}
            </main>
        </div>
    );
}

export default Perfil;
