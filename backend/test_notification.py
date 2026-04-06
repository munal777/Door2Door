"""
Test notification sending script
Run: python manage.py shell < test_notification.py

This script allows you to manually test sending a push notification

"""
import sys
from notifications.services import PushNotificationService
from notifications.models import UserPushToken
from django.contrib.auth import get_user_model

User = get_user_model()

print("\n" + "="*60)
print("🧪 PUSH NOTIFICATION TEST")
print("="*60)

# Find a user with active tokens
user_with_token = User.objects.filter(
    push_tokens__is_active=True
).distinct().first()

if not user_with_token:
    print("\n❌ ERROR: No users with active push tokens found!")
    print("\n💡 To fix this:")
    print("  1. Login to the mobile app with a user account")
    print("  2. The app should automatically register the push token")
    print("  3. Check the logs for 'POST /api/notifications/push-token/'")
    print("\n" + "="*60 + "\n")
    sys.exit(1)

print(f"\n✓ Found user with active token: {user_with_token.email} (ID: {user_with_token.id})")

# Get token details
tokens = UserPushToken.objects.filter(user=user_with_token, is_active=True)
print(f"✓ User has {tokens.count()} active token(s)")

for token in tokens:
    token_preview = token.token
    print(f"  • [{token.platform}] {token_preview}")

# Send test notification
print(f"\n🚀 Sending test notification...")
test_order_number = "TEST-" + str(user_with_token.id).zfill(6)

try:
    PushNotificationService.send_order_accepted_notification(
        user_id=user_with_token.id,
        order_number=test_order_number
    )
    print(f"✅ Test notification sent!")
    print(f"\n📱 Check your mobile device for:")
    print(f"  Title: 'Order Accepted'")
    print(f"  Body: 'Your order {test_order_number} has been accepted.'")
except Exception as e:
    print(f"❌ Failed to send notification: {str(e)}")
    import traceback
    traceback.print_exc()

print("\n" + "="*60)
print("💡 NEXT STEPS:")
print("  1. Check your mobile device for the test notification")
print("  2. Check backend logs for detailed notification flow")
print("  3. If notification not received, check Expo configuration")
print("="*60 + "\n")
