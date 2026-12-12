
import { useState } from "react";

function Login({ volverInicio, irRegistro, alIniciarSesion }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const iniciarSesion = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);

    try {
      const respuesta = await fetch("http://127.0.0.1:8000/api/auth/login/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setError("Usuario o contraseña incorrectos.");
        return;
      }

      localStorage.setItem("access", datos.access);
      localStorage.setItem("refresh", datos.refresh);
      localStorage.setItem("usuario", JSON.stringify(datos.usuario));

      alIniciarSesion(datos.usuario);
    } catch (error) {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F2EFE6] px-6 py-12 text-[#30382F]">
      <section className="w-full max-w-md">
        <button
          onClick={volverInicio}
          className="mb-10 text-sm text-[#A45C43] hover:underline"
        >
          ← Volver al inicio
        </button>

        <p className="mb-4 text-normal font-semibold uppercase tracking-[0.2em] text-[#A45C43]">
          GUÍACULTURAL
        </p>

        <h1 className="font-serif text-5xl">
          Bienvenido de nuevo.
        </h1>

        <p className="mt-4 text-base leading-7 text-[#686A60]">
          Inicia sesión para continuar explorando la cultura.
        </p>

        <form onSubmit={iniciarSesion} className="mt-10 space-y-6">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Nombre de usuario
            </label>

            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3 outline-none focus:border-[#A45C43]"
              placeholder="Tu usuario"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Contraseña
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border border-[#CFC8B9] bg-transparent px-4 py-3 outline-none focus:border-[#A45C43]"
              placeholder="Tu contraseña"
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
            {cargando ? "Iniciando sesión..." : "Iniciar sesión"}
          </button>
        </form>

        <p className="mt-8 text-sm text-[#686A60]">
          ¿Todavía no tienes una cuenta?{" "}
          <button
            onClick={irRegistro}
            className="font-semibold text-[#A45C43] hover:underline"
          >
            Regístrate
          </button>
        </p>
      </section>
    </main>
  );
}

export default Login;
