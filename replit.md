# Calories AI

AI-powered calorie and nutrition tracking mobile app built with Expo React Native. Focused on the Indian market.

## Tech Stack

- **Frontend**: Expo React Native (SDK 54), Expo Router (file-based routing)
- **Backend**: Express.js + TypeScript (port 5000)
- **AI**: OpenAI (via Replit AI Integrations) — GPT-5.2 for vision + text analysis
- **State**: React Context + AsyncStorage (offline-first)
- **Fonts**: Nunito (via @expo-google-fonts/nunito)
- **Styling**: Dark theme (#080808 bg, #4ADE80 green accent), StyleSheet

## Project Structure

```
app/
  _layout.tsx           # Root layout (fonts, providers)
  index.tsx             # Auth router/redirector
  (auth)/               # Welcome, Login, Register screens
  (onboarding)/         # 8-step onboarding wizard (BMR/TDEE)
  (tabs)/               # Main app: Home, Log, +Add, Progress, Profile
  scan/                 # Scan modal stack: index, image, barcode, manual, confirm

context/
  AppContext.tsx         # Auth, food entries, water, weight, streak logic

server/
  routes.ts             # AI API endpoints (image analysis, text, daily suggestion)
  index.ts              # Express server setup

constants/
  colors.ts             # Design tokens (dark palette, macro colors)

lib/
  query-client.ts       # React Query + apiRequest helper
```

## Key Features

1. **Auth Flow**: Register → 8-step Onboarding → Main App (AsyncStorage, no backend auth needed)
2. **Onboarding**: Gender, age, height, weight, target weight, activity level, goal, diet → BMR/TDEE calculation
3. **Home Dashboard**: Animated SVG calorie ring (Reanimated), macro progress bars, water tracker (8 glasses), streak badge, AI coach suggestion card
4. **Food Log**: By meal type (breakfast/lunch/dinner/snack), today's totals, swipe-to-delete
5. **Scan Food**: 3 modes:
   - Photo scan → OpenAI Vision (GPT-5.2) → nutrition estimate
   - Barcode scan → OpenFoodFacts API → nutrition data
   - Manual text search → OpenAI text → nutrition estimate
6. **Confirm & Log**: Meal type picker → saves to AsyncStorage
7. **Progress**: Weekly SVG bar chart, weight tracker with history, goal overview
8. **Profile**: User stats, editable nutrition goals, premium upgrade card (₹199/mo), logout

## AI Integration

- Uses Replit-provided OpenAI integration (AI_INTEGRATIONS_OPENAI_API_KEY + AI_INTEGRATIONS_OPENAI_BASE_URL)
- Model: gpt-5.2 for all AI calls
- Indian food portions in prompts

## Design System

- Background: #080808 (dark)
- Cards: #111111 / #1A1A1A
- Accent: #4ADE80 (green) → #16A34A (dark green)
- Protein: #F97316 (orange)
- Carbs: #60A5FA (blue)
- Fats: #C084FC (purple)
- Water: #22D3EE (cyan)
- Font: Nunito (400, 600, 700, 800)

## Workflows

- `Start Backend`: `npm run server:dev` (Express on port 5000)
- `Start Frontend`: `npm run expo:dev` (Expo on port 8081)

## Important Notes

- NEVER call useAnimatedStyle/useAnimatedProps inside .map() — extract to named components (MacroCard, WaterGlass)
- AnimatedCircle for SVG calorie ring uses useAnimatedProps from Reanimated
- expo-camera v55 uses CameraView + useCameraPermissions (modern API)
- OpenFoodFacts API used for barcodes (no API key needed)
- All data stored locally via AsyncStorage (offline-first)
- Razorpay integration planned for future (premium card UI ready)
