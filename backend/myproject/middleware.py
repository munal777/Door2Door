"""
Custom middleware for Door2Door project.
"""
from django.utils.functional import SimpleLazyObject


def get_courier_company(request):
    """
    Get the courier company associated with the authenticated user.
    
    Returns:
        - CourierProvider object if user is courier_staff or rider
        - None if user is not associated with any courier company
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
    
    Adds `request.courier` attribute which contains:
    - The CourierProvider object if user is courier_staff or rider
    - None if user is not associated with any courier company
    
    This allows views to easily access the courier company without
    repetitive queries: `request.courier` instead of manual lookups.
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # Use SimpleLazyObject to defer the query until actually needed
        request.courier = SimpleLazyObject(lambda: get_courier_company(request))
        
        response = self.get_response(request)
        return response
