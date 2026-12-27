from django.urls import path
from api.views import results

urlpatterns = [path("api/results", results)]
