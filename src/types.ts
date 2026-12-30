export type Lang = 'hi' | 'en';
export type UserRole = 'farmer' | 'buyer' | 'provider' | 'admin';

export interface User {
  id: number;
  phone: string;
  name: string;
  username?: string;
  email?: string;
  role: UserRole;
  verified_status: 'not_verified' | 'pending' | 'verified' | 'rejected';
  is_suspended?: number;
  village: string;
  block: string;
  district: string;
  state: string;
  country?: string;
  pincode: string;
  language: Lang;
  avatar_url: string;
  farm_size: string;
  experience_years: number;
  crop_interests: string;
  provider_type: 'transport' | 'storage' | 'equipment' | null;
  business_name: string;
}

export interface Farm {
  id: number;
  farmer_id: number;
  name: string;
  location: string;
  district: string;
  area_acres: number;
  soil_type: string;
  irrigation_source: string;
  current_crop: string;
  growth_stage: string;
  crop_history: string;
}

export interface CropListing {
  id: number;
  farmer_id: number;
  farmer_name?: string;
  farmer_phone?: string;
  farmer_verified?: string;
  farmer_village?: string;
  crop_name: string;
  crop_name_hi: string;
  category: string;
  quantity: number;
  unit: string;
  expected_price: number;
  harvest_date: string;
  quality_grade: string;
  district: string;
  pickup_location: string;
  description: string;
  image_url: string;
  status: string;
  expiry_date: string;
  is_saved?: boolean;
  created_at: string;
}

export interface WeatherAlertItem {
  id: string;
  type: string;
  severity: 'low' | 'moderate' | 'high';
  titleEn: string;
  titleHi: string;
  adviceEn: string;
  adviceHi: string;
}

export interface WeatherData {
  available: boolean;
  district: string;
  districtHi: string;
  source: string;
  updatedAt?: string;
  message?: string;
  current?: {
    temperature: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    precipitation: number;
    rainProbability: number;
    uvIndex: number | null;
    conditionEn: string;
    conditionHi: string;
  };
  hourly?: Array<{ time: string; temp: number; rainProb: number; rainMm: number; wind: number }>;
  forecast7d?: Array<{
    date: string;
    conditionEn: string;
    conditionHi: string;
    tempMax: number;
    tempMin: number;
    rainMm: number;
    rainProb: number;
    uvMax: number | null;
    windMax: number;
  }>;
  alerts?: WeatherAlertItem[];
  districts?: Array<{ name: string; nameHi: string; lat: number; lng: number }>;
}

export interface MarketPrice {
  id: number | string;
  crop_name: string;
  crop_name_hi: string;
  category: string;
  mandi_name: string;
  district: string;
  state: string;
  variety?: string;
  grade?: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  distance_km: number;
  lat: number;
  lng: number;
  arrival_date?: string;
  data_source: string;
  is_demo: number;
  updated_at: string;
}

export interface MarketPricesResponse {
  prices: MarketPrice[];
  availableCrops: string[];
  availableDistricts?: string[];
  stateCounts?: Array<{ state: string; displayState: string; count: number; districts: number }>;
  state: string;
  district: string;
  crop: string;
  totalAvailable?: number;
  sourceType: 'live_agmarknet' | 'reference_snapshot';
  liveConfigured: boolean;
  sourceLabel: string;
  fetchedAt: string;
  message?: string;
}

export interface CropPriceSummary {
  crop: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  unit: string;
  sampleCount: number;
  sourceType: 'live_bihar' | 'live_india' | 'reference_snapshot';
  arrival_date?: string;
}

export interface CropDiagnosisReport {
  cropName: string;
  detectedProblem: string;
  possibleCause: string;
  severity: string;
  confidencePercent: number;
  symptomsDetected: string[];
  recommendedTreatment: string[];
  preventionSteps: string[];
  irrigationAdvice: string;
  soilCare: string;
  followUpCare: string;
  whenToConsultExpert: string;
  disclaimer: string;
}

export interface CropDiagnosisRecord {
  id: number;
  crop_name: string;
  growth_stage: string;
  symptoms: string;
  image_data_url: string;
  severity: string;
  language: Lang;
  created_at: string;
  ai_report: CropDiagnosisReport;
}

export interface AgriculturalScheme {
  id: number;
  title_en: string;
  title_hi: string;
  scope: 'Central' | 'Bihar State';
  category: string;
  description_en: string;
  description_hi: string;
  eligibility_en: string;
  eligibility_hi: string;
  benefits_en: string;
  benefits_hi: string;
  documents: string[];
  process_en: string;
  process_hi: string;
  deadline: string;
  official_source: string;
  official_url: string;
  last_verified_date: string;
}
