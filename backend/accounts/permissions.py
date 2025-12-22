from rest_framework import permissions
from accounts.models import User

class IsSystemAdmin(permissions.BasePermission):
    """Custom permission for System Admin only"""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and 
            request.user.user_type in [User.UserType.SYSTEM_ADMIN, User.UserType.SYSTEM_SUPER_ADMIN]
        )
