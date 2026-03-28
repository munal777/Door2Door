from rest_framework import serializers

from myproject.utils import format_datetime
from .models import Invoice


class InvoiceListSerializer(serializers.ModelSerializer):
    created_at = serializers.SerializerMethodField()

    class Meta:
        model = Invoice
        fields = [
            'invoice_number',
            'status',
            'order',
            'currency',
            'total_amount',
            'issue_date',
            'created_at',
        ]

    def get_created_at(self, obj):
        return format_datetime(obj.created_at)


class InvoiceDetailSerializer(serializers.ModelSerializer):
    courier_provider_name = serializers.CharField(source='courier_provider.name', read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    created_at = serializers.SerializerMethodField()
    updated_at = serializers.SerializerMethodField()

    class Meta:
        model = Invoice
        fields = [
            'invoice_number',
            'status',
            'courier_provider_name',
            'order_number',
            'currency',
            'total_amount',
            'issue_date',
            'created_at',
            'updated_at',
        ]

    def get_created_at(self, obj):
        return format_datetime(obj.created_at)

    def get_updated_at(self, obj):
        return format_datetime(obj.updated_at)
