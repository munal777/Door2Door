from rest_framework.permissions import BasePermission

from accounts.models.provider import CourierStaff

class IsCourierAdmin(BasePermission):
    """
    Permission check for courier provider admin users.
    Only courier provider admins have access to certain endpoints.
    """
    
    def has_permission(self, request, view):
        """
        Check if user is authenticated and is a provider admin.
        """
        if not request.user or not request.user.is_authenticated:
            return False
        
        # Check if user has a courier staff profile with admin role
        try:
            
            courier_staff = CourierStaff.objects.filter(
                user=request.user,
                role='admin'
            ).first()
            
            return courier_staff is not None
        except Exception:
            return False
    
    message = 'You must be a courier admin to perform this action.'
