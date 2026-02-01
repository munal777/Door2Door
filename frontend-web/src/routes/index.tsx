import { createBrowserRouter } from "react-router-dom";
import Home from "@/pages/Home";
import CourierRegistration from "@/pages/CourierRegistration";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/register-courier",
    element: <CourierRegistration />,
  },
]);
