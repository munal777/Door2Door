import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";
import LoginForm from "@/components/shared/LoginForm";
import { authService } from "@/services/authService";
import { useAuth } from "@/hooks/useAuth";

export default function SystemAdminLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await authService.login({ email, password }, "admin");

      if (response.IsSuccess && response.Result) {
        const user = response.Result.user;

        // Check if user is system admin or superadmin
        if (user.user_type !== "admin" && user.user_type !== "superadmin") {
          setError(
            "Access denied. This portal is for system administrators only.",
          );
          return;
        }

        // Store tokens and user data using auth context
        login(user, response.Result.access, response.Result.refresh);

        // Redirect to admin dashboard
        navigate("/admin/dashboard");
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold">System Admin Portal</h1>
          <p className="text-muted-foreground">
            Secure access for authorized administrators only
          </p>
        </div>

        {/* Login Form */}
        <LoginForm
          title="Administrator Login"
          description="Enter your admin credentials to continue"
          onSubmit={handleLogin}
          isLoading={isLoading}
          error={error}
        />

        {/* Footer */}
        <p className="text-center text-sm text-muted-foreground">
          Door2Door © {new Date().getFullYear()} - All rights reserved
        </p>
      </div>
    </div>
  );
}
