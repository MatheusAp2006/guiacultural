from rest_framework.routers import DefaultRouter

from apps.resenas.views import ResenaViewSet

router = DefaultRouter()
router.register("", ResenaViewSet, basename="resena")

urlpatterns = router.urls
