from rest_framework.routers import DefaultRouter

from apps.rutas.views import RutaViewSet

router = DefaultRouter()
router.register("", RutaViewSet, basename="ruta")

urlpatterns = router.urls
