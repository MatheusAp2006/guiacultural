
function App() {
  return (
    <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">

      {/* Encabezado */}
      <header className="border-b border-[#D8D2C5]">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-8 py-6">

          <a href="#inicio" className="text-xl font-bold tracking-tight">
            GUÍA<span className="font-normal">CULTURAL</span>
          </a>

          <div className="hidden items-center gap-9 text-sm md:flex">
            <a href="#inicio" className="hover:text-[#A45C43]">
              Inicio
            </a>

            <a href="#lugares" className="hover:text-[#A45C43]">
              Lugares
            </a>

            <a href="#eventos" className="hover:text-[#A45C43]">
              Eventos
            </a>

            <a href="#rutas" className="hover:text-[#A45C43]">
              Rutas
            </a>
          </div>

          <a
            href="#login"
            className="border border-[#30382F] px-5 py-2 text-sm transition hover:bg-[#30382F] hover:text-[#F2EFE6]"
          >
            Iniciar sesión
          </a>
        </nav>
      </header>

      {/* Presentación */}
      <main>
        <section
          id="inicio"
          className="mx-auto grid max-w-7xl gap-16 px-8 py-24 md:grid-cols-[1.5fr_0.7fr] md:py-32"
        >

          <div>
            <p className="mb-8 text-xs font-semibold uppercase tracking-[0.25em] text-[#A45C43]">
              Una guía para descubrir
            </p>

            <h1 className="max-w-3xl font-serif text-5xl leading-[1.12] tracking-tight md:text-7xl">
              Cada lugar tiene una historia que contar.
            </h1>

            <p className="mt-8 max-w-xl text-base leading-8 text-[#686A60]">
              Conoce espacios culturales, descubre eventos y recorre
              nuevos caminos a través de la historia y la cultura.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-6">
              <a
                href="#lugares"
                className="bg-[#30382F] px-7 py-3 text-sm text-white transition hover:bg-[#A45C43]"
              >
                Explorar lugares →
              </a>

              <a
                href="#rutas"
                className="border-b border-[#A45C43] pb-1 text-sm hover:text-[#A45C43]"
              >
                Descubrir rutas
              </a>
            </div>
          </div>

          {/* Índice lateral */}
          <aside className="flex flex-col justify-center md:pl-10">

            <p className="mb-6 text-xs font-semibold uppercase tracking-[0.2em] text-[#A45C43]">
              Explora GuíaCultural
            </p>

            <a
              href="#lugares"
              className="group border-t border-[#CFC8B9] py-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#A45C43]">01</span>
                <span className="text-lg font-serif transition group-hover:translate-x-2">
                  Lugares culturales →
                </span>
              </div>
            </a>

            <a
              href="#eventos"
              className="group border-t border-[#CFC8B9] py-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#A45C43]">02</span>
                <span className="text-lg font-serif transition group-hover:translate-x-2">
                  Eventos →
                </span>
              </div>
            </a>

            <a
              href="#rutas"
              className="group border-y border-[#CFC8B9] py-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#A45C43]">03</span>
                <span className="text-lg font-serif transition group-hover:translate-x-2">
                  Rutas culturales →
                </span>
              </div>
            </a>

            <p className="mt-8 text-xs leading-6 text-[#858477]">
              Historia, patrimonio y experiencias culturales en un solo lugar.
            </p>

          </aside>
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
  )
}

export default App
