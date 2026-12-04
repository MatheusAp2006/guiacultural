from rest_framework.routers import DefaultRouter
from apps.eventos.views import EventoCulturalViewSet

router = DefaultRouter()
router.register("", EventoCulturalViewSet, basename="evento")

urlpatterns = router.urls