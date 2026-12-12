
function Encabezado({ pantalla, usuario, navegar, cerrarSesion }) {
  return (
    <header className="border-b border-[#D8D2C5]">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-8 py-6">
        <button
          onClick={() => navegar("inicio")}
          className="text-xl font-bold tracking-tight"
        >
          GUÍA<span className="font-normal">CULTURAL</span>
        </button>

        <div className="hidden items-center gap-9 text-base md:flex">
          <button
            onClick={() => navegar("inicio")}
            className={pantalla === "inicio" ? "text-[#A45C43]" : "hover:text-[#A45C43]"}
          >
            Inicio
          </button>

          <button
            onClick={() => navegar("lugares")}
            className={pantalla === "lugares" ? "text-[#A45C43]" : "hover:text-[#A45C43]"}
          >
            Lugares
          </button>

          <button
            onClick={() => navegar("eventos")}
            className={pantalla === "eventos" ? "text-[#A45C43]" : "hover:text-[#A45C43]"}
          >
            Eventos
          </button>

          <button
            onClick={() => navegar("rutas")}
            className={pantalla === "rutas" ? "text-[#A45C43]" : "hover:text-[#A45C43]"}
          >
            Rutas
          </button>
        </div>

        {usuario ? (
          <div className="flex items-center gap-4">
            <span className="text-sm">
              Hola, {usuario.first_name || usuario.username}
            </span>

            <button
              onClick={cerrarSesion}
              className="border border-[#30382F] px-5 py-2 transition hover:bg-[#30382F] hover:text-[#F2EFE6]"
            >
              Cerrar sesión
            </button>
          </div>
        ) : (
          <button
            onClick={() => navegar("login")}
            className="border border-[#30382F] px-5 py-2 transition hover:bg-[#30382F] hover:text-[#F2EFE6]"
          >
            Iniciar sesión
          </button>
        )}
      </nav>
    </header>
  );
}

export default Encabezado;
