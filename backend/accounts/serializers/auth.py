import re
from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError

from models import *


class UserRegisrationSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = ['id', 'email', 'first_name', 'last_name', 'phone_number', 'password']
        read_only_fields = ['id']
        extra_kwargs = {
            'password': {'write_only': True, 'required': True}
        }

    def validate_email(self, value):
        """
        Validate email format and uniqueness.
        """
        # Check if email already exists (case-insensitive)
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        
        # Additional email format validation
        email_regex = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_regex, value):
            raise serializers.ValidationError("Enter a valid email address.")
        
        return value.lower()  # Store email in lowercase

    def validate_first_name(self, value):
        """
        Validate first name contains only letters and spaces.
        """
        if not value:
            return value
        
        # Check for valid characters (letters, spaces, hyphens, apostrophes)
        if not re.match(r'^[a-zA-Z\s\'-]+$', value):
            raise serializers.ValidationError(
                "First name should only contain letters, spaces, hyphens, and apostrophes."
            )
        
        # Check length
        if len(value.strip()) < 2:
            raise serializers.ValidationError("First name must be at least 2 characters long.")
        
        return value.strip().title()  # Capitalize properly

    def validate_last_name(self, value):
        """
        Validate last name contains only letters and spaces.
        """
        if not value:
            return value
        
        # Check for valid characters (letters, spaces, hyphens, apostrophes)
        if not re.match(r'^[a-zA-Z\s\'-]+$', value):
            raise serializers.ValidationError(
                "Last name should only contain letters, spaces, hyphens, and apostrophes."
            )
        
        # Check length
        if len(value.strip()) < 2:
            raise serializers.ValidationError("Last name must be at least 2 characters long.")
        
        return value.strip().title()  # Capitalize properly

    def validate_phone_number(self, value):
        """
        Validate phone number format for Nepal.
        Accepts formats like: +9779812345678, +977-9812345678, +977 9812345678
        Nepal numbers: +977 followed by 10 digits (mobile numbers typically start with 97, 98, 99, 96, etc.)
        """
        if not value:
            return value
        
        # Remove spaces, hyphens, and parentheses for validation
        cleaned_number = re.sub(r'[\s\-\(\)]', '', value)
        
        # Check for Nepal phone number format: +977 followed by 10 digits
        # Mobile numbers in Nepal typically start with 97, 98, 99, 96
        if not re.match(r'^\+977[96-9]\d{9}$', cleaned_number):
            raise serializers.ValidationError(
                "Enter a valid Nepal phone number. Use international format (e.g., +9779812345678)."
            )
        
        # Check if phone number already exists
        if User.objects.filter(phone_number=cleaned_number).exists():
            raise serializers.ValidationError("A user with this phone number already exists.")
        
        return cleaned_number  # Return cleaned format

    def validate_password(self, value):
        """
        Validate password strength using Django's built-in validators.
        """
        try:
            validate_password(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        
        # Additional custom validation
        if len(value) < 8:
            raise serializers.ValidationError("Password must be at least 8 characters long.")
        
        if not re.search(r'[A-Z]', value):
            raise serializers.ValidationError("Password must contain at least one uppercase letter.")
        
        if not re.search(r'[a-z]', value):
            raise serializers.ValidationError("Password must contain at least one lowercase letter.")
        
        if not re.search(r'\d', value):
            raise serializers.ValidationError("Password must contain at least one digit.")
        
        if not re.search(r'[!@#$%^&*(),.?":{}|<>]', value):
            raise serializers.ValidationError("Password must contain at least one special character.")
        
        return value

    def create(self, validated_data):
        """
        Create and return a new user instance with hashed password.
        """
        password = validated_data.pop('password')
        user = User.objects.create_user(
            password=password,
            **validated_data
        )
        return user

    