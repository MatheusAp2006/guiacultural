
import { useEffect, useState } from "react";
import Encabezado from "../Encabezado";

function Usuarios({ usuario, navegar, cerrarSesion }) {
    const [usuarios, setUsuarios] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [busquedaAplicada, setBusquedaAplicada] = useState("");
    const [rol, setRol] = useState("");
    const [estado, setEstado] = useState("");
    const [pagina, setPagina] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (usuario?.rol !== "ADMIN") {
            setCargando(false);
            return;
        }

        const cargarUsuarios = async () => {
            setCargando(true);
            setError("");

            try {
                const parametros = new URLSearchParams();

                parametros.append("page", pagina);

                if (busquedaAplicada) {
                    parametros.append("search", busquedaAplicada);
                }

                if (rol) {
                    parametros.append("rol", rol);
                }

                if (estado) {
                    parametros.append("is_active", estado);
                }

                const token = localStorage.getItem("access");

                if (!token) {
                    throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
                }

                const respuesta = await fetch(
                    `http://127.0.0.1:8000/api/auth/usuarios/?${parametros.toString()}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                if (!respuesta.ok) {
                    throw new Error("No fue posible cargar los usuarios.");
                }

                const datos = await respuesta.json();

                setUsuarios(datos.resultados || datos.results || []);
                setTotalPaginas(datos.paginas || 1);
            } catch (error) {
                setError(error.message);
            } finally {
                setCargando(false);
            }
        };

        cargarUsuarios();
    }, [usuario, pagina, busquedaAplicada, rol, estado]);

    const buscarUsuarios = (e) => {
        e.preventDefault();
        setPagina(1);
        setBusquedaAplicada(busqueda.trim());
    };

    if (usuario?.rol !== "ADMIN") {
        return (
            <div className="min-h-screen bg-[#F2EFE6] p-10 text-[#30382F]">
                <p>No tienes permisos para consultar esta sección.</p>
                <button onClick={() => navegar("inicio")} className="mt-4 underline">
                    Volver al inicio
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">
            <Encabezado
                pantalla="usuarios"
                usuario={usuario}
                navegar={navegar}
                cerrarSesion={cerrarSesion}
            />

            <main className="mx-auto max-w-7xl px-8 py-12">
                <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#A45C43]">
                    Administración
                </p>

                <h1 className="mb-8 font-serif text-4xl">
                    Consulta de usuarios
                </h1>

                <form
                    onSubmit={buscarUsuarios}
                    className="mb-8 flex flex-wrap gap-4"
                >
                    <input
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar por nombre, correo o usuario"
                        className="min-w-60 flex-1 border border-[#D8D2C5] bg-white px-4 py-3 outline-none focus:border-[#A45C43]"
                    />

                    <button
                        type="submit"
                        className="bg-[#30382F] px-6 py-3 text-white hover:bg-[#A45C43]"
                    >
                        Buscar
                    </button>
                </form>

                <div className="mb-8 flex flex-wrap gap-4">
                    <select
                        value={rol}
                        onChange={(e) => {
                            setRol(e.target.value);
                            setPagina(1);
                        }}
                        className="border border-[#D8D2C5] bg-white px-4 py-3"
                    >
                        <option value="">Todos los roles</option>
                        <option value="ADMIN">Administrador</option>
                        <option value="VISITANTE">Visitante</option>
                    </select>

                    <select
                        value={estado}
                        onChange={(e) => {
                            setEstado(e.target.value);
                            setPagina(1);
                        }}
                        className="border border-[#D8D2C5] bg-white px-4 py-3"
                    >
                        <option value="">Todos los estados</option>
                        <option value="true">Activos</option>
                        <option value="false">Inactivos</option>
                    </select>
                </div>

                {cargando && <p>Cargando usuarios...</p>}

                {error && (
                    <p className="mb-6 text-red-700">{error}</p>
                )}

                {!cargando && !error && usuarios.length === 0 && (
                    <p>No se encontraron usuarios.</p>
                )}

                {!cargando && usuarios.length > 0 && (
                    <>
                        <div className="overflow-x-auto border-t border-[#D8D2C5]">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-[#D8D2C5] text-sm text-[#A45C43]">
                                        <th className="px-4 py-4">Usuario</th>
                                        <th className="px-4 py-4">Nombre</th>
                                        <th className="px-4 py-4">Correo</th>
                                        <th className="px-4 py-4">Rol</th>
                                        <th className="px-4 py-4">Estado</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {usuarios.map((persona) => (
                                        <tr
                                            key={persona.id}
                                            className="border-b border-[#D8D2C5]"
                                        >
                                            <td className="px-4 py-4">{persona.username}</td>
                                            <td className="px-4 py-4">
                                                {persona.first_name} {persona.last_name}
                                            </td>
                                            <td className="px-4 py-4">{persona.email}</td>
                                            <td className="px-4 py-4">{persona.rol}</td>
                                            <td className="px-4 py-4">
                                                {persona.is_active ? "Activo" : "Inactivo"}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-8 flex items-center justify-between">
                            <button
                                disabled={pagina <= 1}
                                onClick={() => setPagina(pagina - 1)}
                                className="border border-[#30382F] px-5 py-2 disabled:opacity-40"
                            >
                                Anterior
                            </button>

                            <span>
                                Página {pagina} de {totalPaginas}
                            </span>

                            <button
                                disabled={pagina >= totalPaginas}
                                onClick={() => setPagina(pagina + 1)}
                                className="border border-[#30382F] px-5 py-2 disabled:opacity-40"
                            >
                                Siguiente
                            </button>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}

export default Usuarios;
