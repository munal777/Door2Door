from django.contrib import admin
from accounts.models.user import User
from accounts.models.provider import CourierProvider
from accounts.models.consumer import Consumer
from accounts.models.rider import Rider
from accounts.models.document import DocumentVerification


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ['email', 'first_name', 'last_name', 'user_type', 'is_active', 'is_verified']
    list_filter = ['user_type', 'is_active', 'is_verified']
    search_fields = ['email', 'first_name', 'last_name']
    ordering = ['-date_joined']


@admin.register(CourierProvider)
class CourierProviderAdmin(admin.ModelAdmin):
    list_display = ['name', 'company_email', 'registration_number', 'operational_status', 'is_verified', 'created_at']
    list_filter = ['operational_status', 'is_active', 'created_at']
    search_fields = ['name', 'company_email', 'registration_number']
    ordering = ['-created_at']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Company Information', {
            'fields': ('name', 'company_email', 'company_phone')
        }),
        ('Legal Details', {
            'fields': ('registration_number', 'pan_vat_number')
        }),
        ('Address', {
            'fields': ('address_line', 'city', 'state', 'postal_code', 'country')
        }),
        ('Status', {
            'fields': ('operational_status', 'is_active')
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(DocumentVerification)
class DocumentVerificationAdmin(admin.ModelAdmin):
    list_display = ['document_type', 'content_object', 'status', 'verified_by', 'uploaded_at']
    list_filter = ['document_type', 'status', 'uploaded_at']
    search_fields = ['document_number']
    readonly_fields = ['uploaded_at', 'verified_at']
    
    fieldsets = (
        ('Document Information', {
            'fields': ('document_type', 'document_number', 'uploaded_file')
        }),
        ('Related Entity', {
            'fields': ('content_type', 'object_id')
        }),
        ('Verification', {
            'fields': ('status', 'verified_by', 'verified_at', 'rejection_reason')
        }),
        ('Metadata', {
            'fields': ('uploaded_at',),
            'classes': ('collapse',)
        }),
    )


@admin.register(Consumer)
class ConsumerAdmin(admin.ModelAdmin):
    list_display = ['user', 'delivery_address', 'created_at']
    search_fields = ['user__email', 'delivery_address']
    ordering = ['-created_at']


@admin.register(Rider)
class RiderAdmin(admin.ModelAdmin):
    list_display = ['user', 'courier_provider', 'vehicle_type', 'is_available', 'created_at']
    list_filter = ['vehicle_type', 'is_available', 'courier_provider']
    search_fields = ['user__email', 'user__first_name', 'user__last_name']
    ordering = ['-created_at']

