# from rest_framework.views import exception_handler
# from rest_framework.response import Response

# def custom_exception_handler(exc, context):

#     response = exception_handler(exc, context)


#     if response is not None:

#         # Extract code and message
#         code = getattr(exc, "default_code", "error")
        
#         # Handle dict or list
#         if isinstance(response.data, dict):
#             message = response.data.get("detail", str(response.data))
#         elif isinstance(response.data, list):
#             message = " ".join([str(item) for item in response.data])
#         else:
#             message = str(response.data)
            
#         print("🔎 Exception Debug:", {
#             "exc": str(exc),
#             "context": context,
#             "status_code": response.status_code,
#             "raw_response_data": response.data,
#             "parsed_message": message,
#         })

#         return Response({
#             "StatusCode": response.status_code,
#             "IsSuccess": False,
#             "ErrorMessage": message,
#             "Result": None,
#         }, status= response.status_code)