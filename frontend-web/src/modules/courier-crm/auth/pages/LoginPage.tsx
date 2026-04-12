import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Truck } from "lucide-react";
import LoginForm from "@/components/shared/LoginForm";
import { authService } from "@/services/authService";
import { useAuth } from "@/hooks/useAuth";

export default function CourierLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await authService.login({ email, password }, "courier_staff");

      if (response.IsSuccess && response.Result) {
        const user = response.Result.user;

        // Check if user is courier staff
        if (user.user_type !== "courier_staff") {
          setError("Access denied. This portal is for courier providers only.");
          return;
        }

        // Store tokens and user data using auth context
        login(user, response.Result.access, response.Result.refresh);

        // Redirect to courier dashboard
        navigate("/courier/dashboard");
      } else {
        // Handle error message
        if (typeof response.ErrorMessage === "string") {
          setError(response.ErrorMessage);
        } else if (
          response.ErrorMessage &&
          typeof response.ErrorMessage === "object"
        ) {
          const firstKey = Object.keys(response.ErrorMessage)[0];
          const firstError = response.ErrorMessage[firstKey];
          setError(Array.isArray(firstError) ? firstError[0] : firstError);
        } else {
          setError("Invalid email or password. Please try again.");
        }
      }
    } catch (err: any) {
      console.error("Login error:", err);

      // Handle API error response
      if (err.response?.data?.ErrorMessage) {
        const errMsg = err.response.data.ErrorMessage;
        if (typeof errMsg === "string") {
          setError(errMsg);
        } else if (typeof errMsg === "object") {
          const firstKey = Object.keys(errMsg)[0];
          const firstError = errMsg[firstKey];
          setError(Array.isArray(firstError) ? firstError[0] : firstError);
        } else {
          setError("An error occurred during login. Please try again.");
        }
      } else {
        setError(
          err.response?.data?.message ||
            "An error occurred during login. Please try again.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-600/10 mb-4">
            <Truck className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold">Courier Provider Portal</h1>
          <p className="text-muted-foreground">
            Access your courier management dashboard
          </p>
        </div>

        {/* Login Form */}
        <LoginForm
          title="Courier Provider Login"
          description="Enter your credentials to access your dashboard"
          onSubmit={handleLogin}
          isLoading={isLoading}
          error={error}
        />

        {/* Footer */}
        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            Don't have an account?{" "}
            <button
              onClick={() => navigate("/register-courier")}
              className="text-blue-600 hover:underline font-medium"
            >
              Register as Courier Provider
            </button>
          </p>
          <p className="text-sm text-muted-foreground">
            Door2Door © {new Date().getFullYear()} - All rights reserved
          </p>
        </div>
      </div>
    </div>
  );
}
