from django.test import TestCase

from riders.serializers import RiderLiveLocationUpdateSerializer


class RiderLiveLocationUpdateSerializerTests(TestCase):
	def test_rejects_latitude_out_of_range(self):
		serializer = RiderLiveLocationUpdateSerializer(
			data={
				'latitude': 91,
				'longitude': 85,
			}
		)

		self.assertFalse(serializer.is_valid())
		self.assertIn('latitude', serializer.errors)
