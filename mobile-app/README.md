# Door2Door Mobile App (Consumer)

Door2Door consumer mobile application built with React Native, Expo, and TypeScript.

## 🚀 Features

- **Authentication System**
  - User registration (consumer)
  - Login with email/password
  - JWT token-based authentication
  - Persistent auth state with AsyncStorage
  - Forgot password flow (OTP-based)

- **UI/UX**
  - Indigo/Purple brand theme matching web app
  - Light and dark mode support
  - Responsive design
  - Reusable UI components

- **Navigation**
  - Expo Router for file-based routing
  - Protected routes with auth guards
  - Tab-based navigation for authenticated users

## 📁 Project Structure

```
mobile-app/
├── app/                          # Expo Router pages
│   ├── (tabs)/                   # Protected tab navigation
│   │   ├── index.tsx            # Home screen
│   │   └── _layout.tsx          # Tab layout
│   ├── auth/                     # Authentication screens
│   │   ├── login.tsx            # Login screen
│   │   ├── register.tsx         # Registration screen
│   │   └── _layout.tsx          # Auth layout
│   ├── index.tsx                # Root index
│   └── _layout.tsx              # Root layout with AuthProvider
├── components/
│   └── ui/                       # Reusable UI components
│       ├── Button.tsx
│       └── Input.tsx
├── constants/
│   └── theme.ts                  # App theme (colors, spacing, fonts)
├── contexts/
│   └── AuthContext.tsx          # Authentication context
├── hooks/
│   └── use-color-scheme.ts      # Color scheme hook
├── screens/
│   └── auth/                     # Screen components
│       ├── LoginScreen.tsx
│       └── RegisterScreen.tsx
├── services/                     # API and data services
│   ├── api.config.ts            # API configuration
│   ├── api.client.ts            # Base API client
│   ├── auth.service.ts          # Auth API service
│   └── storage.service.ts       # AsyncStorage wrapper
└── types/
    └── api.ts                    # TypeScript types for API
```

## 🎨 Theme

The app uses a brand theme matching the web app:

- **Primary Color**: Indigo-600 (`#4F46E5`)
- **Secondary Color**: Indigo-50 (`#F5F3FF`)
- **Supports**: Light and dark mode

Theme configuration can be found in `constants/theme.ts`

## 🔧 Setup & Installation

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Expo CLI
- iOS Simulator (Mac) or Android Emulator

### Installation

1. Navigate to the mobile-app directory:

```bash
cd mobile-app
```

2. Install dependencies:

```bash
npm install
```

3. Configure API endpoint:
   - Edit `services/api.config.ts`
   - Update `LOCAL_API_URL` to your backend URL
   - For Android emulator, use `http://10.0.2.2:8000/api`
   - For iOS simulator, use `http://localhost:8000/api`

### Running the App

Start the development server:

```bash
npm start
```

Then:

- Press `i` for iOS simulator
- Press `a` for Android emulator
- Scan QR code with Expo Go app for physical device

### Build for Production

For Android:

```bash
npm run android
```

For iOS:

```bash
npm run ios
```

## 🔐 Authentication Flow

1. **Registration**
   - User fills registration form
   - API creates consumer account
   - User redirected to login

2. **Login**
   - User enters email/password
   - API returns access & refresh tokens
   - Tokens stored in AsyncStorage
   - User navigated to home screen

3. **Session Persistence**
   - On app launch, checks for stored tokens
   - Auto-login if valid tokens exist
   - Protected routes require authentication

4. **Logout**
   - Clears tokens from AsyncStorage
   - Clears API client auth header
   - Redirects to login screen

## 📡 API Integration

### API Configuration

The app communicates with the Django backend:

- Base URL configured in `services/api.config.ts`
- All requests handled through `api.client.ts`
- Auth service in `auth.service.ts`

### Available Endpoints

- `POST /api/accounts/register/` - Register new user
- `POST /api/accounts/login/` - Login user
- `POST /api/accounts/send-otp/` - Send OTP for password reset
- `POST /api/accounts/validate-otp/` - Validate OTP
- `POST /api/accounts/change-password/` - Change password with OTP

### API Response Format

All API responses follow this structure:

```typescript
{
  StatusCode: number;
  IsSuccess: boolean;
  ErrorMessage: string[] | Record<string, string[]>;
  Result: any;
}
```

## 🧩 Key Components

### UI Components

- **Button**: Customizable button with variants (primary, secondary, outline, ghost)
- **Input**: Text input with label, error display, and password toggle

### Contexts

- **AuthContext**: Global authentication state management

### Services

- **apiClient**: Base HTTP client with auth header management
- **authService**: Authentication API calls
- **storage**: AsyncStorage wrapper for secure data persistence

## 🛠️ Development

### Adding New Screens

1. Create screen component in `screens/` directory
2. Create route file in `app/` directory
3. Import and export the screen component

Example:

```tsx
// screens/Profile/ProfileScreen.tsx
export default function ProfileScreen() {
  // Screen logic
}

// app/profile.tsx
import ProfileScreen from "@/screens/Profile/ProfileScreen";
export default ProfileScreen;
```

### Adding New API Services

1. Define types in `types/api.ts`
2. Add endpoint to `services/api.config.ts`
3. Create service in `services/` directory

### Styling

- Use theme constants from `constants/theme.ts`
- Access colors via `useColorScheme()` hook
- Follow existing component patterns

## 📱 Testing

Run on physical device:

1. Install Expo Go app
2. Run `npm start`
3. Scan QR code

## 🐛 Troubleshooting

### Common Issues

**Metro bundler errors:**

```bash
npm start -- --reset-cache
```

**Module not found:**

```bash
rm -rf node_modules
npm install
```

**Android connection issues:**

- Ensure backend URL uses `10.0.2.2` instead of `localhost`
- Check Android emulator network settings

**iOS connection issues:**

- Ensure backend is running on local network
- Use `localhost` or machine's local IP

## 📚 Tech Stack

- **Framework**: React Native + Expo
- **Language**: TypeScript
- **Routing**: Expo Router
- **State Management**: React Context API
- **Storage**: AsyncStorage
- **HTTP Client**: Fetch API
- **UI**: Custom components with theme system

## 🔄 Next Steps

- [ ] Add forgot password screen
- [ ] Implement order booking flow
- [ ] Add user profile management
- [ ] Integrate push notifications
- [ ] Add order tracking
- [ ] Implement payment integration

## 📄 License

Private - Door2Door FYP Project

---

**Note**: Make sure the backend server is running before testing the mobile app. Update API configuration in `services/api.config.ts` based on your development environment.
