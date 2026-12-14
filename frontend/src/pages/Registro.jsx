
import { useState } from "react";

function Registro({ volverInicio, irLogin, alRegistrarse }) {
  const [formulario, setFormulario] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    password: "",
    password2: "",
  });

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const actualizarCampo = (e) => {
    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value,
    });
  };

  const registrarUsuario = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);

    try {
      const respuesta = await fetch(
        "http://127.0.0.1:8000/api/auth/registro/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formulario),
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        const mensajes = Object.values(datos).flat();
        setError(mensajes.join(" "));
        return;
      }

      alRegistrarse();
    } catch (error) {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F2EFE6] px-6 py-12 text-[#30382F]">
      <section className="w-full max-w-lg">
        <button
          onClick={volverInicio}
          className="mb-10 text-sm text-[#A45C43] hover:underline"
        >
          ← Volver al inicio
        </button>

        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[#A45C43]">
          GUÍACULTURAL
        </p>

        <h1 className="font-serif text-5xl">
          Crea tu cuenta.
        </h1>

        <p className="mt-4 text-base leading-7 text-[#686A60]">
          Regístrate para descubrir y disfrutar nuevas experiencias culturales.
        </p>

        <form onSubmit={registrarUsuario} className="mt-10 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Nombre</label>
              <input
                name="first_name"
                value={formulario.first_name}
                onChange={actualizarCampo}
                required
                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3 outline-none focus:border-[#A45C43]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Apellido</label>
              <input
                name="last_name"
                value={formulario.last_name}
                onChange={actualizarCampo}
                required
                className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3 outline-none focus:border-[#A45C43]"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Nombre de usuario</label>
            <input
              name="username"
              value={formulario.username}
              onChange={actualizarCampo}
              required
              className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3 outline-none focus:border-[#A45C43]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Correo electrónico</label>
            <input
              type="email"
              name="email"
              value={formulario.email}
              onChange={actualizarCampo}
              required
              className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3 outline-none focus:border-[#A45C43]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Contraseña</label>
            <input
              type="password"
              name="password"
              value={formulario.password}
              onChange={actualizarCampo}
              required
              className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3 outline-none focus:border-[#A45C43]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Confirmar contraseña</label>
            <input
              type="password"
              name="password2"
              value={formulario.password2}
              onChange={actualizarCampo}
              required
              className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3 outline-none focus:border-[#A45C43]"
            />
          </div>

          {error && (
            <p className="text-sm text-red-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-[#30382F] px-6 py-3 text-white transition hover:bg-[#A45C43] disabled:opacity-60"
          >
            {cargando ? "Creando cuenta..." : "Crear cuenta"}
          </button>
        </form>

        <p className="mt-8 text-sm text-[#686A60]">
          ¿Ya tienes una cuenta?{" "}
          <button
            onClick={irLogin}
            className="font-semibold text-[#A45C43] hover:underline"
          >
            Inicia sesión
          </button>
        </p>
      </section>
    </main>
  );
}

export default Registro;
