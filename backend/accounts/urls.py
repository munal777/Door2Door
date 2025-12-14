from django.urls import path, include

urlpatterns = [
    # Courier Provider URLs
    path('providers/', include('accounts.urls.providers')),
]
