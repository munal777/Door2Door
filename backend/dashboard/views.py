from rest_framework.views import APIView
from rest_framework import permissions, status
from django.db.models import Count, Sum, Q, Avg, F, Case, When, Value, DecimalField
from django.db.models.functions import TruncDate, TruncMonth, TruncWeek
from django.utils import timezone
from datetime import timedelta, datetime

from orders.models import Order, TransportBucket, BucketOrder, OrderTracking
from myproject.utils import api_response
from myproject.permissions import IsCourierStaff


class DashboardOverviewStatsAPIView(APIView):
    """
    Get overall dashboard statistics for courier CRM
    Includes order counts, revenue, delivery performance, etc.
    """
    permission_classes = [permissions.IsAuthenticated, IsCourierStaff]

    def get(self, request):
        courier_provider = request.courier
        
        # Get time filters
        today = timezone.now().date()
        week_ago = today - timedelta(days=7)
        month_ago = today - timedelta(days=30)
        
        # Base queryset
        all_orders = Order.objects.filter(courier_provider=courier_provider)
        
        # Order statistics
        total_orders = all_orders.count()
        today_orders = all_orders.filter(created_at__date=today).count()
        week_orders = all_orders.filter(created_at__date__gte=week_ago).count()
        month_orders = all_orders.filter(created_at__date__gte=month_ago).count()
        
        # Status breakdown
        status_breakdown = {
            'pending': all_orders.filter(status=Order.OrderStatus.PENDING).count(),
            'confirmed': all_orders.filter(status=Order.OrderStatus.CONFIRMED).count(),
            'pickup_assigned': all_orders.filter(status=Order.OrderStatus.PICKUP_ASSIGNED).count(),
            'picked_up': all_orders.filter(status=Order.OrderStatus.PICKED_UP).count(),
            'in_transit': all_orders.filter(status=Order.OrderStatus.IN_TRANSIT).count(),
            'out_for_delivery': all_orders.filter(status=Order.OrderStatus.OUT_FOR_DELIVERY).count(),
            'delivered': all_orders.filter(status=Order.OrderStatus.DELIVERED).count(),
            'cancelled': all_orders.filter(status=Order.OrderStatus.CANCELLED).count(),
            'returned': all_orders.filter(status=Order.OrderStatus.RETURNED).count(),
        }
        
        # Revenue statistics
        total_revenue = all_orders.aggregate(
            total=Sum('total_price')
        )['total'] or 0
        
        today_revenue = all_orders.filter(created_at__date=today).aggregate(
            total=Sum('total_price')
        )['total'] or 0
        
        week_revenue = all_orders.filter(created_at__date__gte=week_ago).aggregate(
            total=Sum('total_price')
        )['total'] or 0
        
        month_revenue = all_orders.filter(created_at__date__gte=month_ago).aggregate(
            total=Sum('total_price')
        )['total'] or 0
        
        # Payment statistics
        payment_stats = {
            'total_paid': all_orders.filter(payment_status=Order.PaymentStatus.PAID).count(),
            'total_pending': all_orders.filter(payment_status=Order.PaymentStatus.PENDING).count(),
            'cod_orders': all_orders.filter(payment_method=Order.PaymentMethod.COD).count(),
            'esewa_orders': all_orders.filter(payment_method=Order.PaymentMethod.ESEWA).count(),
        }
        
        # Delivery performance
        delivered_orders = all_orders.filter(status=Order.OrderStatus.DELIVERED)
        total_delivered = delivered_orders.count()
        
        # Active transport buckets
        active_buckets = TransportBucket.objects.filter(
            courier_provider=courier_provider,
            closed_at__isnull=True
        ).count()
        
        # Service type breakdown
        service_breakdown = {
            'standard': all_orders.filter(service_type=Order.ServiceType.STANDARD).count(),
            'express': all_orders.filter(service_type=Order.ServiceType.EXPRESS).count(),
        }
        
        # Package type breakdown
        package_breakdown = {
            'document': all_orders.filter(package_type=Order.PackageType.DOCUMENT).count(),
            'package': all_orders.filter(package_type=Order.PackageType.PACKAGE).count(),
        }
        
        # Order type breakdown
        order_type_breakdown = {
            'manual': all_orders.filter(order_type=Order.OrderType.MANUAL).count(),
            'online': all_orders.filter(order_type=Order.OrderType.ONLINE).count(),
        }
        
        stats = {
            'orders': {
                'total': total_orders,
                'today': today_orders,
                'this_week': week_orders,
                'this_month': month_orders,
                'status_breakdown': status_breakdown,
                'service_breakdown': service_breakdown,
                'package_breakdown': package_breakdown,
                'order_type_breakdown': order_type_breakdown,
            },
            'revenue': {
                'total': float(total_revenue),
                'today': float(today_revenue),
                'this_week': float(week_revenue),
                'this_month': float(month_revenue),
            },
            'payment': payment_stats,
            'delivery': {
                'total_delivered': total_delivered,
                'delivery_rate': round((total_delivered / total_orders * 100), 2) if total_orders > 0 else 0,
            },
            'transport': {
                'active_buckets': active_buckets,
            }
        }
        
        return api_response(
            result=stats,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class OrderTrendsAPIView(APIView):
    """
    Get order trends over time (daily, weekly, monthly)
    """
    permission_classes = [permissions.IsAuthenticated, IsCourierStaff]

    def get(self, request):
        courier_provider = request.courier
        period = request.query_params.get('period', 'daily')  # daily, weekly, monthly
        days = int(request.query_params.get('days', 30))
        
        start_date = timezone.now().date() - timedelta(days=days)
        orders = Order.objects.filter(
            courier_provider=courier_provider,
            created_at__date__gte=start_date
        )
        
        if period == 'daily':
            trends = orders.annotate(
                date=TruncDate('created_at')
            ).values('date').annotate(
                count=Count('id'),
                revenue=Sum('total_price'),
                delivered=Count('id', filter=Q(status=Order.OrderStatus.DELIVERED))
            ).order_by('date')
        elif period == 'weekly':
            trends = orders.annotate(
                week=TruncWeek('created_at')
            ).values('week').annotate(
                count=Count('id'),
                revenue=Sum('total_price'),
                delivered=Count('id', filter=Q(status=Order.OrderStatus.DELIVERED))
            ).order_by('week')
        elif period == 'monthly':
            trends = orders.annotate(
                month=TruncMonth('created_at')
            ).values('month').annotate(
                count=Count('id'),
                revenue=Sum('total_price'),
                delivered=Count('id', filter=Q(status=Order.OrderStatus.DELIVERED))
            ).order_by('month')
        else:
            return api_response(
                is_success=False,
                error_message="Invalid period. Use 'daily', 'weekly', or 'monthly'.",
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        # Convert to list and format
        trend_data = []
        for item in trends:
            trend_data.append({
                'period': item.get('date') or item.get('week') or item.get('month'),
                'orders': item['count'],
                'revenue': float(item['revenue'] or 0),
                'delivered': item['delivered']
            })
        
        return api_response(
            result={
                'period': period,
                'days': days,
                'trends': trend_data
            },
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class TopRoutesAPIView(APIView):
    """
    Get most popular shipping routes (sender city to receiver city)
    """
    permission_classes = [permissions.IsAuthenticated, IsCourierStaff]

    def get(self, request):
        courier_provider = request.courier
        limit = int(request.query_params.get('limit', 10))
        
        routes = Order.objects.filter(
            courier_provider=courier_provider
        ).values(
            'sender_city', 'receiver_city'
        ).annotate(
            order_count=Count('id'),
            total_revenue=Sum('total_price')
        ).order_by('-order_count')[:limit]
        
        route_data = []
        for route in routes:
            route_data.append({
                'from_city': route['sender_city'],
                'to_city': route['receiver_city'],
                'order_count': route['order_count'],
                'total_revenue': float(route['total_revenue'] or 0)
            })
        
        return api_response(
            result={
                'routes': route_data,
                'total_routes': len(route_data)
            },
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class DeliveryPerformanceAPIView(APIView):
    """
    Get delivery performance metrics
    """
    permission_classes = [permissions.IsAuthenticated, IsCourierStaff]

    def get(self, request):
        courier_provider = request.courier
        days = int(request.query_params.get('days', 30))
        
        start_date = timezone.now().date() - timedelta(days=days)
        
        # Get delivered orders in the period
        delivered_orders = Order.objects.filter(
            courier_provider=courier_provider,
            status=Order.OrderStatus.DELIVERED,
            delivered_at__date__gte=start_date
        )
        
        # Calculate on-time deliveries (within estimated hours)
        on_time_orders = []
        late_orders = []
        
        for order in delivered_orders:
            if order.created_at and order.delivered_at:
                delivery_time = order.delivered_at - order.created_at
                estimated_time = timedelta(hours=order.estimated_delivery_hours)
                
                if delivery_time <= estimated_time:
                    on_time_orders.append(order.id)
                else:
                    late_orders.append(order.id)
        
        total_delivered = delivered_orders.count()
        on_time_count = len(on_time_orders)
        late_count = len(late_orders)
        
        # Status distribution for active orders
        active_orders = Order.objects.filter(
            courier_provider=courier_provider,
        ).exclude(
            status__in=[Order.OrderStatus.DELIVERED, Order.OrderStatus.CANCELLED, Order.OrderStatus.RETURNED]
        )
        
        status_distribution = active_orders.values('status').annotate(
            count=Count('id')
        )
        
        performance_data = {
            'delivery_performance': {
                'total_delivered': total_delivered,
                'on_time_deliveries': on_time_count,
                'late_deliveries': late_count,
                'on_time_percentage': round((on_time_count / total_delivered * 100), 2) if total_delivered > 0 else 0,
            },
            'active_orders': {
                'total': active_orders.count(),
                'by_status': [
                    {
                        'status': item['status'],
                        'count': item['count']
                    }
                    for item in status_distribution
                ]
            }
        }
        
        return api_response(
            result=performance_data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class TransportBucketStatsAPIView(APIView):
    """
    Get transport bucket statistics and shipping data
    """
    permission_classes = [permissions.IsAuthenticated, IsCourierStaff]

    def get(self, request):
        courier_provider = request.courier
        
        # All buckets
        all_buckets = TransportBucket.objects.filter(courier_provider=courier_provider)
        
        # Active buckets (not closed)
        active_buckets = all_buckets.filter(closed_at__isnull=True)
        
        # Closed buckets
        closed_buckets = all_buckets.filter(closed_at__isnull=False)
        
        # Get bucket details with order counts
        active_bucket_details = []
        for bucket in active_buckets:
            order_count = BucketOrder.objects.filter(bucket=bucket).count()
            active_bucket_details.append({
                'bucket_number': bucket.bucket_number,
                'origin_city': bucket.origin_city,
                'order_count': order_count,
                'created_at': bucket.created_at,
            })
        
        # Total orders in transit (in buckets)
        total_orders_in_buckets = BucketOrder.objects.filter(
            bucket__courier_provider=courier_provider,
            bucket__closed_at__isnull=True
        ).count()
        
        bucket_stats = {
            'total_buckets': all_buckets.count(),
            'active_buckets': active_buckets.count(),
            'closed_buckets': closed_buckets.count(),
            'active_bucket_details': active_bucket_details,
            'orders_in_transit': total_orders_in_buckets,
        }
        
        return api_response(
            result=bucket_stats,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class RevenueAnalyticsAPIView(APIView):
    """
    Detailed revenue analytics by various dimensions
    """
    permission_classes = [permissions.IsAuthenticated, IsCourierStaff]

    def get(self, request):
        courier_provider = request.courier
        days = int(request.query_params.get('days', 30))
        
        start_date = timezone.now().date() - timedelta(days=days)
        orders = Order.objects.filter(
            courier_provider=courier_provider,
            created_at__date__gte=start_date
        )
        
        # Revenue by service type
        revenue_by_service = orders.values('service_type').annotate(
            total_revenue=Sum('total_price'),
            order_count=Count('id')
        )
        
        # Revenue by package type
        revenue_by_package = orders.values('package_type').annotate(
            total_revenue=Sum('total_price'),
            order_count=Count('id')
        )
        
        # Revenue by payment method
        revenue_by_payment = orders.values('payment_method').annotate(
            total_revenue=Sum('total_price'),
            order_count=Count('id')
        )
        
        # Revenue by order type
        revenue_by_order_type = orders.values('order_type').annotate(
            total_revenue=Sum('total_price'),
            order_count=Count('id')
        )
        
        # Top cities by revenue (sender)
        top_sender_cities = orders.values('sender_city').annotate(
            total_revenue=Sum('total_price'),
            order_count=Count('id')
        ).order_by('-total_revenue')[:10]
        
        # Top cities by revenue (receiver)
        top_receiver_cities = orders.values('receiver_city').annotate(
            total_revenue=Sum('total_price'),
            order_count=Count('id')
        ).order_by('-total_revenue')[:10]
        
        analytics = {
            'by_service_type': [
                {
                    'service_type': item['service_type'],
                    'revenue': float(item['total_revenue'] or 0),
                    'orders': item['order_count']
                }
                for item in revenue_by_service
            ],
            'by_package_type': [
                {
                    'package_type': item['package_type'],
                    'revenue': float(item['total_revenue'] or 0),
                    'orders': item['order_count']
                }
                for item in revenue_by_package
            ],
            'by_payment_method': [
                {
                    'payment_method': item['payment_method'],
                    'revenue': float(item['total_revenue'] or 0),
                    'orders': item['order_count']
                }
                for item in revenue_by_payment
            ],
            'by_order_type': [
                {
                    'order_type': item['order_type'],
                    'revenue': float(item['total_revenue'] or 0),
                    'orders': item['order_count']
                }
                for item in revenue_by_order_type
            ],
            'top_sender_cities': [
                {
                    'city': item['sender_city'],
                    'revenue': float(item['total_revenue'] or 0),
                    'orders': item['order_count']
                }
                for item in top_sender_cities
            ],
            'top_receiver_cities': [
                {
                    'city': item['receiver_city'],
                    'revenue': float(item['total_revenue'] or 0),
                    'orders': item['order_count']
                }
                for item in top_receiver_cities
            ],
        }
        
        return api_response(
            result=analytics,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class RecentActivityAPIView(APIView):
    """
    Get recent order activities and updates
    """
    permission_classes = [permissions.IsAuthenticated, IsCourierStaff]

    def get(self, request):
        courier_provider = request.courier
        limit = int(request.query_params.get('limit', 20))
        
        # Recent orders
        recent_orders = Order.objects.filter(
            courier_provider=courier_provider
        ).order_by('-created_at')[:limit]
        
        recent_order_data = [
            {
                'order_number': order.order_number,
                'status': order.status,
                'sender_city': order.sender_city,
                'receiver_city': order.receiver_city,
                'total_price': float(order.total_price),
                'created_at': order.created_at,
            }
            for order in recent_orders
        ]
        
        # Recent order tracking updates
        recent_tracking = OrderTracking.objects.filter(
            order__courier_provider=courier_provider
        ).select_related('order').order_by('-created_at')[:limit]
        
        recent_tracking_data = [
            {
                'order_number': tracking.order.order_number,
                'status': tracking.status,
                'location_city': tracking.location_city,
                'remarks': tracking.remarks,
                'created_at': tracking.created_at,
            }
            for tracking in recent_tracking
        ]
        
        activity_data = {
            'recent_orders': recent_order_data,
            'recent_tracking_updates': recent_tracking_data,
        }
        
        return api_response(
            result=activity_data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )
