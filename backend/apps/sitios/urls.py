from rest_framework.routers import DefaultRouter
from apps.sitios.views import SitioCulturalViewSet

router = DefaultRouter()
router.register("", SitioCulturalViewSet, basename="sitio")

urlpatterns = router.urls