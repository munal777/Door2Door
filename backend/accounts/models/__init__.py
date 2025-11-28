"""
Accounts Models
===============

This module contains all models related to user accounts, authentication,
and registration for the Door2Door courier SaaS platform.

Models:
-------
- User: Base authentication model for all user types
- DocumentVerification: Generic document verification for compliance
- CourierProvider: Courier company (SaaS client) model
- CourierStaff: Staff members of courier companies
- Rider: Delivery personnel under courier companies
- Address: Saved addresses for users (primarily consumers)

User Types:
-----------
- Consumer: Regular app users requesting deliveries
- Courier Company Admin: Primary admin of courier company
- Courier Operations Staff: Limited-access operations staff
- Rider: Delivery personnel
- System Admin: Platform administrator
"""

from .user import User
from .managers import UserManager
from .document import DocumentVerification
from .provider import CourierProvider, CourierStaff
from .rider import Rider
from .consumer import Address

__all__ = [
    # Core User Model
    'User',
    'UserManager',
    
    # Document Verification
    'DocumentVerification',
    
    # Courier Company & Staff
    'CourierProvider',
    'CourierStaff',
    
    # Rider
    'Rider',
    
    # Consumer
    'Address',
]