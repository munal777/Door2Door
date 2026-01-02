"""
Custom middleware for Door2Door project.
"""
from django.utils.functional import SimpleLazyObject


def get_courier_company(request):
    """
    Get the courier company associated with the authenticated user.
    """
    if not hasattr(request, 'user') or not request.user.is_authenticated:
        return None
    
    user = request.user
    
    # Check if user is courier staff
    if user.user_type == 'courier_staff' and hasattr(user, 'courier_staff_profile'):
        return user.courier_staff_profile.company
    
    # Check if user is a rider
    if user.user_type == 'rider' and hasattr(user, 'rider_profile'):
        return user.rider_profile.company
    
    return None


class CourierCompanyMiddleware:
    """
    Middleware to attach courier company to request object.
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # Use SimpleLazyObject to defer the query until actually needed
        request.courier = SimpleLazyObject(lambda: get_courier_company(request))
        
        response = self.get_response(request)
        return response
