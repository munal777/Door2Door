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


class BucketTrackingService:
    """
    Service for recording bucket location tracking events and bulk updating orders
    """
    
    @staticmethod
    @transaction.atomic
    def record_tracking_event(
        bucket: TransportBucket,
        action: str,
        location_city: str,
        updated_by,
        bucket_stop=None
    ) -> Dict:
        """
        Record bucket location tracking event and bulk update all orders inside
        """
        # Create bucket tracking record
        bucket_tracking = BucketTracking.objects.create(
            bucket=bucket,
            action=action,
            location_city=location_city,
            bucket_stop=bucket_stop,
            scanned_by=updated_by,
            notes=""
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
        
        # Bulk update orders and create tracking records
        tracking_records = []
        updated_order_ids = []
        
        if isinstance(orders_to_update, list) and len(orders_to_update) > 0:
            # Handle different update scenarios
            if new_order_status:
                # Simple case: all orders get same status (DEPARTED scenario)
                for bucket_order in orders_to_update:
                    order = bucket_order.order
                    
                    # Check if the latest tracking entry already has the same status and location
                    should_create_tracking = True
                    latest_tracking = order.tracking_history.first()
                    if latest_tracking and latest_tracking.status == new_order_status and latest_tracking.location_city.lower() == location_city.lower():
                        should_create_tracking = False
                    
                    if should_create_tracking:
                        order.status = new_order_status
                        order.save(update_fields=['status'])
                        updated_order_ids.append(order.id)
                        
                        tracking_records.append(
                            OrderTracking(
                                order=order,
                                status=new_order_status,
                                location_city=location_city,
                                remarks=f"Your Order has been {action} from {location_city}"
                            )
                        )
            else:
                # Complex case: different statuses per order (ARRIVED/PARTIAL_UNLOAD)
                for item in orders_to_update:
                    order = item['order']
                    status = item['status']
                    
                    # Check if the latest tracking entry already has the same status and location
                    should_create_tracking = True
                    latest_tracking = order.tracking_history.first()
                    if latest_tracking and latest_tracking.status == status and latest_tracking.location_city.lower() == location_city.lower():
                        should_create_tracking = False
                    
                    if should_create_tracking:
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
                                remarks=remarks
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
        latest_tracking = bucket.tracking_history.first()  # ordered by -created_at
        
        if not latest_tracking:
            return {
                'location_city': bucket.origin_city,
                'action': 'created',
                'timestamp': bucket.created_at
            }
        
        return {
            'location_city': latest_tracking.location_city,
            'action': latest_tracking.action,
            'timestamp': latest_tracking.created_at
        }