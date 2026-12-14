from rest_framework.views import exception_handler

# Mensaje general según el código HTTP, para cuando el error no trae uno propio.
MENSAJES_POR_CODIGO = {
    400: "Los datos enviados no son válidos.",
    401: "No has iniciado sesión o tu sesión expiró.",
    403: "No tienes permisos para realizar esta acción.",
    404: "El recurso solicitado no existe.",
    405: "Este método no está permitido en este recurso.",
}


def manejador_de_errores(exc, context):
    """
    Envuelve el manejador de DRF y normaliza su respuesta.

    DRF ya decide el código HTTP correcto (400, 401, 403...). Nosotros no
    cambiamos esa decisión: solo le damos la misma forma al contenido.
    """
    respuesta = exception_handler(exc, context)

    # None significa que DRF no reconoce el error, por ejemplo un fallo de
    # programación. Lo dejamos pasar para que Django lo muestre completo
    # durante el desarrollo, en lugar de esconderlo.
    if respuesta is None:
        return None

    codigo = respuesta.status_code
    datos = respuesta.data

    if isinstance(datos, dict) and "detail" in datos:
        # Error general: credenciales, permisos, token, método no permitido.
        mensaje = str(datos["detail"])
        # Se conservan las claves extra, como "code" en los errores de token.
        errores = {clave: valor for clave, valor in datos.items() if clave != "detail"}
    elif isinstance(datos, dict):
        # Errores de validación por campo: {"password": ["Este campo es requerido."]}
        mensaje = MENSAJES_POR_CODIGO.get(codigo, "Error en la petición.")
        errores = datos
    else:
        # Una lista de errores que no pertenecen a ningún campo.
        mensaje = MENSAJES_POR_CODIGO.get(codigo, "Error en la petición.")
        errores = {"non_field_errors": datos}

    respuesta.data = {
        "exito": False,
        "codigo": codigo,
        "mensaje": mensaje,
        "errores": errores,
    }
    return respuesta