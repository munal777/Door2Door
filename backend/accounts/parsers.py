"""
Custom parsers for handling nested multipart/form-data with file uploads.
"""
from rest_framework.parsers import MultiPartParser, DataAndFiles
from django.http import QueryDict


class NestedMultipartParser(MultiPartParser):
    """
    Parser for handling nested multipart/form-data.
    """
    
    def parse(self, stream, media_type=None, parser_context=None):
        result = super().parse(stream, media_type, parser_context)
        
        data = {}
        files = {}
        
        # Process regular data fields
        for key, value in result.data.items():
            if '[' in key and ']' in key:
                # Nested field: documents[0][document_type]
                self._add_nested_field(data, key, value)
            else:
                # Regular field
                data[key] = value
        
        # Process file fields
        for key, value in result.files.items():
            if '[' in key and ']' in key:
                # Nested file: documents[0][uploaded_file]
                self._add_nested_field(data, key, value, is_file=True)
            else:
                # Regular file
                files[key] = value
        
        # Return DataAndFiles object
        return DataAndFiles(data, files)
    
    def _add_nested_field(self, data_dict, key, value, is_file=False):
        """
        Convert 'documents[0][field_name]' to nested dict/list structure.
        
        Examples:
            'documents[0][document_type]' -> data_dict['documents'][0]['document_type']
            'items[2][name]' -> data_dict['items'][2]['name']
        """
        # Parse field name: documents[0][document_type]
        parts = key.replace(']', '').split('[')
        
        if len(parts) < 3:
            # Not a nested field, treat as regular
            data_dict[key] = value
            return
        
        list_name = parts[0]  # 'documents'
        index = int(parts[1])  # 0
        field_name = parts[2]  # 'document_type'
        
        # Initialize list if not exists
        if list_name not in data_dict:
            data_dict[list_name] = []
        
        # Extend list if needed
        while len(data_dict[list_name]) <= index:
            data_dict[list_name].append({})
        
        # Set the value
        data_dict[list_name][index][field_name] = value
