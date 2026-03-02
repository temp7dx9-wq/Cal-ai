import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  USER: 'cai_user',
  FOOD_ENTRIES: 'cai_food_entries',
  WEIGHT_LOG: 'cai_weight_log',
  WATER_LOG: 'cai_water_log',
  ONBOARDING_DONE: 'cai_onboarding_done',
};

export type Goal = 'lose' | 'maintain' | 'gain';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type DietPref = 'none' | 'vegetarian' | 'vegan' | 'keto' | 'paleo';
export type Gender = 'male' | 'female';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  password: string;
  gender: Gender;
  age: number;
  height: number;
  weight: number;
  targetWeight: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  dietPref: DietPref;
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatsTarget: number;
  isPremium: boolean;
  createdAt: string;
}

export interface FoodEntry {
  id: string;
  date: string;
  mealType: MealType;
  foodName: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  createdAt: string;
}

export interface WeightEntry {
  weight: number;
  date: string;
}

export interface WaterLog {
  date: string;
  glasses: number;
}

export function calculateTargets(profile: Pick<UserProfile, 'gender' | 'age' | 'height' | 'weight' | 'activityLevel' | 'goal'>) {
  const activityMultipliers: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };

  let bmr: number;
  if (profile.gender === 'male') {
    bmr = 88.362 + (13.397 * profile.weight) + (4.799 * profile.height) - (5.677 * profile.age);
  } else {
    bmr = 447.593 + (9.247 * profile.weight) + (3.098 * profile.height) - (4.330 * profile.age);
  }

  const tdee = bmr * activityMultipliers[profile.activityLevel];
  let calorieTarget = tdee;
  if (profile.goal === 'lose') calorieTarget = tdee - 500;
  if (profile.goal === 'gain') calorieTarget = tdee + 300;

  calorieTarget = Math.round(calorieTarget);
  const proteinTarget = Math.round((calorieTarget * 0.30) / 4);
  const carbsTarget = Math.round((calorieTarget * 0.40) / 4);
  const fatsTarget = Math.round((calorieTarget * 0.30) / 9);

  return { calorieTarget, proteinTarget, carbsTarget, fatsTarget };
}

interface AppContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  onboardingDone: boolean;
  foodEntries: FoodEntry[];
  weightLog: WeightEntry[];
  waterLog: WaterLog[];
  todayEntries: FoodEntry[];
  todayWater: number;
  streak: number;

  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  completeOnboarding: (profile: Omit<UserProfile, 'id' | 'calorieTarget' | 'proteinTarget' | 'carbsTarget' | 'fatsTarget' | 'isPremium' | 'createdAt'>) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  addFoodEntry: (entry: Omit<FoodEntry, 'id' | 'createdAt'>) => Promise<void>;
  deleteFoodEntry: (id: string) => Promise<void>;
  addWeightEntry: (weight: number) => Promise<void>;
  setWaterGlasses: (glasses: number) => Promise<void>;
  getTodayTotals: () => { calories: number; protein: number; carbs: number; fats: number };
  getWeeklyData: () => { date: string; calories: number }[];
}

const AppContext = createContext<AppContextValue | null>(null);

function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

function generateId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

function calculateStreak(entries: FoodEntry[]): number {
  if (entries.length === 0) return 0;
  const dates = [...new Set(entries.map(e => e.date))].sort().reverse();
  const today = getTodayDate();
  if (dates[0] !== today) return 0;

  let streak = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1]);
    const curr = new Date(dates[i]);
    const diff = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [foodEntries, setFoodEntries] = useState<FoodEntry[]>([]);
  const [weightLog, setWeightLog] = useState<WeightEntry[]>([]);
  const [waterLog, setWaterLog] = useState<WaterLog[]>([]);

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    try {
      const [userRaw, entriesRaw, weightRaw, waterRaw, onboardRaw] = await Promise.all([
        AsyncStorage.getItem(KEYS.USER),
        AsyncStorage.getItem(KEYS.FOOD_ENTRIES),
        AsyncStorage.getItem(KEYS.WEIGHT_LOG),
        AsyncStorage.getItem(KEYS.WATER_LOG),
        AsyncStorage.getItem(KEYS.ONBOARDING_DONE),
      ]);
      if (userRaw) setUser(JSON.parse(userRaw));
      if (entriesRaw) setFoodEntries(JSON.parse(entriesRaw));
      if (weightRaw) setWeightLog(JSON.parse(weightRaw));
      if (waterRaw) setWaterLog(JSON.parse(waterRaw));
      if (onboardRaw) setOnboardingDone(true);
    } catch (e) {
      console.error('Failed to load data', e);
    } finally {
      setIsLoading(false);
    }
  }

  async function login(email: string, password: string) {
    const raw = await AsyncStorage.getItem(KEYS.USER);
    if (!raw) throw new Error('No account found with this email');
    const storedUser: UserProfile = JSON.parse(raw);
    if (storedUser.email.toLowerCase() !== email.toLowerCase()) throw new Error('No account found with this email');
    if (storedUser.password !== password) throw new Error('Incorrect password');
    setUser(storedUser);
    const ob = await AsyncStorage.getItem(KEYS.ONBOARDING_DONE);
    setOnboardingDone(!!ob);
  }

  async function register(name: string, email: string, password: string) {
    const newUser: UserProfile = {
      id: generateId(),
      name,
      email,
      password,
      gender: 'male',
      age: 25,
      height: 170,
      weight: 70,
      targetWeight: 65,
      activityLevel: 'moderate',
      goal: 'lose',
      dietPref: 'none',
      calorieTarget: 1800,
      proteinTarget: 135,
      carbsTarget: 180,
      fatsTarget: 60,
      isPremium: false,
      createdAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(newUser));
    setUser(newUser);
    setOnboardingDone(false);
  }

  async function logout() {
    setUser(null);
    setOnboardingDone(false);
    setFoodEntries([]);
    setWeightLog([]);
    setWaterLog([]);
  }

  async function completeOnboarding(profile: Omit<UserProfile, 'id' | 'calorieTarget' | 'proteinTarget' | 'carbsTarget' | 'fatsTarget' | 'isPremium' | 'createdAt'>) {
    const targets = calculateTargets(profile);
    const updatedUser: UserProfile = {
      ...user!,
      ...profile,
      ...targets,
    };
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(updatedUser));
    await AsyncStorage.setItem(KEYS.ONBOARDING_DONE, 'true');
    setUser(updatedUser);
    setOnboardingDone(true);
  }

  async function updateProfile(updates: Partial<UserProfile>) {
    if (!user) return;
    let updatedUser = { ...user, ...updates };
    if (updates.weight || updates.height || updates.age || updates.activityLevel || updates.goal || updates.gender) {
      const targets = calculateTargets(updatedUser);
      updatedUser = { ...updatedUser, ...targets };
    }
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(updatedUser));
    setUser(updatedUser);
  }

  async function addFoodEntry(entry: Omit<FoodEntry, 'id' | 'createdAt'>) {
    const newEntry: FoodEntry = { ...entry, id: generateId(), createdAt: new Date().toISOString() };
    const updated = [newEntry, ...foodEntries];
    await AsyncStorage.setItem(KEYS.FOOD_ENTRIES, JSON.stringify(updated));
    setFoodEntries(updated);
  }

  async function deleteFoodEntry(id: string) {
    const updated = foodEntries.filter(e => e.id !== id);
    await AsyncStorage.setItem(KEYS.FOOD_ENTRIES, JSON.stringify(updated));
    setFoodEntries(updated);
  }

  async function addWeightEntry(weight: number) {
    const entry: WeightEntry = { weight, date: new Date().toISOString() };
    const updated = [entry, ...weightLog];
    await AsyncStorage.setItem(KEYS.WEIGHT_LOG, JSON.stringify(updated));
    setWeightLog(updated);
  }

  async function setWaterGlasses(glasses: number) {
    const today = getTodayDate();
    const entry: WaterLog = { date: today, glasses };
    const updated = [entry, ...waterLog.filter(w => w.date !== today)];
    await AsyncStorage.setItem(KEYS.WATER_LOG, JSON.stringify(updated));
    setWaterLog(updated);
  }

  const todayEntries = useMemo(() => {
    const today = getTodayDate();
    return foodEntries.filter(e => e.date === today);
  }, [foodEntries]);

  const todayWater = useMemo(() => {
    const today = getTodayDate();
    return waterLog.find(w => w.date === today)?.glasses || 0;
  }, [waterLog]);

  const streak = useMemo(() => calculateStreak(foodEntries), [foodEntries]);

  function getTodayTotals() {
    return todayEntries.reduce(
      (acc, e) => ({
        calories: acc.calories + e.calories,
        protein: acc.protein + e.protein,
        carbs: acc.carbs + e.carbs,
        fats: acc.fats + e.fats,
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 }
    );
  }

  function getWeeklyData() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const date = d.toISOString().split('T')[0];
      const dayEntries = foodEntries.filter(e => e.date === date);
      const calories = dayEntries.reduce((sum, e) => sum + e.calories, 0);
      days.push({ date, calories });
    }
    return days;
  }

  const value = useMemo<AppContextValue>(() => ({
    user, isLoading, onboardingDone, foodEntries, weightLog, waterLog,
    todayEntries, todayWater, streak,
    login, register, logout, completeOnboarding, updateProfile,
    addFoodEntry, deleteFoodEntry, addWeightEntry, setWaterGlasses,
    getTodayTotals, getWeeklyData,
  }), [user, isLoading, onboardingDone, foodEntries, weightLog, waterLog, todayEntries, todayWater, streak]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
