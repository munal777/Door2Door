from django.db import transaction
from django.utils import timezone
from typing import Dict, List
from ..models import (
    TransportBucket, 
    BucketTracking, 
    Order, 
    OrderTracking,
    BucketStop
)


class BucketScanService:
    """
    Service for processing bucket scans and bulk updating orders
    """
    
    @staticmethod
    @transaction.atomic
    def process_bucket_scan(
        bucket: TransportBucket,
        action: str,
        location_city: str,
        scanned_by,
        bucket_stop=None,
        notes: str = ""
    ) -> Dict:
        """
        Process bucket QR scan and bulk update all orders inside
        
        Args:
            bucket: TransportBucket instance
            action: One of BucketTracking.ScanAction choices
            location_city: City where scan occurred
            scanned_by: User who scanned the bucket
            bucket_stop: Optional BucketStop instance for multi-stop routes
            notes: Optional notes about this scan
            
        Returns:
            Dict with scan results and orders updated
        """
        # Create bucket tracking record
        bucket_tracking = BucketTracking.objects.create(
            bucket=bucket,
            action=action,
            location_city=location_city,
            bucket_stop=bucket_stop,
            scanned_by=scanned_by,
            notes=notes
        )
        
        # Determine which orders to update based on scan action
        orders_to_update = []
        new_order_status = None
        
        if action == BucketTracking.ScanAction.DEPARTED:
            # Bucket departing from a location - all orders go IN_TRANSIT
            orders_to_update = list(bucket.bucket_orders.all())
            new_order_status = Order.OrderStatus.IN_TRANSIT
            
        elif action == BucketTracking.ScanAction.ARRIVED:
            # Bucket arrived - check if orders have reached their destination
            all_bucket_orders = bucket.bucket_orders.all()
            
            for bucket_order in all_bucket_orders:
                order = bucket_order.order
                
                # If order's receiver city matches arrival location = DESTINATION
                if order.receiver_city.lower() == location_city.lower():
                    orders_to_update.append({
                        'bucket_order': bucket_order,
                        'order': order,
                        'status': Order.OrderStatus.AT_DESTINATION_HUB
                    })
                else:
                    # Still in transit to another city
                    orders_to_update.append({
                        'bucket_order': bucket_order,
                        'order': order,
                        'status': Order.OrderStatus.IN_TRANSIT
                    })
                    
        elif action == BucketTracking.ScanAction.PARTIAL_UNLOAD:
            # Partial unload at a specific stop
            if bucket_stop:
                # Only update orders for this specific stop
                orders_for_stop = bucket_stop.orders_for_this_stop
                
                for bucket_order in orders_for_stop:
                    orders_to_update.append({
                        'bucket_order': bucket_order,
                        'order': bucket_order.order,
                        'status': Order.OrderStatus.AT_DESTINATION_HUB
                    })
                    
                # Update stop arrival timestamp
                bucket_stop.arrived_at = timezone.now()
                bucket_stop.save(update_fields=['arrived_at'])
        
        # Bulk update orders and create tracking records
        tracking_records = []
        updated_order_ids = []
        
        if isinstance(orders_to_update, list) and len(orders_to_update) > 0:
            # Handle different update scenarios
            if new_order_status:
                # Simple case: all orders get same status (DEPARTED scenario)
                for bucket_order in orders_to_update:
                    order = bucket_order.order
                    order.status = new_order_status
                    order.save(update_fields=['status'])
                    updated_order_ids.append(order.id)
                    
                    tracking_records.append(
                        OrderTracking(
                            order=order,
                            status=new_order_status,
                            location_city=location_city,
                            remarks=f"Bucket {bucket.bucket_number} {action} from {location_city}",
                            updated_by=scanned_by
                        )
                    )
            else:
                # Complex case: different statuses per order (ARRIVED/PARTIAL_UNLOAD)
                for item in orders_to_update:
                    order = item['order']
                    status = item['status']
                    
                    order.status = status
                    order.save(update_fields=['status'])
                    updated_order_ids.append(order.id)
                    
                    # Add contextual remarks
                    if status == Order.OrderStatus.AT_DESTINATION_HUB:
                        remarks = f"Arrived at destination hub: {location_city}"
                    else:
                        remarks = f"In transit via {location_city}"
                    
                    tracking_records.append(
                        OrderTracking(
                            order=order,
                            status=status,
                            location_city=location_city,
                            remarks=remarks,
                            updated_by=scanned_by
                        )
                    )
        
        # Bulk create all tracking records
        OrderTracking.objects.bulk_create(tracking_records)
        
        # Update bucket tracking with count
        bucket_tracking.orders_updated_count = len(tracking_records)
        bucket_tracking.save(update_fields=['orders_updated_count'])
        
        return {
            'bucket_tracking_id': bucket_tracking.id,
            'action': action,
            'location_city': location_city,
            'orders_updated': len(tracking_records),
            'order_ids': updated_order_ids,
            'timestamp': bucket_tracking.created_at
        }
    
    @staticmethod
    def get_bucket_current_location(bucket: TransportBucket) -> Dict:
        """
        Get the last known location of a bucket based on tracking history
        """
        latest_scan = bucket.tracking_history.first()  # ordered by -created_at
        
        if not latest_scan:
            return {
                'location_city': bucket.origin_city,
                'action': 'created',
                'timestamp': bucket.created_at
            }
        
        return {
            'location_city': latest_scan.location_city,
            'action': latest_scan.action,
            'timestamp': latest_scan.created_at
        }
    
    @staticmethod
    def get_bucket_route_progress(bucket: TransportBucket) -> List[Dict]:
        """
        Get full route progress for a bucket with all stops
        """
        stops = bucket.stops.all().order_by('stop_order')
        tracking_history = bucket.tracking_history.all()
        
        route_progress = []
        
        for stop in stops:
            # Find tracking events for this stop
            stop_events = tracking_history.filter(bucket_stop=stop)
            
            arrived_event = stop_events.filter(action=BucketTracking.ScanAction.ARRIVED).first()
            departed_event = stop_events.filter(action=BucketTracking.ScanAction.DEPARTED).first()
            
            route_progress.append({
                'stop_order': stop.stop_order,
                'city': stop.city,
                'arrived_at': arrived_event.created_at if arrived_event else None,
                'departed_at': departed_event.created_at if departed_event else None,
                'status': 'completed' if departed_event else ('arrived' if arrived_event else 'pending'),
                'orders_for_stop': stop.orders_for_this_stop.count()
            })
        
        return route_progress
