from rest_framework.routers import DefaultRouter
from apps.categorias.views import CategoriaViewSet

router = DefaultRouter()
router.register("", CategoriaViewSet, basename="categoria")

urlpatterns = router.urls