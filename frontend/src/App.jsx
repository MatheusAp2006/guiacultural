
import { useEffect, useState } from "react";
import Rutas from "./pages/Rutas";
import Lugares from "./pages/Lugares";
import Eventos from "./pages/Eventos";
import Login from "./pages/Login";
import Registro from "./pages/Registro";
import Encabezado from "./Encabezado";
import Perfil from "./pages/Perfil";
import Favoritos from "./pages/Favoritos";
import MisResenas from "./pages/MisResenas";
import Usuarios from "./pages/Usuarios";
import CategoriasAdmin from "./pages/CategoriasAdmin";
import SitiosAdmin from "./pages/SitiosAdmin";
import EventosAdmin from "./pages/EventosAdmin";
import RutasAdmin from "./pages/RutasAdmin";

function App() {
  const [pantalla, setPantalla] = useState("inicio");
  const [usuario, setUsuario] = useState(null);
  const [verificandoSesion, setVerificandoSesion] = useState(true);

  useEffect(() => {
    const verificarSesion = async () => {
      const access = localStorage.getItem("access");
      const refresh = localStorage.getItem("refresh");
      const usuarioGuardado = localStorage.getItem("usuario");

      if (!access) {
        setUsuario(null);
        setVerificandoSesion(false);
        return;
      }

      try {
        let token = access;

        let respuesta = await fetch(
          "http://127.0.0.1:8000/api/auth/yo/",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (respuesta.status === 401 && refresh) {
          const renovacion = await fetch(
            "http://127.0.0.1:8000/api/auth/refresh/",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ refresh }),
            }
          );

          if (renovacion.ok) {
            const datosToken = await renovacion.json();
            token = datosToken.access;

            localStorage.setItem("access", token);

            respuesta = await fetch(
              "http://127.0.0.1:8000/api/auth/yo/",
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );
          }
        }

        if (respuesta.ok) {
          const datosUsuario = await respuesta.json();

          setUsuario(datosUsuario);
          localStorage.setItem(
            "usuario",
            JSON.stringify(datosUsuario)
          );
        } else if (respuesta.status === 401) {
          localStorage.removeItem("access");
          localStorage.removeItem("refresh");
          localStorage.removeItem("usuario");
          setUsuario(null);
        } else {
          setUsuario(
            usuarioGuardado ? JSON.parse(usuarioGuardado) : null
          );
        }
      } catch (error) {
        console.error("Error al verificar la sesión:", error);

        setUsuario(
          usuarioGuardado ? JSON.parse(usuarioGuardado) : null
        );
      } finally {
        setVerificandoSesion(false);
      }
    };

    verificarSesion();
  }, []);

  const cerrarSesion = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("usuario");

    setUsuario(null);
    setPantalla("inicio");
  };

  const navegar = (destino) => {
    const pantallasPrivadas = [
      "perfil",
      "favoritos",
      "mis-resenas",
      "categorias",
      "sitios-admin",
      "eventos-admin",
      "rutas-admin",
      "usuarios",
    ];

    if (pantallasPrivadas.includes(destino) && !usuario) {
      setPantalla("login");
      return;
    }

    const pantallasAdmin = [
      "categorias",
      "sitios-admin",
      "eventos-admin",
      "rutas-admin",
      "usuarios",
    ];

    if (pantallasAdmin.includes(destino) && usuario?.rol !== "ADMIN") {
      setPantalla("inicio");
      return;
    }

    setPantalla(destino);
  };

  if (verificandoSesion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2EFE6] text-[#30382F]">
        <p className="text-lg">Verificando sesión...</p>
      </div>
    );
  }

  if (pantalla === "login") {
    return (
      <Login
        volverInicio={() => setPantalla("inicio")}
        irRegistro={() => setPantalla("registro")}
        alIniciarSesion={(datos) => {
          setUsuario(datos);
          setPantalla("inicio");
        }}
      />
    );
  }

  if (pantalla === "registro") {
    return (
      <Registro
        volverInicio={() => setPantalla("inicio")}
        irLogin={() => setPantalla("login")}
        alRegistrarse={() => setPantalla("login")}
      />
    );
  }

  if (pantalla === "lugares") {
    return (
      <Lugares
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />
    );
  }

  if (pantalla === "eventos") {
    return (
      <Eventos
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />
    );
  }

  if (pantalla === "rutas") {
    return (
      <Rutas
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />
    );
  }

  if (pantalla === "perfil") {
    return (
      <Perfil
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
        actualizarUsuario={(datos) => {
          setUsuario(datos);
          localStorage.setItem("usuario", JSON.stringify(datos));
        }}
      />
    );
  }

  if (pantalla === "favoritos") {
    return (
      <Favoritos
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />
    );
  }

  if (pantalla === "mis-resenas") {
    return (
      <MisResenas
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />
    );
  }

  if (pantalla === "categorias") {
    return (
      <CategoriasAdmin
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />
    );
  }

  if (pantalla === "sitios-admin") {
    return (
      <SitiosAdmin
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />
    );
  }

  if (pantalla === "eventos-admin") {
    return (
      <EventosAdmin
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />
    );
  }

  if (pantalla === "rutas-admin") {
    return (
      <RutasAdmin
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />
    );
  }

  if (pantalla === "usuarios") {
    return (
      <Usuarios
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F2EFE6] text-[#30382F]">
      <Encabezado
        pantalla={pantalla}
        usuario={usuario}
        navegar={navegar}
        cerrarSesion={cerrarSesion}
      />

      <main>
        <section
          id="inicio"
          className="mx-auto grid max-w-7xl gap-16 px-8 py-24 md:grid-cols-[1.5fr_0.7fr] md:py-32"
        >
          <div>
            <p className="mb-8 text-base font-semibold uppercase tracking-[0.25em] text-[#A45C43]">
              Una guía para descubrir
            </p>

            <h1 className="max-w-3xl font-serif text-5xl leading-[1.12] tracking-tight md:text-7xl">
              Cada lugar tiene una historia que contar.
            </h1>

            <p className="mt-8 max-w-xl text-lg leading-8 text-[#686A60]">
              Conoce espacios culturales, descubre eventos y recorre
              nuevos caminos a través de la historia y la cultura.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-6">
              <button
                onClick={() => navegar("lugares")}
                className="bg-[#30382F] px-7 py-3 text-base text-white transition hover:bg-[#A45C43]"
              >
                Explorar lugares →
              </button>

              <button
                onClick={() => navegar("rutas")}
                className="border-b border-[#A45C43] pb-1 text-base hover:text-[#A45C43]"
              >
                Descubrir rutas
              </button>
            </div>
          </div>

          <aside className="flex flex-col justify-center md:pl-10">
            <p className="mb-6 text-xs font-semibold uppercase tracking-[0.2em] text-[#A45C43]">
              Explora GuíaCultural
            </p>

            <button
              onClick={() => navegar("lugares")}
              className="group border-t border-[#CFC8B9] py-6 text-left"
            >
              <div className="flex items-center justify-between">
                <span className="text-base text-[#A45C43]">01</span>
                <span className="text-lg font-serif transition group-hover:translate-x-2">
                  Lugares culturales →
                </span>
              </div>
            </button>

            <button
              onClick={() => navegar("eventos")}
              className="group w-full border-t border-[#CFC8B9] py-6 text-right"
            >
              <div className="flex items-center justify-between">
                <span className="text-base text-[#A45C43]">02</span>
                <span className="font-serif text-lg transition group-hover:text-[#A45C43]">
                  Eventos →
                </span>
              </div>
            </button>

            <button
              onClick={() => navegar("rutas")}
              className="group w-full border-y border-[#CFC8B9] py-6 text-right"
            >
              <div className="flex items-center justify-between">
                <span className="text-base text-[#A45C43]">03</span>
                <span className="font-serif text-lg transition group-hover:text-[#A45C43]">
                  Rutas culturales →
                </span>
              </div>
            </button>

            <p className="mt-8 text-sm leading-6 text-[#858477]">
              Historia, patrimonio y experiencias culturales en un solo lugar.
            </p>
          </aside>
        </section>

        <section className="border-t border-[#D8D2C5]">
          <div className="mx-auto max-w-7xl px-8 py-20">
            <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="mb-4 text-sm font-semibold uppercase tracking-[0.25em] text-[#A45C43]">
                  Descubre algo nuevo
                </p>

                <h2 className="font-serif text-4xl md:text-5xl">
                  Explora la cultura
                </h2>

                <button
                  onClick={() => navegar("rutas")}
                  className="mt-6 border-b border-[#A45C43] pb-1 text-base"
                >
                  Ver rutas →
                </button>
              </div>

              <p className="max-w-md text-base leading-7 text-[#686A60]">
                Encuentra espacios para conocer, actividades para disfrutar
                y recorridos para descubrir nuevas historias.
              </p>
            </div>

            <div className="grid gap-10 md:grid-cols-3">
              <article className="border-t-2 border-[#30382F] pt-5">
                <span className="text-xs text-[#A45C43]">01 / ESPACIOS</span>

                <h3 className="mt-5 font-serif text-2xl">
                  Lugares culturales
                </h3>

                <p className="mt-3 text-base leading-7 text-[#686A60]">
                  Conoce museos, monumentos, bibliotecas y otros espacios
                  que conservan nuestra historia.
                </p>

                <button
                  onClick={() => navegar("lugares")}
                  className="mt-6 border-b border-[#A45C43] pb-1 text-base"
                >
                  Ver lugares →
                </button>
              </article>

              <article className="border-t-2 border-[#30382F] pt-5">
                <span className="text-xs text-[#A45C43]">02 / ACTIVIDADES</span>

                <h3 className="mt-5 font-serif text-2xl">
                  Eventos culturales
                </h3>

                <p className="mt-3 text-base leading-7 text-[#686A60]">
                  Descubre actividades, exposiciones y encuentros
                  culturales que puedes visitar.
                </p>

                <button
                  onClick={() => navegar("eventos")}
                  className="mt-6 border-b border-[#A45C43] pb-1 text-base"
                >
                  Ver eventos →
                </button>
              </article>

              <article className="border-t-2 border-[#30382F] pt-5">
                <span className="text-xs text-[#A45C43]">03 / RECORRIDOS</span>

                <h3 className="mt-5 font-serif text-2xl">
                  Rutas culturales
                </h3>

                <p className="mt-3 text-base leading-7 text-[#686A60]">
                  Recorre diferentes lugares mediante itinerarios
                  que conectan historia y patrimonio.
                </p>

                <button
                  onClick={() => navegar("rutas")}
                  className="mt-6 border-b border-[#A45C43] pb-1 text-base"
                >
                  Ver rutas →
                </button>
              </article>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#D8D2C5]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-8 py-6 text-xs text-[#858477] md:flex-row">
          <span>GUÍA CULTURAL</span>
          <span>Descubre. Explora. Conoce.</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
