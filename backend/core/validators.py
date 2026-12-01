from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator

# ---------------------------------------------------------------------------
# Coordenadas - HU02, casos de prueba CP01 y CP02
# ---------------------------------------------------------------------------
# La regex valida el FORMATO: signo menos opcional, de 1 a 3 dígitos enteros
# y, si hay parte decimal, de 1 a 6 decimales.
#   Acepta:   6.2442   -75.5812   90   -180.000000
#   Rechaza:  abc      6,2442     1.1234567   (7 decimales)
REGEX_COORDENADA = r"^-?\d{1,3}(\.\d{1,6})?$"

validar_formato_coordenada = RegexValidator(
    regex=REGEX_COORDENADA,
    message="Debe ser un número decimal, por ejemplo 6.244200 o -75.581200.",
    code="coordenada_invalida",
)

# El RANGO se valida con validadores numéricos, no con la regex.
VALIDADORES_LATITUD = [
    validar_formato_coordenada,
    MinValueValidator(-90, message="La latitud no puede ser menor que -90."),
    MaxValueValidator(90, message="La latitud no puede ser mayor que 90."),
]

VALIDADORES_LONGITUD = [
    validar_formato_coordenada,
    MinValueValidator(-180, message="La longitud no puede ser menor que -180."),
    MaxValueValidator(180, message="La longitud no puede ser mayor que 180."),
]

# ---------------------------------------------------------------------------
# URL - HU02, caso de prueba CP03
# "La URL debe iniciar con http:// o https:// y tener dominio válido"
# ---------------------------------------------------------------------------
REGEX_URL = (
    r"^https?://"                         # obligatorio: http:// o https://
    r"([A-Za-z0-9](-?[A-Za-z0-9])*\.)+"   # uno o más niveles: www.  museo.  gov.
    r"[A-Za-z]{2,}"                       # dominio final de 2+ letras: co, com, org
    r"(:\d{1,5})?"                        # puerto opcional, por ejemplo :8080
    r"(/\S*)?$"                           # ruta opcional, sin espacios
)

validar_url = RegexValidator(
    regex=REGEX_URL,
    message="La URL debe iniciar con http:// o https:// e incluir un dominio válido.",
    code="url_invalida",
)

# ---------------------------------------------------------------------------
# Nombres - categorías, sitios, eventos y rutas
# ---------------------------------------------------------------------------
# \w en Python 3 incluye letras con tilde y la ñ, así que no hace falta
# listarlas. Se permiten espacios y los signos . , - ' & ( )
# Mínimo 3 caracteres.
REGEX_NOMBRE = r"^[\w\s.,\-'&()]{3,}$"

validar_nombre = RegexValidator(
    regex=REGEX_NOMBRE,
    message="El nombre debe tener al menos 3 caracteres: letras, números, espacios y . , - ' & ( )",
    code="nombre_invalido",
)