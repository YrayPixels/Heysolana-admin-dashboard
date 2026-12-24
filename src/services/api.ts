import { toast } from "sonner";
import { API_BASE_URL } from "@/config/env";

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  email_verified_at?: string;
  token?: string;
  created_at?: string;
  updated_at?: string;
}

export interface LoginResponse {
  message: string;
  admin: UserProfile;
}

export interface VerifyResponse {
  message: string;
  admin: UserProfile;
  token: string;
}

// Tracking data interfaces
export interface DateValueData {
  date: string;
  total_clicks?: number;
  total_calls?: number;
  total_open_count?: number;
  total_usage?: number;
}

export interface NameValueData {
  button_name?: string;
  tool_name?: string;
  page_name?: string;
  token_name?: string;
  total_clicks?: number;
  total_calls?: number;
  total_open_count?: number;
  total_usage?: number;
}

export interface TrackingData {
  button_clicks_by_date: DateValueData[];
  button_clicks_by_button_name: NameValueData[];
  tool_calls_by_date: DateValueData[];
  tool_calls_by_tool_name: NameValueData[];
  app_open_count_by_date: DateValueData[];
  page_open_count_by_date: DateValueData[];
  page_open_count_by_page_name: NameValueData[];
  token_usage_by_date: DateValueData[];
  token_usage_by_token_name: NameValueData[];
}

export interface EngagementDauPoint {
  date: string;
  active_users: number;
}

export interface EngagementSummary {
  dau_today: number;
  wau: number;
  mau_rolling: number;
  mau_prev_window: number;
  stickiness: number | null;
}

export interface JourneyEdge {
  source: string;
  target: string;
  value: number;
}

export interface JourneyPopularPage {
  event_name: string;
  views: number;
}

export interface EngagementAnalytics {
  available: boolean;
  message?: string;
  dau_series: EngagementDauPoint[];
  dau_series_source?: string;
  dau_series_note?: string;
  summary: EngagementSummary | null;
  journey_edges: JourneyEdge[];
  journey_popular_pages: JourneyPopularPage[];
}

// Error handling helper
const handleError = (error: Error | { response?: { data?: { message?: string } }; message?: string }) => {
  console.error("API Error:", error);
  const message = 
    ('response' in error && error.response?.data?.message) ||
    ('message' in error && error.message) ||
    'Something went wrong';
  toast.error(message);
  return null;
};

// Enhanced fetch function with automatic token handling
const authenticatedFetch = async (url: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('auth_token');
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  // If we get a 401 (Unauthorized), clear the auth data
  if (response.status === 401) {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_profile');
    localStorage.removeItem('auth_token_expires');
    localStorage.removeItem('temp_admin_email');
    
    // Dispatch a custom event to notify components about logout
    window.dispatchEvent(new CustomEvent('auth-logout'));
    
    throw new Error('Session expired. Please log in again.');
  }

  return response;
};

// Validate token by checking with server
export const validateToken = async (): Promise<boolean> => {
  try {
    const token = localStorage.getItem('auth_token');
    if (!token) return false;

    const response = await authenticatedFetch(`${API_BASE_URL}/validate-token`, {
      method: 'POST',
    });

    return response.ok;
  } catch (error) {
    console.error('Token validation failed:', error);
    return false;
  }
};

// Get tracking data
export const getTrackingData = async (): Promise<TrackingData | null> => {
  try {
    console.log("Fetching tracking data from", `${API_BASE_URL}/track/get-tracking-data`);
    const response = await authenticatedFetch(`${API_BASE_URL}/track/get-tracking-data`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch tracking data: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log("Tracking data:", data);
    return data;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getEngagementAnalytics = async (
  days: 7 | 30 | 90 = 30
): Promise<EngagementAnalytics | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/track/engagement-analytics?days=${days}`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch engagement analytics: ${response.statusText}`);
    }

    const data = (await response.json()) as EngagementAnalytics;
    return data;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ App Transactions / TVP ============

export type TransactionMetricsCluster = "mainnet" | "devnet" | "all";
export type TransactionMetricsDays = 7 | 30 | 90 | 365;

export interface TransactionMetricsSummary {
  tx_count: number;
  total_input_usd: number;
  total_output_usd: number;
  total_fee_usd: number;
}

export interface TransactionMetricByType {
  transaction_type: string;
  count: number;
  volume_usd: number;
  fee_usd: number;
}

export interface TransactionMetricByDay {
  date: string;
  count: number;
  volume_usd: number;
  fee_usd: number;
}

export interface TransactionMetricByCluster {
  cluster: "mainnet" | "devnet";
  count: number;
  volume_usd: number;
}

export interface TransactionMetricByApp {
  app_called: string;
  count: number;
  volume_usd: number;
  fee_usd: number;
}

export interface TransactionMetricByProvider {
  provider: string;
  count: number;
  volume_usd: number;
  fee_usd: number;
}

export interface TransactionMetrics {
  available: boolean;
  message?: string;
  cluster: TransactionMetricsCluster;
  days: number;
  summary: TransactionMetricsSummary;
  by_type: TransactionMetricByType[];
  by_day: TransactionMetricByDay[];
  by_cluster: TransactionMetricByCluster[];
  by_app: TransactionMetricByApp[];
  by_provider: TransactionMetricByProvider[];
}

export type AppTransactionStatus = "pending" | "submitted" | "confirmed" | "failed";

export interface AppTransaction {
  id: number;
  client_reference: string | null;
  signature: string | null;
  cluster: "mainnet" | "devnet";
  wallet_address: string;
  username: string | null;
  mobile_number: string | null;
  transaction_type: string;
  status: AppTransactionStatus | string;
  provider: string | null;
  amount: string | number | null;
  token: string | null;
  input_token_mint: string | null;
  input_token_symbol: string | null;
  input_amount: string | number | null;
  input_amount_usd: string | number | null;
  output_token_mint: string | null;
  output_token_symbol: string | null;
  output_amount: string | number | null;
  output_amount_usd: string | number | null;
  platform_fee_amount: string | number | null;
  platform_fee_token: string | null;
  platform_fee_usd: string | number | null;
  network_fee_lamports: number | null;
  recipient_address: string | null;
  app_called: string | null;
  raw_metadata: Record<string, unknown> | null;
  confirmed_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AppTransactionsFilters {
  cluster?: TransactionMetricsCluster;
  status?: string;
  transaction_type?: string;
  provider?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

export interface AppTransactionsResponse {
  success: boolean;
  data: AppTransaction[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export const getTransactionMetrics = async (
  cluster: TransactionMetricsCluster = "mainnet",
  days: TransactionMetricsDays = 30
): Promise<TransactionMetrics | null> => {
  try {
    const params = new URLSearchParams({
      cluster,
      days: String(days),
    });
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/app-transactions/metrics?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch transaction metrics: ${response.statusText}`);
    }

    return (await response.json()) as TransactionMetrics;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getAppTransactions = async (
  filters: AppTransactionsFilters = {}
): Promise<AppTransactionsResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.cluster) params.set("cluster", filters.cluster);
    if (filters.status) params.set("status", filters.status);
    if (filters.transaction_type) params.set("transaction_type", filters.transaction_type);
    if (filters.provider) params.set("provider", filters.provider);
    if (filters.search) params.set("search", filters.search);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.per_page) params.set("per_page", String(filters.per_page));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/app-transactions${params.toString() ? `?${params.toString()}` : ""}`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch transactions: ${response.statusText}`);
    }

    return (await response.json()) as AppTransactionsResponse;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getAppTransaction = async (id: number): Promise<AppTransaction | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/app-transactions/${id}`);
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || `Failed to fetch transaction: ${response.statusText}`);
    return (json.data ?? null) as AppTransaction | null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// Admin login - first step
export const loginUser = async (email: string, password: string): Promise<{ needsVerification: boolean; admin?: UserProfile }> => {
  try {
    console.log("Logging in admin:", email);
    const response = await fetch(`${API_BASE_URL}/login-admin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Login failed: ${response.statusText}`);
    }
    
    const data: LoginResponse = await response.json();
    
    // Store email temporarily for verification step
    localStorage.setItem('temp_admin_email', email);
    
    toast.success('Verification code sent to your email');
    return { needsVerification: true, admin: data.admin };
  } catch (error) {
    handleError(error);
    return { needsVerification: false };
  }
};

// Admin verification - second step
export const verifyAdmin = async (verificationCode: string): Promise<boolean> => {
  try {
    const email = localStorage.getItem('temp_admin_email');
    if (!email) {
      throw new Error('No email found for verification');
    }
    
    console.log("Verifying admin:", email);
    const response = await fetch(`${API_BASE_URL}/verify-admin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        email, 
        verification_code: verificationCode 
      }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Verification failed: ${response.statusText}`);
    }
    
    const data: VerifyResponse = await response.json();
    
    // Store auth token with expiration and user profile
    setAuthToken(data.token, 24); // 24 hours expiration
    localStorage.setItem('user_profile', JSON.stringify(data.admin));
    
    // Clean up temporary email
    localStorage.removeItem('temp_admin_email');
    
    toast.success('Login successful');
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

// Admin Google login (skips email OTP for existing admins)
export const loginAdminWithGoogle = async (
  googleIdToken: string
): Promise<UserProfile | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/login-admin-google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ google_id_token: googleIdToken }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Google login failed");
    }

    setAuthToken(data.token, 24);
    localStorage.setItem("user_profile", JSON.stringify(data.admin));
    localStorage.removeItem("temp_admin_email");
    toast.success("Login successful");
    return data.admin as UserProfile;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// Update user profile (if needed for admin updates)
export const updateUserProfile = async (profile: Partial<UserProfile>): Promise<UserProfile | null> => {
  try {
    // For now, just update localStorage since there's no update endpoint in the backend
    const currentProfile = localStorage.getItem('user_profile');
    if (!currentProfile) {
      throw new Error('No user profile found');
    }
    
    const parsedProfile = JSON.parse(currentProfile);
    const updatedProfile = { ...parsedProfile, ...profile };
    
    localStorage.setItem('user_profile', JSON.stringify(updatedProfile));
    toast.success('Profile updated successfully');
    
    return updatedProfile;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// Get stored user profile
export const getUserProfile = (): UserProfile | null => {
  try {
    const profile = localStorage.getItem('user_profile');
    if (!profile) return null;
    return JSON.parse(profile);
  } catch (error) {
    handleError(error);
    return null;
  }
};

// Store auth token with expiration tracking
const setAuthToken = (token: string, expirationHours: number = 24) => {
  const now = new Date();
  const expiration = new Date(now.getTime() + (expirationHours * 60 * 60 * 1000));
  
  localStorage.setItem('auth_token', token);
  localStorage.setItem('auth_token_expires', expiration.toISOString());
};

// Check if token is expired
const isTokenExpired = (): boolean => {
  const expiration = localStorage.getItem('auth_token_expires');
  if (!expiration) return true;
  
  return new Date() > new Date(expiration);
};

// Enhanced authentication check
export const isAuthenticated = (): boolean => {
  const token = localStorage.getItem('auth_token');
  const profile = localStorage.getItem('user_profile');
  
  if (!token || !profile) return false;
  
  // Check if token is expired
  if (isTokenExpired()) {
    // Clear expired auth data
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_profile');
    localStorage.removeItem('auth_token_expires');
    localStorage.removeItem('temp_admin_email');
    return false;
  }
  
  return true;
};

// Enhanced logout function
export const logoutUser = (): void => {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('user_profile');
  localStorage.removeItem('auth_token_expires');
  localStorage.removeItem('temp_admin_email');
  toast.success('Logged out successfully');
};

// Create admin (if needed)
export const createAdmin = async (name: string, email: string): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/create-admin`, {
      method: 'POST',
      body: JSON.stringify({ name, email }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Failed to create admin: ${response.statusText}`);
    }
    
    toast.success('Admin created successfully');
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

// Fetch all admins
export const fetchAdmins = async (): Promise<UserProfile[]> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/fetch-admins`, {
      method: 'POST',
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Failed to fetch admins: ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.admins || [];
  } catch (error) {
    handleError(error);
    return [];
  }
};

export interface AdminMerchant {
  id: number;
  name: string;
  email: string;
  phone_number?: string | null;
  avatar_url?: string | null;
  status: string;
  is_primary: boolean;
  google_linked: boolean;
  created_at?: string;
  updated_at?: string;
}

export const fetchMerchants = async (): Promise<AdminMerchant[]> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/merchants`);
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Failed to fetch merchants");
    }
    const data = await response.json();
    return data.merchants || [];
  } catch (error) {
    handleError(error);
    return [];
  }
};

export const createMerchant = async (payload: {
  name: string;
  email: string;
  phone_number?: string;
}): Promise<AdminMerchant | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/merchants`, {
      method: "POST",
      body: JSON.stringify({ ...payload, send_invite: true }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to create merchant");
    }
    if (data.invite_sent === false) {
      toast.warning(data.message || "Merchant created, but invite email failed");
    } else {
      toast.success(data.message || "Merchant created");
    }
    return data.merchant as AdminMerchant;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateMerchant = async (
  id: number,
  payload: Partial<{
    name: string;
    email: string;
    phone_number: string | null;
    status: string;
    is_primary: boolean;
  }>
): Promise<AdminMerchant | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/merchants/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to update merchant");
    }
    toast.success(data.message || "Merchant updated");
    return data.merchant as AdminMerchant;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteMerchant = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/merchants/${id}`, {
      method: "DELETE",
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to delete merchant");
    }
    toast.success(data.message || "Merchant deleted");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const resendMerchantInvite = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/merchants/${id}/resend-invite`,
      { method: "POST" }
    );
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to resend invite");
    }
    toast.success(data.message || "Invite sent");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

// Reset an admin password (emails new temporary password)
export const resetAdminPassword = async (adminId: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/reset-admin-password`, {
      method: 'POST',
      body: JSON.stringify({ id: adminId }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to reset password: ${response.statusText}`);
    }

    toast.success('Password reset email sent');
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

// User Distribution Analytics Interfaces
export interface CountryDistribution {
  country: string;
  user_count: number;
}

export interface VerificationStatus {
  status: string;
  user_count: number;
}

export interface WalletStatus {
  wallet_status: string;
  user_count: number;
}

export interface PinStatus {
  pin_status: string;
  user_count: number;
}

export interface RegistrationTrend {
  date: string;
  registrations: number;
}

export interface MonthlyRegistration {
  year: number;
  month: number;
  registrations: number;
}

export interface UserDistributionData {
  country_distribution: CountryDistribution[];
  registration_trends: RegistrationTrend[];
  monthly_registrations: MonthlyRegistration[];
  verification_status: VerificationStatus[];
  wallet_status: WalletStatus[];
  pin_status: PinStatus[];
  total_users: number;
  recent_registrations: number;
  growth_rate: number;
}

// ============ Investor view-only summary ============

export interface InvestorShareLink {
  enabled: boolean;
  token?: string | null;
  share_url: string | null;
  path: string | null;
  message?: string | null;
}

export interface InvestorSummaryResponse {
  success: boolean;
  generated_at: string;
  days: number | "all";
  cluster: string;
  transactions: {
    available: boolean;
    message?: string;
    summary: TransactionMetricsSummary | null;
    by_day: TransactionMetricByDay[];
    by_type: TransactionMetricByType[];
    by_app: Array<{ label: string; count: number; volume_usd: number; fee_usd: number }>;
    by_provider: Array<{ label: string; count: number; volume_usd: number; fee_usd: number }>;
  };
  users: {
    available: boolean;
    total_users: number;
    recent_registrations_30d: number;
    growth_rate_pct: number;
    country_distribution: CountryDistribution[];
    registration_trends: RegistrationTrend[];
    verification_status: VerificationStatus[];
    wallet_status: WalletStatus[];
  };
  engagement: {
    available: boolean;
    summary: EngagementSummary | null;
    dau_series: EngagementDauPoint[];
  };
  recent_transactions: Array<{
    id: number;
    cluster: string;
    transaction_type: string;
    provider: string | null;
    app_called: string | null;
    input_token_symbol: string | null;
    input_amount_usd: number | null;
    output_token_symbol: string | null;
    output_amount_usd: number | null;
    platform_fee_usd: number | null;
    confirmed_at: string | null;
    created_at: string | null;
  }>;
}

export const getInvestorShareLink = async (): Promise<InvestorShareLink | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/investor-view`);
    if (!response.ok) {
      throw new Error(`Failed to fetch investor share link: ${response.statusText}`);
    }
    return (await response.json()) as InvestorShareLink;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export type OverviewSummaryDays = 7 | 30 | 90 | 365 | "all";

/** Strip copy/paste corruption (e.g. U+FFFD) so tokens are safe for HTTP headers. */
export const sanitizeOverviewToken = (raw: string): string => {
  let decoded = raw.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // keep raw trimmed value
  }
  return decoded.replace(/[^A-Za-z0-9_-]/g, "");
};

export const getInvestorSummary = async (
  token: string,
  days: OverviewSummaryDays = "all",
  cluster: TransactionMetricsCluster = "mainnet"
): Promise<InvestorSummaryResponse | null> => {
  try {
    const safeToken = sanitizeOverviewToken(token);
    if (!safeToken) {
      throw new Error("Missing or invalid overview token");
    }

    const params = new URLSearchParams({
      days: String(days),
      cluster,
    });
    const response = await fetch(`${API_BASE_URL}/overview/summary?${params.toString()}`, {
      headers: {
        "Content-Type": "application/json",
        "X-Overview-Token": safeToken,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        (errorData as { message?: string }).message ||
          `Failed to fetch overview summary: ${response.statusText}`
      );
    }

    return (await response.json()) as InvestorSummaryResponse;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export interface OverviewTransaction {
  id: number;
  cluster: string;
  transaction_type: string;
  status: string;
  provider: string | null;
  app_called: string | null;
  input_token_symbol: string | null;
  input_amount_usd: number | null;
  output_token_symbol: string | null;
  output_amount_usd: number | null;
  platform_fee_usd: number | null;
  confirmed_at: string | null;
  created_at: string | null;
}

export interface OverviewTransactionsResponse {
  success: boolean;
  data: OverviewTransaction[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export const getOverviewTransactions = async (
  token: string,
  filters: {
    days?: OverviewSummaryDays;
    cluster?: TransactionMetricsCluster;
    page?: number;
    per_page?: number;
  } = {}
): Promise<OverviewTransactionsResponse | null> => {
  try {
    const safeToken = sanitizeOverviewToken(token);
    if (!safeToken) {
      throw new Error("Missing or invalid overview token");
    }

    const params = new URLSearchParams({
      days: String(filters.days ?? "all"),
      cluster: filters.cluster ?? "mainnet",
    });
    if (filters.page) params.set("page", String(filters.page));
    if (filters.per_page) params.set("per_page", String(filters.per_page));

    const response = await fetch(
      `${API_BASE_URL}/overview/transactions?${params.toString()}`,
      {
        headers: {
          "Content-Type": "application/json",
          "X-Overview-Token": safeToken,
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        (errorData as { message?: string }).message ||
          `Failed to fetch overview transactions: ${response.statusText}`
      );
    }

    return (await response.json()) as OverviewTransactionsResponse;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// Get user distribution analytics
export const getUserDistributionAnalytics = async (): Promise<UserDistributionData | null> => {
  try {
    console.log("Fetching user distribution analytics from", `${API_BASE_URL}/user-analytics`);
    const response = await authenticatedFetch(`${API_BASE_URL}/user-analytics`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch user distribution analytics: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log("User distribution analytics data:", data);
    return data;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// User management interfaces
export interface User {
  id: number;
  username: string;
  phone_number: string;
  email?: string | null;
  country?: string | null;
  google_id?: string | null;
  wallet_address: string;
  wallet_type?: string | null;
  mpc_upgraded_at?: string | null;
  pin: string;
  verification_status?: string;
  last_active_at?: string | null;
  last_active_days?: number | null;
  active_device_count?: number;
  /** Most recently used device app version */
  app_version?: string | null;
  /** Distinct app versions across active devices */
  app_versions?: string[];
  created_at: string;
  updated_at: string;
}

export interface UsersResponse {
  users: User[];
  total: number;
  verified_count: number;
  wallet_users_count: number;
  pin_users_count: number;
  current_page: number;
  last_page: number;
  per_page: number;
}

export interface UsersFilters {
  search?: string;
  status?: string;
  wallet_status?: string;
  inactive_days?: number;
  page?: number;
  per_page?: number;
  sort_field?: string;
  sort_direction?: 'asc' | 'desc';
}

// Get all users and handle filtering/pagination on frontend
export const getUsers = async (filters: UsersFilters = {}): Promise<UsersResponse | null> => {
  try {
    // Just fetch all users from the simple endpoint
    const url = `${import.meta.env.VITE_API_BASE_URL}/fetch-users`;
    console.log("Fetching users from", url);
    
    const response = await authenticatedFetch(url);
    console.log("Response status:", response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Error response body:", errorText);
      throw new Error(`Failed to fetch users: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log("Users data:", data);
    
    // Transform the data to match our expected format
    let users = Array.isArray(data) ? data : [];
    
    // Apply search filter
    if (filters.search) {
      users = users.filter(user =>
        user.username?.toLowerCase().includes(filters.search!.toLowerCase()) ||
        user.phone_number?.includes(filters.search) ||
        user.email?.toLowerCase().includes(filters.search!.toLowerCase()) ||
        user.wallet_address?.toLowerCase().includes(filters.search.toLowerCase())
      );
    }
    
    // Apply status filter
    if (filters.status && filters.status !== 'all') {
      if (filters.status === 'verified') {
        users = users.filter(user => user.verification_status === 'verified');
      } else if (filters.status === 'pending') {
        users = users.filter(user => !user.verification_status || user.verification_status !== 'verified');
      }
    }
    
    // Apply wallet status filter
    if (filters.wallet_status && filters.wallet_status !== 'all') {
      if (filters.wallet_status === 'has_wallet') {
        users = users.filter(user => user.wallet_address && user.wallet_address !== '');
      } else if (filters.wallet_status === 'no_wallet') {
        users = users.filter(user => !user.wallet_address || user.wallet_address === '');
      }
    }

    if (filters.inactive_days) {
      users = users.filter(user =>
        (user.active_device_count ?? 0) > 0 &&
        typeof user.last_active_days === 'number' &&
        user.last_active_days >= filters.inactive_days!
      );
    }
    
    // Apply sorting
    if (filters.sort_field) {
      users.sort((a, b) => {
        const aValue = a[filters.sort_field as keyof typeof a];
        const bValue = b[filters.sort_field as keyof typeof b];
        
        if (filters.sort_direction === 'asc') {
          return aValue > bValue ? 1 : -1;
        } else {
          return aValue < bValue ? 1 : -1;
        }
      });
    }
    
    const total = users.length;
    const verified_count = users.filter(
      (user) => user.verification_status === 'verified'
    ).length;
    const wallet_users_count = users.filter(
      (user) => user.wallet_address && user.wallet_address !== ''
    ).length;
    const pin_users_count = users.filter(
      (user) => user.pin && user.pin !== ''
    ).length;
    const current_page = filters.page || 1;
    const per_page = filters.per_page || 10;
    const last_page = Math.ceil(total / per_page);
    
    // Apply pagination
    const startIndex = (current_page - 1) * per_page;
    const endIndex = startIndex + per_page;
    const paginatedUsers = users.slice(startIndex, endIndex);
    
    return {
      users: paginatedUsers,
      total,
      verified_count,
      wallet_users_count,
      pin_users_count,
      current_page,
      last_page,
      per_page
    };
  } catch (error) {
    console.error("getUsers error:", error);
    handleError(error);
    return null;
  }
};

// Get a single user by ID
export const getUser = async (id: number): Promise<User | null> => {
  try {
    console.log("Fetching user from", `${API_BASE_URL}/fetch-user/${id}`);
    const response = await authenticatedFetch(`${API_BASE_URL}/fetch-user/${id}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch user: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log("User data:", data);
    if (data?.status === 'failed') {
      return null;
    }
    return data;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// Create a new user
export const createUser = async (userData: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<User | null> => {
  try {
    console.log("Creating user:", userData);
    const response = await authenticatedFetch(`${API_BASE_URL}/create-user`, {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    
    if (!response.ok) {
      throw new Error(`Failed to create user: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log("Created user data:", data);
    toast.success('User created successfully');
    return data;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// Update user verification status
export const updateUserVerificationStatus = async (id: number, status: string): Promise<boolean> => {
  try {
    console.log("Updating user verification status:", { id, status });
    const response = await authenticatedFetch(`${API_BASE_URL}/update-user-verification`, {
      method: 'POST',
      body: JSON.stringify({ id, verification_status: status }),
    });
    
    if (!response.ok) {
      throw new Error(`Failed to update user verification status: ${response.statusText}`);
    }
    
    toast.success('User verification status updated successfully');
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

// ============ Jumia Orders (Admin) ============

export interface JumiaOrderUser {
  id: number;
  name: string;
  email: string;
}

export interface JumiaDeliveryAddress {
  id: number;
  full_name: string;
  phone_number: string;
  email?: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  full_address?: string;
}

export interface JumiaOrderItem {
  id: number;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  category?: string;
  brand?: string;
}

export interface JumiaOrderHistoryEntry {
  id: number;
  status: string;
  status_description?: string;
  timestamp: string;
  notes?: string;
}

export interface JumiaOrder {
  id: number;
  order_number: string;
  jumia_order_id?: string;
  status: string;
  total_amount: number;
  currency: string;
  payment_method?: string;
  payment_status: string;
  order_date: string;
  estimated_delivery_date?: string;
  notes?: string;
  tracking_number?: string;
  status_label?: string;
  payment_status_label?: string;
  formatted_total?: string;
  created_at: string;
  updated_at: string;
  delivery_address?: JumiaDeliveryAddress;
  order_items?: JumiaOrderItem[];
  order_history?: JumiaOrderHistoryEntry[];
  user?: JumiaOrderUser;
}

export interface JumiaOrdersResponse {
  success: boolean;
  data: JumiaOrder[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface JumiaOrderStats {
  total_orders: number;
  pending_orders: number;
  processing_orders: number;
  shipped_orders: number;
  delivered_orders: number;
  cancelled_orders: number;
  total_revenue: number;
}

export interface JumiaOrdersFilters {
  status?: string;
  payment_status?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

// Get all Jumia orders (admin)
export const getJumiaOrders = async (filters: JumiaOrdersFilters = {}): Promise<JumiaOrdersResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.payment_status) params.set('payment_status', filters.payment_status);
    if (filters.search) params.set('search', filters.search);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const url = `${API_BASE_URL}/admin/jumia/orders${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await authenticatedFetch(url);
    if (!response.ok) throw new Error(`Failed to fetch orders: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

// Get single Jumia order (admin)
export const getJumiaOrder = async (orderId: number): Promise<{ success: boolean; data: JumiaOrder } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/jumia/orders/${orderId}`);
    if (!response.ok) throw new Error(`Failed to fetch order: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

// Update Jumia order status (admin)
export const updateJumiaOrderStatus = async (
  orderId: number,
  payload: { status: string; status_description?: string; tracking_number?: string; notes?: string }
): Promise<{ success: boolean; message: string; data: JumiaOrder } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/jumia/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || `Failed to update order: ${response.statusText}`);
    toast.success('Order status updated');
    return data;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// Get Jumia order stats (admin)
export const getJumiaOrderStats = async (): Promise<JumiaOrderStats | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/jumia/orders/stats`);
    if (!response.ok) throw new Error(`Failed to fetch order stats: ${response.statusText}`);
    const json = await response.json();
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ Crossmint Orders (Admin) ============

export interface CrossmintShippingAddress {
  name?: string;
  line1?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface CrossmintOrder {
  id: number;
  order_number: string;
  crossmint_order_id: string | null;
  wallet_address: string;
  recipient_email: string | null;
  shipping_address: CrossmintShippingAddress | null;
  asin: string;
  status: string;
  total_amount: number | null;
  currency: string;
  payment_status: string;
  order_date: string;
  created_at: string;
  updated_at: string;
  source: string;
}

export interface CrossmintOrdersResponse {
  success: boolean;
  data: CrossmintOrder[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface CrossmintOrderStats {
  total_orders: number;
  pending_orders: number;
  delivered_orders: number;
  cancelled_orders: number;
}

export interface CrossmintOrdersFilters {
  status?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

export const getCrossmintOrders = async (filters: CrossmintOrdersFilters = {}): Promise<CrossmintOrdersResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.search) params.set('search', filters.search);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const url = `${API_BASE_URL}/admin/crossmint/orders${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await authenticatedFetch(url);
    if (!response.ok) throw new Error(`Failed to fetch Crossmint orders: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getCrossmintOrder = async (orderId: number): Promise<{ success: boolean; data: CrossmintOrder } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/crossmint/orders/${orderId}`);
    if (!response.ok) throw new Error(`Failed to fetch Crossmint order: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getCrossmintOrderStats = async (): Promise<CrossmintOrderStats | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/crossmint/orders/stats`);
    if (!response.ok) throw new Error(`Failed to fetch Crossmint order stats: ${response.statusText}`);
    const json = await response.json();
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateCrossmintOrderStatus = async (
  orderId: number,
  payload: { status: string; notes?: string }
): Promise<{ success: boolean; data: CrossmintOrder } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/crossmint/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`Failed to update Crossmint order status: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ Chowdeck Orders (Admin) ============

export interface ChowdeckOrderItem {
  id: number;
  menu_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  product_image_url?: string | null;
  modifiers?: Array<{ name?: string; option_name?: string; price?: number }> | null;
}

export interface ChowdeckOrderHistoryEntry {
  id: number;
  status: string;
  status_description?: string;
  timestamp: string;
  notes?: string;
  updated_by?: string;
}

export interface ChowdeckOrder {
  id: number;
  order_number: string;
  wallet_address: string;
  vendor_id: number;
  vendor_name?: string | null;
  place_id?: string | null;
  formatted_address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone_number?: string | null;
  customer_name?: string | null;
  status: string;
  total_amount: number;
  currency: string;
  payment_method?: string | null;
  payment_status: string;
  order_date: string;
  notes?: string | null;
  delivery_instructions?: string | null;
  delivery_fee?: number | null;
  tax_amount?: number | null;
  subtotal?: number | null;
  discount_amount?: number | null;
  amount_usd?: number | null;
  created_at: string;
  updated_at: string;
  order_items?: ChowdeckOrderItem[];
  order_history?: ChowdeckOrderHistoryEntry[];
  user?: JumiaOrderUser;
}

export interface ChowdeckOrdersResponse {
  success: boolean;
  data: ChowdeckOrder[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface ChowdeckOrderStats {
  total_orders: number;
  pending_orders: number;
  processing_orders: number;
  out_for_delivery_orders: number;
  delivered_orders: number;
  cancelled_orders: number;
  total_revenue: number;
}

export interface ChowdeckOrdersFilters {
  status?: string;
  payment_status?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

export const getChowdeckOrders = async (
  filters: ChowdeckOrdersFilters = {}
): Promise<ChowdeckOrdersResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.payment_status) params.set('payment_status', filters.payment_status);
    if (filters.search) params.set('search', filters.search);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const url = `${API_BASE_URL}/admin/chowdeck/orders${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await authenticatedFetch(url);
    if (!response.ok) throw new Error(`Failed to fetch Chowdeck orders: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getChowdeckOrder = async (
  orderId: number
): Promise<{ success: boolean; data: ChowdeckOrder } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/chowdeck/orders/${orderId}`);
    if (!response.ok) throw new Error(`Failed to fetch Chowdeck order: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateChowdeckOrderStatus = async (
  orderId: number,
  payload: {
    status: string;
    status_description?: string;
    payment_status?: string;
    notes?: string;
  }
): Promise<{ success: boolean; message: string; data: ChowdeckOrder } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/chowdeck/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || `Failed to update Chowdeck order: ${response.statusText}`);
    toast.success('Order status updated');
    return data;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getChowdeckOrderStats = async (): Promise<ChowdeckOrderStats | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/chowdeck/orders/stats`);
    if (!response.ok) throw new Error(`Failed to fetch Chowdeck order stats: ${response.statusText}`);
    const json = await response.json();
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ Admin Settings (Processing Fee) ============

export interface ProcessingFeeSettings {
  processing_fee_percent: string;
  processing_fee_fixed_ngn: string;
  processing_fee_fixed_usd: string;
  treasury_wallet_address: string;
  /** Helius RPC / DAS API key used by the wallet app */
  helius_api_key: string;
  delivery_fee_jumia_ngn: string;
  delivery_fee_crossmint_usd: string;
  /** Jupiter referral account pubkey for swap integrator fees */
  jupiter_referral_account: string;
  /** Basis points (50–255). Use 0 to disable Hey Solana swap fee. */
  jupiter_referral_fee_bps: string;
  /** PajCash onramp integrator fee in USDC (sent as businessUSDCFee). */
  pajcash_onramp_usdc_fee: string;
  /** PajCash offramp integrator fee in USDC (sent as businessUSDCFee). */
  pajcash_offramp_usdc_fee: string;
  /** Email address to notify when new bug reports arrive */
  bug_report_email: string;
  /** Email address to notify when users send support chat messages */
  support_inbox_email: string;
  /** Primary email for admin dashboard alerts (new users, transactions, etc.) */
  admin_notification_email: string;
  /** Send Meta URL button {{1}} parameter (1/0) */
  whatsapp_button_dynamic: string;
  /** Email admin when WhatsApp replies arrive (1/0) */
  whatsapp_reply_email_notify: string;
  /** redirect | suffix */
  whatsapp_button_mode: string;
  /** Meta dynamic button base URL before {{1}} */
  whatsapp_button_url_base: string;
  /** Secret path token for the view-only investor dashboard URL */
  investor_view_token: string;
  /** Outbound mail transport driver (smtp | sendmail | log | array) */
  mail_mailer: string;
  /** SMTP encryption: '' (none) | ssl (465) | tls (587) */
  mail_scheme: string;
  /** SMTP server host */
  mail_host: string;
  /** SMTP server port */
  mail_port: string;
  /** SMTP auth username */
  mail_username: string;
  /** SMTP auth password */
  mail_password: string;
  /** Global from address for outbound mail */
  mail_from_address: string;
  /** Global from display name for outbound mail */
  mail_from_name: string;
  /** Master switch for Hey Points (cashback earn + redeem in wallet). */
  hey_points_enabled: string;
  airtime_cashback_enabled: string;
  airtime_cashback_percent: string;
  airtime_cashback_min_purchase_ngn: string;
  airtime_cashback_max_points_per_txn: string;
  points_redeem_airtime_enabled: string;
  points_redeem_gas_enabled: string;
  points_max_redeem_percent_airtime: string;
  points_lamports_per_point: string;
  /** When on, points redemption uses backend-signed treasury Airbills checkout. */
  hey_points_treasury_enabled: string;
  /** Twitter / X link shown in welcome emails */
  email_twitter_url: string;
  /** Telegram link shown in welcome emails */
  email_telegram_url: string;
  /** Community link for the welcome email CTA */
  email_community_url: string;
}

export const getProcessingFeeSettings = async (): Promise<ProcessingFeeSettings | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/settings/processing-fee`);
    if (!response.ok) throw new Error(`Failed to fetch settings: ${response.statusText}`);
    const json = await response.json();
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ Admin Inbox Notifications ============

export type AdminInboxNotificationType =
  | 'new_user'
  | 'transaction'
  | 'support_message'
  | 'whatsapp_reply'
  | 'account_deletion'
  | 'email_received';

export interface AdminInboxNotification {
  id: number;
  type: AdminInboxNotificationType;
  title: string;
  body: string;
  link: string | null;
  payload: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export const getAdminInboxNotifications = async (options?: {
  unreadOnly?: boolean;
  limit?: number;
}): Promise<AdminInboxNotification[]> => {
  try {
    const params = new URLSearchParams();
    if (options?.unreadOnly) params.set('unread_only', '1');
    if (options?.limit) params.set('limit', String(options.limit));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/inbox/notifications${params.toString() ? `?${params.toString()}` : ''}`
    );
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || 'Failed to load notifications');
    return (json.data ?? []) as AdminInboxNotification[];
  } catch (error) {
    handleError(error);
    return [];
  }
};

export const getAdminInboxUnreadCount = async (): Promise<number> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/inbox/notifications/unread-count`
    );
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || 'Failed to load unread count');
    return json.data?.unread_count ?? 0;
  } catch {
    return 0;
  }
};

export const markAdminInboxNotificationRead = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/inbox/notifications/${id}/read`,
      { method: 'PATCH' }
    );
    return response.ok;
  } catch {
    return false;
  }
};

export const markAllAdminInboxNotificationsRead = async (): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/inbox/notifications/mark-all-read`,
      { method: 'POST' }
    );
    return response.ok;
  } catch {
    return false;
  }
};

// ============ Push notifications (Admin) ============

export interface PushRecipient {
  id: number;
  user_id: number | null;
  phone_number: string | null;
  username: string | null;
  device_type: "ios" | "android";
  app_version?: string | null;
  is_active: boolean;
  push_token_preview: string;
  last_used_at: string | null;
  last_active_days: number | null;
  updated_at: string | null;
}

export interface PushRecipientsFilters {
  search?: string;
  device_type?: "ios" | "android" | "all";
  app_version?: string;
  phone_number?: string;
  user_id?: number;
  active_only?: boolean;
  inactive_days?: number;
  page?: number;
  per_page?: number;
}

export interface PushRecipientsResponse {
  recipients: PushRecipient[];
  meta: {
    total: number;
    unique_phones: number;
    current_page: number;
    per_page: number;
    last_page: number;
  };
}

export interface PushPreviewResponse {
  device_count: number;
  user_count: number;
  ios_count: number;
  android_count: number;
}

export interface AdminSendPushPayload {
  title: string;
  body: string;
  app_version?: string;
  target: "all" | "filtered" | "selected";
  device_type?: "ios" | "android";
  search?: string;
  phone_number?: string;
  phone_numbers?: string[];
  user_ids?: number[];
  token_ids?: number[];
  active_only?: boolean;
  inactive_days?: number;
  data?: Record<string, unknown>;
}

export const getPushRecipients = async (
  filters: PushRecipientsFilters = {}
): Promise<PushRecipientsResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.device_type && filters.device_type !== "all") {
      params.set("device_type", filters.device_type);
    }
    if (filters.app_version) params.set("app_version", filters.app_version);
    if (filters.phone_number) params.set("phone_number", filters.phone_number);
    if (filters.user_id) params.set("user_id", String(filters.user_id));
    if (filters.active_only === false) params.set("active_only", "0");
    if (filters.inactive_days) params.set("inactive_days", String(filters.inactive_days));
    if (filters.page) params.set("page", String(filters.page));
    if (filters.per_page) params.set("per_page", String(filters.per_page));

    const url = `${API_BASE_URL}/admin/notifications/recipients${
      params.toString() ? `?${params.toString()}` : ""
    }`;
    const response = await authenticatedFetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch recipients: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export interface PushAppVersionsResponse {
  versions: string[];
  unknown_count: number;
}

export const getPushAppVersions = async (
  activeOnly = true
): Promise<PushAppVersionsResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (!activeOnly) params.set("active_only", "0");
    const url = `${API_BASE_URL}/admin/notifications/app-versions${
      params.toString() ? `?${params.toString()}` : ""
    }`;
    const response = await authenticatedFetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch app versions: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const previewAdminPush = async (
  payload: Omit<AdminSendPushPayload, "title" | "body">
): Promise<PushPreviewResponse | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/notifications/preview`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || `Preview failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const sendAdminPush = async (
  payload: AdminSendPushPayload
): Promise<{
  sent_count: number;
  queued_count: number;
  device_count: number;
  batch_key?: string;
} | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/notifications/send`,
      {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          data: payload.data ?? { type: "admin_broadcast" },
        }),
      }
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.message || `Send failed: ${response.statusText}`);
    }

    const queuedCount = Number(json.queued_count ?? 0);
    const sentCount = Number(json.sent_count ?? 0);
    const deviceCount = Number(json.device_count ?? 0) || queuedCount || sentCount;

    if (queuedCount > 0) {
      toast.success(`Queued for ${queuedCount} device(s) — cron will deliver shortly`);
    } else {
      toast.success(`Sent to ${sentCount} device(s)`);
    }

    return {
      sent_count: sentCount,
      queued_count: queuedCount,
      device_count: deviceCount,
      batch_key: json.batch_key,
    };
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ Notification Nudges (Admin) ============

export type NotificationNudgeAction =
  | { type: "route"; path: string }
  | { type: "external"; url: string };

export interface NotificationNudge {
  id: number;
  campaign_key: string;
  enabled: boolean;
  headline: string;
  highlight: string | null;
  body: string | null;
  image: string | null;
  ctaLabel: string | null;
  action: NotificationNudgeAction | null;
  priority: number;
  starts_at: string | null;
  ends_at: string | null;
  stats?: {
    shown: number;
    unique_viewers: number;
    dismissed: number;
    cta_clicks: number;
    cta_rate: number;
  };
  created_at: string | null;
  updated_at: string | null;
}

export interface NotificationNudgePayload {
  campaign_key?: string;
  is_active: boolean;
  headline: string;
  highlight?: string | null;
  body?: string | null;
  image_url?: string | null;
  cta_label?: string | null;
  action_type?: "route" | "external" | null;
  action_value?: string | null;
  priority?: number;
  starts_at?: string | null;
  ends_at?: string | null;
}

export interface NotificationNudgesResponse {
  success: boolean;
  data: NotificationNudge[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

const getNotificationNudgeErrorMessage = (
  json: { message?: string; errors?: Record<string, string[]> },
  fallback: string
) => {
  const firstValidationError = json.errors
    ? Object.values(json.errors).flat().find(Boolean)
    : null;
  return firstValidationError || json.message || fallback;
};

export const getNotificationNudges = async (
  filters: { search?: string; active?: boolean; page?: number; per_page?: number } = {}
): Promise<NotificationNudgesResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (typeof filters.active === "boolean") params.set("active", filters.active ? "1" : "0");
    if (filters.page) params.set("page", String(filters.page));
    if (filters.per_page) params.set("per_page", String(filters.per_page));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/notification-nudges${params.toString() ? `?${params.toString()}` : ""}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getNotificationNudgeErrorMessage(
          json,
          `Failed to fetch notification nudges: ${response.statusText}`
        )
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const createNotificationNudge = async (
  payload: NotificationNudgePayload
): Promise<NotificationNudge | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/notification-nudges`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getNotificationNudgeErrorMessage(json, `Failed to create nudge: ${response.statusText}`)
      );
    }
    toast.success("Notification nudge created");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getNotificationNudge = async (
  id: number
): Promise<{ success: boolean; data: NotificationNudge } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/notification-nudges/${id}`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getNotificationNudgeErrorMessage(json, `Failed to fetch nudge: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateNotificationNudge = async (
  id: number,
  payload: NotificationNudgePayload
): Promise<NotificationNudge | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/notification-nudges/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getNotificationNudgeErrorMessage(json, `Failed to update nudge: ${response.statusText}`)
      );
    }
    toast.success("Notification nudge updated");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteNotificationNudge = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/notification-nudges/${id}`, {
      method: "DELETE",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getNotificationNudgeErrorMessage(json, `Failed to delete nudge: ${response.statusText}`)
      );
    }
    toast.success("Notification nudge deleted");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

// ============ Scheduled push campaigns (Admin) ============

export type ScheduledPushScheduleType = "daily" | "weekly" | "interval";
export type ScheduledPushTarget = "all" | "filtered" | "inactive";

export interface ScheduledPushCampaign {
  id: number;
  name: string;
  campaign_key: string;
  is_active: boolean;
  title: string;
  body: string;
  link: string | null;
  schedule_type: ScheduledPushScheduleType;
  schedule_time: string | null;
  schedule_day: number | null;
  interval_minutes: number | null;
  target: ScheduledPushTarget;
  device_type: "ios" | "android" | null;
  inactive_days: number | null;
  search: string | null;
  cooldown_hours: number;
  max_recipients_per_run: number;
  starts_at: string | null;
  ends_at: string | null;
  last_run_at: string | null;
  next_run_at: string | null;
  stats?: {
    total_sends: number;
    unique_users: number;
    total_devices: number;
    last_sent_at: string | null;
  };
  created_at: string | null;
  updated_at: string | null;
}

export interface ScheduledPushCampaignPayload {
  name: string;
  campaign_key?: string;
  is_active: boolean;
  title: string;
  body: string;
  link?: string | null;
  schedule_type: ScheduledPushScheduleType;
  schedule_time?: string | null;
  schedule_day?: number | null;
  interval_minutes?: number | null;
  target: ScheduledPushTarget;
  device_type?: "ios" | "android" | null;
  inactive_days?: number | null;
  search?: string | null;
  cooldown_hours?: number;
  max_recipients_per_run?: number;
  starts_at?: string | null;
  ends_at?: string | null;
}

export interface ScheduledPushCampaignsResponse {
  success: boolean;
  data: ScheduledPushCampaign[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

const getScheduledPushErrorMessage = (
  json: { message?: string; errors?: Record<string, string[]> },
  fallback: string
) => {
  const firstValidationError = json.errors
    ? Object.values(json.errors).flat().find(Boolean)
    : null;
  return firstValidationError || json.message || fallback;
};

export const getScheduledPushCampaigns = async (
  filters: { search?: string; active?: boolean; page?: number; per_page?: number } = {}
): Promise<ScheduledPushCampaignsResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (typeof filters.active === "boolean") params.set("active", filters.active ? "1" : "0");
    if (filters.page) params.set("page", String(filters.page));
    if (filters.per_page) params.set("per_page", String(filters.per_page));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/scheduled-pushes${params.toString() ? `?${params.toString()}` : ""}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getScheduledPushErrorMessage(json, `Failed to fetch scheduled pushes: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const createScheduledPushCampaign = async (
  payload: ScheduledPushCampaignPayload
): Promise<ScheduledPushCampaign | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/scheduled-pushes`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getScheduledPushErrorMessage(json, `Failed to create campaign: ${response.statusText}`)
      );
    }
    toast.success("Scheduled push campaign created");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getScheduledPushCampaign = async (
  id: number
): Promise<{ success: boolean; data: ScheduledPushCampaign } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/scheduled-pushes/${id}`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getScheduledPushErrorMessage(json, `Failed to fetch campaign: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateScheduledPushCampaign = async (
  id: number,
  payload: Partial<ScheduledPushCampaignPayload>
): Promise<ScheduledPushCampaign | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/scheduled-pushes/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getScheduledPushErrorMessage(json, `Failed to update campaign: ${response.statusText}`)
      );
    }
    toast.success("Scheduled push campaign updated");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteScheduledPushCampaign = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/scheduled-pushes/${id}`, {
      method: "DELETE",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getScheduledPushErrorMessage(json, `Failed to delete campaign: ${response.statusText}`)
      );
    }
    toast.success("Scheduled push campaign deleted");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const previewScheduledPushCampaign = async (
  id: number
): Promise<PushPreviewResponse | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/scheduled-pushes/${id}/preview`, {
      method: "POST",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getScheduledPushErrorMessage(json, `Failed to preview campaign: ${response.statusText}`)
      );
    }
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const runScheduledPushCampaignNow = async (
  id: number,
  ignoreCooldown = false
): Promise<{ users: number; devices: number; skipped_cooldown: number } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/scheduled-pushes/${id}/run-now`, {
      method: "POST",
      body: JSON.stringify({ ignore_cooldown: ignoreCooldown }),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getScheduledPushErrorMessage(json, `Failed to run campaign: ${response.statusText}`)
      );
    }
    const users = json.data?.users ?? 0;
    const devices = json.data?.devices ?? 0;
    toast.success(`Sent to ${users} user(s), ${devices} device(s)`);
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ Push campaigns (Admin) ============

export type PushCampaignTarget = "all" | "filtered" | "selected";

export interface PushCampaign {
  id: number;
  name: string | null;
  campaign_key: string;
  status: "draft" | "sent";
  sent: boolean;
  title: string;
  body: string;
  link: string | null;
  target: PushCampaignTarget;
  device_type: "ios" | "android" | null;
  app_version: string | null;
  search: string | null;
  token_ids: number[];
  phone_numbers: string[];
  active_only: boolean;
  sent_at: string | null;
  device_count: number | null;
  user_count: number | null;
  stats?: {
    sent: number;
    opened: number;
    unique_openers: number;
    ctr_rate: number;
  };
  created_at: string | null;
  updated_at: string | null;
}

export interface PushCampaignPayload {
  name?: string | null;
  campaign_key?: string;
  title: string;
  body: string;
  link?: string | null;
  target: PushCampaignTarget;
  device_type?: "ios" | "android" | null;
  app_version?: string | null;
  search?: string | null;
  token_ids?: number[];
  phone_numbers?: string[];
  active_only?: boolean;
  send_now?: boolean;
}

export interface PushCampaignsResponse {
  success: boolean;
  data: PushCampaign[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export type PushQueueStatus = "queued" | "sent" | "failed";

export interface PushQueueItem {
  id: number;
  batch_key: string;
  push_campaign_id: number | null;
  title: string;
  body: string;
  phone_number: string | null;
  user_id: number | null;
  eas_project_id: string | null;
  push_token_preview: string;
  status: PushQueueStatus;
  error_message: string | null;
  sent_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface PushQueueStats {
  queued: number;
  sent: number;
  failed: number;
  total: number;
  batch_size: number;
  recent_failures: Array<{
    id: number;
    batch_key: string;
    title: string;
    error_message: string | null;
    updated_at: string | null;
  }>;
}

export interface PushQueueListResponse {
  success: boolean;
  data: PushQueueItem[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export const getPushQueueStats = async (): Promise<PushQueueStats | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/push-queue/stats`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.message || `Failed to fetch push queue stats: ${response.statusText}`);
    }
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getPushQueueItems = async (
  filters: {
    status?: PushQueueStatus | "all";
    search?: string;
    batch_key?: string;
    push_campaign_id?: number;
    page?: number;
    per_page?: number;
  } = {}
): Promise<PushQueueListResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== "all") params.set("status", filters.status);
    if (filters.search) params.set("search", filters.search);
    if (filters.batch_key) params.set("batch_key", filters.batch_key);
    if (filters.push_campaign_id) params.set("push_campaign_id", String(filters.push_campaign_id));
    if (filters.page) params.set("page", String(filters.page));
    if (filters.per_page) params.set("per_page", String(filters.per_page));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/push-queue${params.toString() ? `?${params.toString()}` : ""}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.message || `Failed to fetch push queue: ${response.statusText}`);
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const processPushQueue = async (
  limit?: number
): Promise<{ processed: number; sent: number; failed: number; remaining: number } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/push-queue/process`, {
      method: "POST",
      body: JSON.stringify(limit ? { limit } : {}),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.message || `Failed to process push queue: ${response.statusText}`);
    }
    toast.success(json.message ?? "Push queue processed");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

const getPushCampaignErrorMessage = (
  json: { message?: string; errors?: Record<string, string[]> },
  fallback: string
) => {
  const firstValidationError = json.errors
    ? Object.values(json.errors).flat().find(Boolean)
    : null;
  return firstValidationError || json.message || fallback;
};

export const getPushCampaigns = async (
  filters: { search?: string; status?: "draft" | "sent"; page?: number; per_page?: number } = {}
): Promise<PushCampaignsResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.status) params.set("status", filters.status);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.per_page) params.set("per_page", String(filters.per_page));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/push-campaigns${params.toString() ? `?${params.toString()}` : ""}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getPushCampaignErrorMessage(json, `Failed to fetch push campaigns: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const createPushCampaign = async (
  payload: PushCampaignPayload
): Promise<PushCampaign | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/push-campaigns`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getPushCampaignErrorMessage(json, `Failed to create push campaign: ${response.statusText}`)
      );
    }
    toast.success(json.message ?? "Push campaign saved");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getPushCampaign = async (
  id: number
): Promise<{ success: boolean; data: PushCampaign } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/push-campaigns/${id}`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getPushCampaignErrorMessage(json, `Failed to fetch push campaign: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updatePushCampaign = async (
  id: number,
  payload: Omit<PushCampaignPayload, "send_now">
): Promise<PushCampaign | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/push-campaigns/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getPushCampaignErrorMessage(json, `Failed to update push campaign: ${response.statusText}`)
      );
    }
    toast.success("Push campaign updated");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deletePushCampaign = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/push-campaigns/${id}`, {
      method: "DELETE",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getPushCampaignErrorMessage(json, `Failed to delete push campaign: ${response.statusText}`)
      );
    }
    toast.success("Push campaign deleted");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const sendPushCampaign = async (
  id: number
): Promise<{ sent_count: number; device_count: number; user_count: number } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/push-campaigns/${id}/send`, {
      method: "POST",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getPushCampaignErrorMessage(json, `Failed to send push campaign: ${response.statusText}`)
      );
    }
    const queued = json.data?.queued_count ?? 0;
    const sent = json.data?.sent_count ?? json.data?.device_count ?? 0;
    if (queued > 0) {
      toast.success(`Queued for ${queued} device(s) — cron will deliver shortly`);
    } else {
      toast.success(`Sent to ${sent} device(s)`);
    }
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ WhatsApp campaigns (Admin) ============

export interface WhatsAppCampaignSendLogRow {
  id: number;
  user_id: number | null;
  user_name: string | null;
  user_email: string | null;
  phone_number: string | null;
  status?: string | null;
  error_message: string | null;
  provider_message_id?: string | null;
  sent_at: string | null;
  delivered_at?: string | null;
  read_at?: string | null;
  updated_at: string | null;
  created_at: string | null;
}

export type WhatsAppCampaignFailedSend = WhatsAppCampaignSendLogRow;

export interface WhatsAppCampaignReply {
  id: number;
  whatsapp_campaign_id: number | null;
  campaign_key: string;
  event_type?: string;
  direction?: "inbound" | "outbound";
  phone_number: string | null;
  contact_name: string | null;
  message_type: string | null;
  text: string;
  provider_message_id: string | null;
  provider_timestamp: string | null;
  created_at: string | null;
}

export interface WhatsAppCampaign {
  id: number;
  name: string | null;
  campaign_key: string;
  status: "draft" | "sent";
  sent: boolean;
  message_mode: WhatsAppMessageMode;
  header: string | null;
  body: string;
  app_link: string | null;
  template_name: string | null;
  template_language: string | null;
  target: WhatsAppTargetMode;
  search: string | null;
  user_ids: number[];
  phone_numbers: string[];
  sent_at: string | null;
  recipient_count: number | null;
  stats?: {
    queued: number;
    accepted?: number;
    delivered: number;
    read?: number;
    failed: number;
    sent: number;
    link_clicks: number;
    replies?: number;
    unique_clickers: number;
    ctr_rate: number;
  };
  failed_sends?: WhatsAppCampaignFailedSend[];
  undelivered_sends?: WhatsAppCampaignSendLogRow[];
  replies?: WhatsAppCampaignReply[];
  created_at: string | null;
  updated_at: string | null;
}

export interface WhatsAppCampaignPayload {
  name?: string | null;
  campaign_key?: string;
  message_mode: WhatsAppMessageMode;
  header?: string | null;
  body: string;
  app_link?: string | null;
  template_name?: string | null;
  template_language?: string | null;
  target: WhatsAppTargetMode;
  search?: string | null;
  user_ids?: number[];
  phone_numbers?: string[];
  send_now?: boolean;
}

export interface WhatsAppCampaignsResponse {
  success: boolean;
  data: WhatsAppCampaign[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

const getWhatsAppCampaignErrorMessage = (
  json: { message?: string; errors?: Record<string, string[]> },
  fallback: string
) => {
  const firstValidationError = json.errors
    ? Object.values(json.errors).flat().find(Boolean)
    : null;
  return firstValidationError || json.message || fallback;
};

export const previewWhatsAppCampaign = async (
  payload: Omit<WhatsAppCampaignPayload, "send_now" | "body"> & { body?: string }
): Promise<{ recipient_count: number } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/whatsapp-campaigns/preview`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getWhatsAppCampaignErrorMessage(json, `Preview failed: ${response.statusText}`)
      );
    }
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getWhatsAppCampaigns = async (
  filters: { search?: string; status?: "draft" | "sent"; page?: number; per_page?: number } = {}
): Promise<WhatsAppCampaignsResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.status) params.set("status", filters.status);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.per_page) params.set("per_page", String(filters.per_page));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/whatsapp-campaigns${params.toString() ? `?${params.toString()}` : ""}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getWhatsAppCampaignErrorMessage(json, `Failed to fetch WhatsApp campaigns: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const createWhatsAppCampaign = async (
  payload: WhatsAppCampaignPayload
): Promise<WhatsAppCampaign | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/whatsapp-campaigns`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getWhatsAppCampaignErrorMessage(json, `Failed to create WhatsApp campaign: ${response.statusText}`)
      );
    }
    toast.success(json.message ?? "WhatsApp campaign saved");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getWhatsAppCampaign = async (
  id: number
): Promise<{ success: boolean; data: WhatsAppCampaign } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/whatsapp-campaigns/${id}`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getWhatsAppCampaignErrorMessage(json, `Failed to fetch WhatsApp campaign: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getWhatsAppReplies = async (
  filters: {
    campaign_id?: number;
    search?: string;
    page?: number;
    per_page?: number;
    include_outbound?: boolean;
  } = {}
): Promise<{
  success: boolean;
  data: WhatsAppCampaignReply[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
} | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.campaign_id) params.set("campaign_id", String(filters.campaign_id));
    if (filters.search) params.set("search", filters.search);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.per_page) params.set("per_page", String(filters.per_page));
    if (filters.include_outbound) params.set("include_outbound", "1");

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/whatsapp-campaigns/replies${params.toString() ? `?${params.toString()}` : ""}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getWhatsAppCampaignErrorMessage(json, `Failed to fetch WhatsApp replies: ${response.statusText}`)
      );
    }
    return {
      success: true,
      data: json.data ?? [],
      meta: json.meta ?? { current_page: 1, last_page: 1, per_page: 50, total: 0 },
    };
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const respondToWhatsAppReply = async (payload: {
  body: string;
  reply_event_id?: number;
  phone_number?: string;
}): Promise<WhatsAppCampaignReply | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/whatsapp-campaigns/replies/respond`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getWhatsAppCampaignErrorMessage(json, `Failed to send WhatsApp reply: ${response.statusText}`)
      );
    }
    toast.success(json.message ?? "WhatsApp reply sent");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteWhatsAppCampaign = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/whatsapp-campaigns/${id}`, {
      method: "DELETE",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getWhatsAppCampaignErrorMessage(json, `Failed to delete WhatsApp campaign: ${response.statusText}`)
      );
    }
    toast.success("WhatsApp campaign deleted");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const updateWhatsAppCampaign = async (
  id: number,
  payload: WhatsAppCampaignPayload
): Promise<WhatsAppCampaign | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/whatsapp-campaigns/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getWhatsAppCampaignErrorMessage(json, `Failed to update WhatsApp campaign: ${response.statusText}`)
      );
    }
    toast.success(json.message ?? "WhatsApp campaign updated");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const sendWhatsAppCampaign = async (
  id: number
): Promise<{
  queued_count: number;
  recipient_count: number;
  processed?: number;
  sent?: number;
  failed?: number;
} | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/whatsapp-campaigns/${id}/send`, {
      method: "POST",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getWhatsAppCampaignErrorMessage(json, `Failed to send WhatsApp campaign: ${response.statusText}`)
      );
    }
    toast.success(json.message ?? "WhatsApp campaign sent");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const retryFailedWhatsAppCampaign = async (
  id: number,
  sendLogIds?: number[]
): Promise<{
  requeued: number;
  processed?: number;
  sent?: number;
  failed?: number;
} | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/whatsapp-campaigns/${id}/retry-failed`,
      {
        method: "POST",
        body: JSON.stringify(sendLogIds?.length ? { send_log_ids: sendLogIds } : {}),
      }
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getWhatsAppCampaignErrorMessage(json, `Failed to retry WhatsApp sends: ${response.statusText}`)
      );
    }
    toast.success(json.message ?? "Failed sends retried");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ WhatsApp messages (legacy) ============

export type WhatsAppTargetMode = "all" | "filtered" | "selected";
export type WhatsAppMessageMode = "template" | "custom";

export interface AdminSendWhatsAppPayload {
  target: WhatsAppTargetMode;
  message_mode: WhatsAppMessageMode;
  header?: string;
  body?: string;
  app_link?: string;
  template_name?: string;
  template_language?: string;
  search?: string;
  user_ids?: number[];
  phone_numbers?: string[];
}

export interface AdminSendWhatsAppResponse {
  campaign_id?: number;
  queued_count: number;
  recipient_count?: number;
}

export const sendAdminWhatsApp = async (
  payload: AdminSendWhatsAppPayload
): Promise<AdminSendWhatsAppResponse | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/whatsapp/messages`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.message || `Queue failed: ${response.statusText}`);
    }

    const queuedCount = json.queued_count ?? json.recipient_count ?? 0;
    toast.success(`Queued ${queuedCount} WhatsApp message(s)`);
    return {
      campaign_id: json.campaign_id,
      queued_count: queuedCount,
      recipient_count: json.recipient_count,
    };
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ Email campaigns (Admin) ============

export type EmailTargetMode = "all" | "filtered" | "selected";

export interface EmailCampaign {
  id: number;
  mail_account_id?: number | null;
  name: string | null;
  campaign_key: string;
  status: "draft" | "sent";
  sent: boolean;
  subject: string;
  body: string;
  preview_text: string | null;
  cta_label: string | null;
  cta_url: string | null;
  target: EmailTargetMode;
  search: string | null;
  user_ids?: number[];
  emails?: string[];
  sent_at: string | null;
  recipient_count: number | null;
  stats?: {
    queued: number;
    delivered: number;
    failed: number;
    sent: number;
    link_clicks: number;
    unique_clickers: number;
    ctr_rate: number;
  };
  created_at?: string;
  updated_at?: string;
}

export interface EmailCampaignPayload {
  mail_account_id?: number | null;
  name?: string | null;
  subject: string;
  body: string;
  preview_text?: string | null;
  cta_label?: string | null;
  cta_url?: string | null;
  target: EmailTargetMode;
  search?: string | null;
  user_ids?: number[];
  emails?: string[];
  send_now?: boolean;
}

export interface EmailCampaignsResponse {
  success: boolean;
  data: EmailCampaign[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

const getEmailCampaignErrorMessage = (
  json: { message?: string; errors?: Record<string, string[]> },
  fallback: string
): string => {
  if (json.message) return json.message;
  const firstError = json.errors ? Object.values(json.errors).flat()[0] : undefined;
  return firstError ?? fallback;
};

export const previewEmailCampaign = async (
  payload: Pick<EmailCampaignPayload, "target" | "search" | "user_ids" | "emails">
): Promise<{ recipient_count: number } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/email-campaigns/preview`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getEmailCampaignErrorMessage(json, `Preview failed: ${response.statusText}`)
      );
    }
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getEmailCampaigns = async (
  params: { search?: string; status?: string; page?: number; per_page?: number } = {}
): Promise<EmailCampaignsResponse | null> => {
  try {
    const query = new URLSearchParams();
    if (params.search) query.set("search", params.search);
    if (params.status) query.set("status", params.status);
    if (params.page) query.set("page", String(params.page));
    if (params.per_page) query.set("per_page", String(params.per_page));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/email-campaigns${query.toString() ? `?${query}` : ""}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getEmailCampaignErrorMessage(json, `Failed to fetch email campaigns: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const createEmailCampaign = async (
  payload: EmailCampaignPayload
): Promise<EmailCampaign | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/email-campaigns`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getEmailCampaignErrorMessage(json, `Failed to create email campaign: ${response.statusText}`)
      );
    }
    toast.success(json.message ?? "Email campaign saved");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getEmailCampaign = async (
  id: number
): Promise<{ success: boolean; data: EmailCampaign } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/email-campaigns/${id}`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getEmailCampaignErrorMessage(json, `Failed to fetch email campaign: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteEmailCampaign = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/email-campaigns/${id}`, {
      method: "DELETE",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getEmailCampaignErrorMessage(json, `Failed to delete email campaign: ${response.statusText}`)
      );
    }
    toast.success("Email campaign deleted");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const sendEmailCampaign = async (
  id: number
): Promise<{ queued_count?: number; recipient_count?: number } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/email-campaigns/${id}/send`, {
      method: "POST",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getEmailCampaignErrorMessage(json, `Failed to queue email campaign: ${response.statusText}`)
      );
    }
    const count = json.data?.queued_count ?? json.data?.recipient_count ?? 0;
    toast.success(`Queued ${count} email(s)`);
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ Mail accounts + admin mailbox ============

export interface MailAccount {
  id: number;
  name: string;
  from_address: string;
  from_name: string | null;
  mailer: string;
  scheme: string;
  host: string | null;
  port: number | null;
  username: string | null;
  imap_host: string | null;
  imap_port: number | null;
  imap_encryption: string;
  imap_username: string | null;
  is_system_default: boolean;
  is_active: boolean;
  has_password: boolean;
  has_imap_password: boolean;
  has_imap: boolean;
  last_imap_synced_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface MailAccountPayload {
  name: string;
  from_address: string;
  from_name?: string | null;
  mailer?: string;
  scheme?: string;
  host?: string | null;
  port?: number | null;
  username?: string | null;
  password?: string | null;
  imap_host?: string | null;
  imap_port?: number | null;
  imap_encryption?: string | null;
  imap_username?: string | null;
  imap_password?: string | null;
  is_active?: boolean;
  is_system_default?: boolean;
}

export interface AdminMailMessage {
  id: number;
  mail_account_id: number;
  folder: "inbox" | "sent";
  direction: "inbound" | "outbound";
  message_uid: string | null;
  message_id: string | null;
  from_address: string | null;
  to_addresses: string[];
  cc_addresses: string[];
  bcc_addresses: string[];
  subject: string | null;
  snippet: string | null;
  body_text?: string | null;
  body_html?: string | null;
  received_at: string | null;
  sent_at: string | null;
  is_read: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AdminMailOutbox {
  id: number;
  mail_account_id: number;
  created_by: number | null;
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  body_html: string | null;
  body_text: string | null;
  status: "queued" | "sent" | "failed";
  error: string | null;
  sent_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AdminMailPreferences {
  default_mail_account_id: number | null;
  is_personal_default: boolean;
  system_default_mail_account_id: number | null;
}

export interface AdminDirectMailPayload {
  mail_account_id: number;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body_html?: string | null;
  body_text?: string | null;
  send_now?: boolean;
}

const getMailErrorMessage = (
  json: { message?: string; errors?: Record<string, string[]> },
  fallback: string
): string => {
  if (json.message) return json.message;
  const firstError = json.errors ? Object.values(json.errors).flat()[0] : undefined;
  return firstError ?? fallback;
};

export const getMailAccounts = async (): Promise<MailAccount[]> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail-accounts`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to fetch mail accounts: ${response.statusText}`));
    }
    return json.data ?? [];
  } catch (error) {
    handleError(error);
    return [];
  }
};

export const createMailAccount = async (
  payload: MailAccountPayload
): Promise<MailAccount | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail-accounts`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to create mail account: ${response.statusText}`));
    }
    toast.success(json.message ?? "Mail account created");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateMailAccount = async (
  id: number,
  payload: Partial<MailAccountPayload>
): Promise<MailAccount | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail-accounts/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to update mail account: ${response.statusText}`));
    }
    toast.success(json.message ?? "Mail account updated");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteMailAccount = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail-accounts/${id}`, {
      method: "DELETE",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to delete mail account: ${response.statusText}`));
    }
    toast.success(json.message ?? "Mail account deleted");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const setSystemDefaultMailAccount = async (id: number): Promise<MailAccount | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/mail-accounts/${id}/set-system-default`,
      { method: "POST" }
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to set system default: ${response.statusText}`));
    }
    toast.success(json.message ?? "System default updated");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const testMailAccountConnection = async (
  id: number | null,
  payload: Partial<MailAccountPayload> & { test_smtp?: boolean; test_imap?: boolean } = {}
): Promise<{ smtp?: { ok: boolean; message: string }; imap?: { ok: boolean; message: string } } | null> => {
  try {
    const url = id
      ? `${API_BASE_URL}/admin/mail-accounts/${id}/test-connection`
      : `${API_BASE_URL}/admin/mail-accounts/test-connection`;
    const response = await authenticatedFetch(url, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (json.data) {
        toast.error(json.message ?? "Connection test failed");
        return json.data;
      }
      throw new Error(getMailErrorMessage(json, `Connection test failed: ${response.statusText}`));
    }
    toast.success(json.message ?? "Connection tests passed");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getAdminMailPreferences = async (): Promise<AdminMailPreferences | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail/preferences`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to load mail preferences: ${response.statusText}`));
    }
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateAdminMailPreferences = async (
  default_mail_account_id: number | null
): Promise<AdminMailPreferences | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail/preferences`, {
      method: "PUT",
      body: JSON.stringify({ default_mail_account_id }),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to save mail preferences: ${response.statusText}`));
    }
    toast.success(json.message ?? "Mail preferences saved");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getAdminMailMessages = async (params: {
  account_id: number;
  folder?: "inbox" | "sent";
  page?: number;
  per_page?: number;
  search?: string;
}): Promise<{
  data: AdminMailMessage[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    unread: number;
  };
} | null> => {
  try {
    const query = new URLSearchParams();
    query.set("account_id", String(params.account_id));
    if (params.folder) query.set("folder", params.folder);
    if (params.page) query.set("page", String(params.page));
    if (params.per_page) query.set("per_page", String(params.per_page));
    if (params.search) query.set("search", params.search);

    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail/messages?${query}`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to fetch messages: ${response.statusText}`));
    }
    return { data: json.data ?? [], meta: json.meta };
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getAdminMailMessage = async (id: number): Promise<AdminMailMessage | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail/messages/${id}`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to fetch message: ${response.statusText}`));
    }
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const markAdminMailMessageRead = async (id: number): Promise<AdminMailMessage | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail/messages/${id}/read`, {
      method: "POST",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to mark message read: ${response.statusText}`));
    }
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const syncAdminMailInbox = async (
  account_id: number,
  limit = 50,
  folder: "inbox" | "sent" = "inbox"
): Promise<{ imported: number; skipped: number; folder?: string } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail/sync`, {
      method: "POST",
      body: JSON.stringify({ account_id, limit, folder }),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Mail sync failed: ${response.statusText}`));
    }
    const label = folder === "sent" ? "sent" : "inbox";
    toast.success(`Synced ${label} (${json.data?.imported ?? 0} new)`);
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const processAdminMailOutbox = async (params: {
  account_id?: number;
  limit?: number;
  retry_failed?: boolean;
} = {}): Promise<{
  processed: number;
  sent: number;
  failed: number;
  remaining: number;
  retried_failed?: number;
} | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail/outbox/process`, {
      method: "POST",
      body: JSON.stringify(params),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Outbox process failed: ${response.statusText}`));
    }
    const sent = json.data?.sent ?? 0;
    const failed = json.data?.failed ?? 0;
    toast.success(`Outbox: ${sent} sent, ${failed} failed`);
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const sendAdminDirectMail = async (
  payload: AdminDirectMailPayload
): Promise<AdminMailOutbox | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/mail/send`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to send email: ${response.statusText}`));
    }
    toast.success(json.message ?? "Email queued");
    return json.data?.outbox ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getAdminMailOutbox = async (params: {
  account_id?: number;
  status?: string;
  per_page?: number;
} = {}): Promise<{ data: AdminMailOutbox[]; meta: Record<string, number> } | null> => {
  try {
    const query = new URLSearchParams();
    if (params.account_id) query.set("account_id", String(params.account_id));
    if (params.status) query.set("status", params.status);
    if (params.per_page) query.set("per_page", String(params.per_page));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/mail/outbox${query.toString() ? `?${query}` : ""}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getMailErrorMessage(json, `Failed to fetch outbox: ${response.statusText}`));
    }
    return { data: json.data ?? [], meta: json.meta };
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateProcessingFeeSettings = async (
  payload: Partial<{
    processing_fee_percent: number;
    processing_fee_fixed_ngn: number;
    processing_fee_fixed_usd: number;
    treasury_wallet_address: string;
    helius_api_key: string;
    delivery_fee_jumia_ngn: number;
    delivery_fee_crossmint_usd: number;
    jupiter_referral_account: string;
    jupiter_referral_fee_bps: number;
    pajcash_onramp_usdc_fee: number;
    pajcash_offramp_usdc_fee: number;
    bug_report_email: string;
    support_inbox_email: string;
    admin_notification_email: string;
    hey_points_enabled?: '0' | '1';
    airtime_cashback_enabled?: '0' | '1';
    airtime_cashback_percent?: number;
    airtime_cashback_min_purchase_ngn?: number;
    airtime_cashback_max_points_per_txn?: number;
    points_redeem_airtime_enabled?: '0' | '1';
    points_redeem_gas_enabled?: '0' | '1';
    points_max_redeem_percent_airtime?: number;
    points_lamports_per_point?: number;
    hey_points_treasury_enabled?: '0' | '1';
    email_twitter_url?: string;
    email_telegram_url?: string;
    email_community_url?: string;
    whatsapp_button_dynamic?: '0' | '1';
    whatsapp_reply_email_notify?: '0' | '1';
    whatsapp_button_mode?: 'redirect' | 'suffix';
    whatsapp_button_url_base?: string;
    investor_view_token?: string;
    mail_mailer?: string;
    mail_scheme?: string;
    mail_host?: string;
    mail_port?: number;
    mail_username?: string;
    mail_password?: string;
    mail_from_address?: string;
    mail_from_name?: string;
  }>
): Promise<ProcessingFeeSettings | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/settings/processing-fee`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || `Failed to update settings: ${response.statusText}`);
    toast.success('Settings updated');
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ============ Bug Reports / Logs (Admin) ============

export type BugReportSeverity = 'critical' | 'warning' | 'info';
export type BugReportStatus = 'new' | 'pending' | 'fixed';
export type BugReportType = 'bug' | 'log';

export interface BugReportUser {
  id: number;
  name: string;
  email: string;
}

export interface BugReport {
  id: number;
  user_id: number | null;
  wallet_address: string | null;
  type: BugReportType;
  severity: BugReportSeverity;
  status: BugReportStatus;
  title: string;
  fingerprint?: string | null;
  summary: string | null;
  details: string | null;
  stack_trace: string | null;
  source: string | null;
  app_version: string | null;
  platform: string | null;
  device_info: string | null;
  metadata: Record<string, unknown> | null;
  resolved_at: string | null;
  resolved_by: number | null;
  resolver: BugReportUser | null;
  user: BugReportUser | null;
  created_at: string;
  updated_at: string;
}

export interface BugReportGroup {
  fingerprint: string;
  title: string | null;
  summary: string | null;
  type: BugReportType | null;
  source: string | null;
  severity: BugReportSeverity;
  status: BugReportStatus;
  occurrence_count: number;
  customers_affected: number;
  latest_report_id: number | null;
  first_seen_at: string | null;
  last_seen_at: string | null;
}

export interface BugReportGroupDetail extends BugReportGroup {
  occurrences: BugReport[];
}

export interface BugReportsFilters {
  status?: string;
  severity?: string;
  type?: string;
  source?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

export interface BugReportsResponse {
  success: boolean;
  data: BugReport[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface BugReportGroupsResponse {
  success: boolean;
  data: BugReportGroup[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface BugReportGroupResponse {
  success: boolean;
  data: BugReportGroupDetail;
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface BugReportStats {
  new: number;
  pending: number;
  fixed: number;
  total: number;
  open_critical: number;
  open_warning: number;
}

function bugReportFilterParams(filters: BugReportsFilters = {}): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.severity) params.set('severity', filters.severity);
  if (filters.type) params.set('type', filters.type);
  if (filters.source) params.set('source', filters.source);
  if (filters.search) params.set('search', filters.search);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.per_page) params.set('per_page', String(filters.per_page));
  return params;
}

export const getBugReports = async (
  filters: BugReportsFilters = {}
): Promise<BugReportsResponse | null> => {
  try {
    const params = bugReportFilterParams(filters);
    params.set('grouped', '0');
    const url = `${API_BASE_URL}/admin/bug-reports?${params.toString()}`;
    const response = await authenticatedFetch(url);
    if (!response.ok) throw new Error(`Failed to fetch bug reports: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getBugReportGroups = async (
  filters: BugReportsFilters = {}
): Promise<BugReportGroupsResponse | null> => {
  try {
    const params = bugReportFilterParams(filters);
    params.set('grouped', '1');
    const url = `${API_BASE_URL}/admin/bug-reports?${params.toString()}`;
    const response = await authenticatedFetch(url);
    if (!response.ok) throw new Error(`Failed to fetch bug groups: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getBugReportStats = async (): Promise<BugReportStats | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/bug-reports/stats`);
    if (!response.ok) throw new Error(`Failed to fetch bug report stats: ${response.statusText}`);
    const json = await response.json();
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getBugReportGroup = async (
  fingerprint: string,
  page = 1,
  perPage = 20
): Promise<BugReportGroupResponse | null> => {
  try {
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
    });
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/bug-reports/groups/${fingerprint}?${params.toString()}`
    );
    if (!response.ok) throw new Error(`Failed to fetch bug group: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateBugReportGroupStatus = async (
  fingerprint: string,
  status: BugReportStatus
): Promise<{ success: boolean; data: BugReportGroup } | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/bug-reports/groups/${fingerprint}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || `Failed to update group status: ${response.statusText}`);
    toast.success('Group status updated');
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteBugReportGroup = async (fingerprint: string): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/bug-reports/groups/${fingerprint}`,
      { method: 'DELETE' }
    );
    if (!response.ok) throw new Error(`Failed to delete bug group: ${response.statusText}`);
    toast.success('Bug group deleted');
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const bulkDeleteBugReportGroups = async (fingerprints: string[]): Promise<number> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/bug-reports/groups/bulk-delete`, {
      method: 'POST',
      body: JSON.stringify({ fingerprints }),
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || `Failed to delete bug groups: ${response.statusText}`);
    toast.success(json.message || 'Bug groups deleted');
    return json.deleted_count ?? fingerprints.length;
  } catch (error) {
    handleError(error);
    return 0;
  }
};

export const getBugReport = async (
  id: number
): Promise<{ success: boolean; data: BugReport } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/bug-reports/${id}`);
    if (!response.ok) throw new Error(`Failed to fetch bug report: ${response.statusText}`);
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateBugReportStatus = async (
  id: number,
  status: BugReportStatus
): Promise<{ success: boolean; data: BugReport } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/bug-reports/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || `Failed to update status: ${response.statusText}`);
    toast.success('Status updated');
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteBugReport = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/bug-reports/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error(`Failed to delete report: ${response.statusText}`);
    toast.success('Report deleted');
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const bulkDeleteBugReports = async (ids: number[]): Promise<number> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/bug-reports/bulk-delete`, {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || `Failed to delete reports: ${response.statusText}`);
    toast.success(json.message || 'Reports deleted');
    return json.deleted_count ?? ids.length;
  } catch (error) {
    handleError(error);
    return 0;
  }
};

export const clearBugReports = async (scope: 'fixed' | 'all'): Promise<number> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/bug-reports/clear`, {
      method: 'POST',
      body: JSON.stringify({ scope }),
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || `Failed to clear reports: ${response.statusText}`);
    toast.success(json.message || 'Reports cleared');
    return json.deleted_count ?? 0;
  } catch (error) {
    handleError(error);
    return 0;
  }
};

// ============ Account deletion requests ============

export type AccountDeletionStatus = 'pending' | 'processing' | 'completed' | 'rejected';

export interface AccountDeletionRequest {
  id: number;
  addressbook_id: number | null;
  username: string;
  phone_number: string | null;
  email: string | null;
  wallet_address: string | null;
  reason: string | null;
  status: AccountDeletionStatus;
  admin_notes: string | null;
  processed_by: number | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AccountDeletionRequestsResponse {
  success: boolean;
  data: AccountDeletionRequest[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface AccountDeletionStats {
  pending: number;
  processing: number;
  completed: number;
  rejected: number;
  total: number;
}

export const getAccountDeletionRequests = async (filters: {
  status?: string;
  search?: string;
  page?: number;
  per_page?: number;
} = {}): Promise<AccountDeletionRequestsResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.search) params.set('search', filters.search);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const url = `${API_BASE_URL}/admin/account-deletion-requests${
      params.toString() ? `?${params.toString()}` : ''
    }`;
    const response = await authenticatedFetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch deletion requests: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getAccountDeletionStats = async (): Promise<AccountDeletionStats | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/account-deletion-requests/stats`
    );
    if (!response.ok) {
      throw new Error(`Failed to fetch deletion stats: ${response.statusText}`);
    }
    const json = await response.json();
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateAccountDeletionStatus = async (
  id: number,
  status: AccountDeletionStatus,
  admin_notes?: string
): Promise<{ success: boolean; data: AccountDeletionRequest } | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/account-deletion-requests/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, admin_notes }),
      }
    );
    const json = await response.json();
    if (!response.ok) {
      throw new Error(json.message || `Failed to update request: ${response.statusText}`);
    }
    toast.success('Deletion request updated');
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

// ---- Support chat ----

export type SupportConversationStatus = 'open' | 'resolved' | 'closed';

export interface SupportConversation {
  id: number;
  addressbook_user_id?: number | null;
  phone_number?: string | null;
  wallet_address?: string | null;
  username?: string | null;
  status: SupportConversationStatus;
  last_message_preview?: string | null;
  last_message_at?: string | null;
  unread_admin_count: number;
  unread_user_count: number;
  created_at?: string;
  updated_at?: string;
}

export interface SupportMessage {
  id: number;
  conversation_id: number;
  sender_type: 'user' | 'admin';
  sender_admin_id?: number | null;
  body: string;
  attachment_url?: string | null;
  attachment_mime?: string | null;
  attachment_original_name?: string | null;
  has_attachment?: boolean;
  read_at?: string | null;
  created_at?: string;
  admin?: { id: number; name: string } | null;
}

export interface SupportConversationsResponse {
  data: SupportConversation[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    unread_total: number;
  };
}

export interface SupportConversationDetail {
  conversation: SupportConversation;
  messages: SupportMessage[];
  message?: SupportMessage;
}

export interface AddressbookUserSearchResult {
  id: number;
  username?: string | null;
  phone_number?: string | null;
  wallet_address?: string | null;
}

export const getSupportConversations = async (filters: {
  status?: string;
  search?: string;
  page?: number;
  per_page?: number;
} = {}): Promise<SupportConversationsResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.search) params.set('search', filters.search);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/support/conversations?${params.toString()}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(json.message || 'Failed to load support conversations');
    return json as SupportConversationsResponse;
  } catch (error) {
    handleError(error);
    return null;
  }
};

function normalizeSupportMessages(raw: unknown): SupportMessage[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    return Object.values(raw as Record<string, SupportMessage>);
  }
  return [];
}

export const getSupportConversation = async (
  id: number
): Promise<SupportConversationDetail> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/support/conversations/${id}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.message || 'Failed to load conversation');
    }
    const data = json.data as SupportConversationDetail;
    return {
      ...data,
      messages: normalizeSupportMessages(data?.messages),
    };
  } catch (error) {
    handleError(error);
    throw error;
  }
};

export const sendSupportAdminMessage = async (
  conversationId: number,
  body: string,
  attachment?: File | null
): Promise<SupportConversationDetail | null> => {
  try {
    let response: Response;
    const trimmed = body.trim();

    if (attachment) {
      const form = new FormData();
      if (trimmed) form.append('body', trimmed);
      form.append('attachment', attachment);
      response = await authenticatedFetch(
        `${API_BASE_URL}/admin/support/conversations/${conversationId}/messages`,
        { method: 'POST', body: form }
      );
    } else {
      response = await authenticatedFetch(
        `${API_BASE_URL}/admin/support/conversations/${conversationId}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ body: trimmed }),
        }
      );
    }

    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(json.message || 'Failed to send message');
    toast.success('Message sent');
    const payload = json.data as SupportConversationDetail;
    return {
      conversation: payload.conversation,
      messages: payload.message ? [payload.message] : [],
      message: payload.message,
    };
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const startSupportConversation = async (payload: {
  body: string;
  phone_number?: string;
  wallet_address?: string;
  user_id?: number;
  username?: string;
}): Promise<SupportConversationDetail | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/support/conversations/start`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(json.message || 'Failed to start conversation');
    toast.success('Conversation started');
    return json.data as SupportConversationDetail;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateSupportConversationStatus = async (
  conversationId: number,
  status: SupportConversationStatus
): Promise<SupportConversation | null> => {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/support/conversations/${conversationId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(json.message || 'Failed to update status');
    toast.success(`Marked as ${status}`);
    return json.data as SupportConversation;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const searchSupportUsers = async (
  search: string
): Promise<AddressbookUserSearchResult[]> => {
  try {
    const params = new URLSearchParams({ search });
    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/support/conversations/search-users?${params.toString()}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(json.message || 'Search failed');
    return (json.data ?? []) as AddressbookUserSearchResult[];
  } catch (error) {
    handleError(error);
    return [];
  }
};

// ============ App Registrations (Admin) ============

export type AppRegistrationStatus = "draft" | "published" | "disabled";
export type AppVisibility = "public" | "beta";

export interface AppToolParamOption {
  value: string;
  name: string;
}

export interface AppToolParam {
  name: string;
  type: string;
  label?: string;
  placeholder?: string;
  helper?: string;
  optional?: boolean;
  secure?: boolean;
  multiline?: boolean;
  options?: AppToolParamOption[];
}

export interface AppToolAction {
  type?: string;
  route?: string;
  action_id?: string;
  params?: AppToolParam[];
}

export interface AppToolDefinition {
  name: string;
  params?: AppToolParam[];
  action?: AppToolAction | null;
}

export interface AppRegistration {
  id: number;
  slug: string;
  name: string;
  category: string;
  short_description: string | null;
  description: string | null;
  website_url: string | null;
  tutorial_url: string | null;
  dashboard_route: string | null;
  icon_url: string | null;
  banner_url: string | null;
  icon_path?: string | null;
  banner_path?: string | null;
  tags: string[];
  description_images: string[];
  brand_colors: { primary?: string; secondary?: string } | null;
  tools: AppToolDefinition[];
  capability_ids: string[];
  status: AppRegistrationStatus;
  visibility?: AppVisibility;
  beta_allowlist?: string[];
  is_featured: boolean;
  is_new: boolean;
  sort_order: number;
  ratings: number;
  user_count: number;
  review_count: number;
  minimum_client_version: string | null;
  platforms: string[];
  published_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AppRegistrationPayload {
  slug?: string;
  name: string;
  category: string;
  short_description?: string | null;
  description?: string | null;
  website_url?: string | null;
  tutorial_url?: string | null;
  dashboard_route?: string | null;
  icon_url?: string | null;
  banner_url?: string | null;
  tags?: string[];
  description_images?: string[];
  brand_colors?: { primary?: string; secondary?: string } | null;
  tools?: AppToolDefinition[];
  capability_ids?: string[];
  status?: AppRegistrationStatus;
  visibility?: AppVisibility;
  beta_allowlist?: string[];
  is_featured?: boolean;
  is_new?: boolean;
  sort_order?: number;
  ratings?: number;
  minimum_client_version?: string | null;
  platforms?: string[];
}

export interface AppRegistrationsResponse {
  success: boolean;
  data: AppRegistration[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

const getAppRegistrationErrorMessage = (
  json: { message?: string; errors?: Record<string, string[]> },
  fallback: string
) => {
  const firstValidationError = json.errors
    ? Object.values(json.errors).flat().find(Boolean)
    : null;
  return firstValidationError || json.message || fallback;
};

export const getAppRegistrations = async (
  filters: {
    search?: string;
    status?: AppRegistrationStatus;
    category?: string;
    page?: number;
    per_page?: number;
  } = {}
): Promise<AppRegistrationsResponse | null> => {
  try {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.status) params.set("status", filters.status);
    if (filters.category) params.set("category", filters.category);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.per_page) params.set("per_page", String(filters.per_page));

    const response = await authenticatedFetch(
      `${API_BASE_URL}/admin/apps${params.toString() ? `?${params.toString()}` : ""}`
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getAppRegistrationErrorMessage(json, `Failed to fetch apps: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const createAppRegistration = async (
  payload: AppRegistrationPayload
): Promise<AppRegistration | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/apps`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getAppRegistrationErrorMessage(json, `Failed to create app: ${response.statusText}`)
      );
    }
    toast.success("App registration created");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const getAppRegistration = async (
  id: number
): Promise<{ success: boolean; data: AppRegistration } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/apps/${id}`);
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getAppRegistrationErrorMessage(json, `Failed to fetch app: ${response.statusText}`)
      );
    }
    return json;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateAppRegistration = async (
  id: number,
  payload: AppRegistrationPayload
): Promise<AppRegistration | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/apps/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getAppRegistrationErrorMessage(json, `Failed to update app: ${response.statusText}`)
      );
    }
    toast.success("App registration updated");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteAppRegistration = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/apps/${id}`, {
      method: "DELETE",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getAppRegistrationErrorMessage(json, `Failed to delete app: ${response.statusText}`)
      );
    }
    toast.success("App registration deleted");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const publishAppRegistration = async (id: number): Promise<AppRegistration | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/apps/${id}/publish`, {
      method: "POST",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getAppRegistrationErrorMessage(json, `Failed to publish app: ${response.statusText}`)
      );
    }
    toast.success("App published");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const disableAppRegistration = async (id: number): Promise<AppRegistration | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/apps/${id}/disable`, {
      method: "POST",
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getAppRegistrationErrorMessage(json, `Failed to disable app: ${response.statusText}`)
      );
    }
    toast.success("App disabled");
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const uploadAppRegistrationAsset = async (
  id: number,
  kind: "icon" | "banner",
  file: File
): Promise<AppRegistration | null> => {
  try {
    const formData = new FormData();
    formData.append("kind", kind);
    formData.append("file", file);

    const response = await authenticatedFetch(`${API_BASE_URL}/admin/apps/${id}/assets`, {
      method: "POST",
      body: formData,
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        getAppRegistrationErrorMessage(json, `Failed to upload ${kind}: ${response.statusText}`)
      );
    }
    toast.success(`${kind === "icon" ? "Icon" : "Banner"} uploaded`);
    return json.data ?? null;
  } catch (error) {
    handleError(error);
    return null;
  }
};


// --- Multiwallet catalog (KYC types + wallet types) ---

export type KycFieldKind = "text" | "number" | "date" | "select" | "image" | "document";

export interface AdminKycType {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  field_kind: KycFieldKind;
  validation?: Record<string, unknown> | null;
  example_image_path?: string | null;
  example_image_url?: string | null;
  provider_key?: string | null;
  status: string;
  sort_order: number;
  required?: boolean;
  pivot_sort_order?: number;
  created_at?: string;
  updated_at?: string;
}

export interface AdminWalletType {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  icon_path?: string | null;
  icon_url?: string | null;
  category: "crypto" | "fiat";
  network?: string | null;
  status: string;
  provider: string;
  provider_config?: Record<string, unknown> | null;
  allows_multiple: boolean;
  is_builtin: boolean;
  sort_order: number;
  kyc_types?: AdminKycType[];
  created_at?: string;
  updated_at?: string;
}

export const fetchKycTypes = async (): Promise<AdminKycType[]> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/kyc-types`);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Failed to fetch KYC types");
    }
    const data = await response.json();
    return data.kyc_types || [];
  } catch (error) {
    handleError(error);
    return [];
  }
};

export const createKycType = async (payload: {
  name: string;
  slug?: string;
  description?: string;
  field_kind: KycFieldKind;
  provider_key?: string | null;
  validation?: Record<string, unknown> | null;
  status?: string;
  sort_order?: number;
}): Promise<AdminKycType | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/kyc-types`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to create KYC type");
    toast.success(data.message || "KYC type created");
    return data.kyc_type as AdminKycType;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateKycType = async (
  id: number,
  payload: Partial<{
    name: string;
    slug: string;
    description: string | null;
    field_kind: KycFieldKind;
    provider_key: string | null;
    validation: Record<string, unknown> | null;
    status: string;
    sort_order: number;
  }>
): Promise<AdminKycType | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/kyc-types/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to update KYC type");
    toast.success(data.message || "KYC type updated");
    return data.kyc_type as AdminKycType;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteKycType = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/kyc-types/${id}`, {
      method: "DELETE",
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to delete KYC type");
    toast.success(data.message || "KYC type deleted");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const fetchWalletTypes = async (): Promise<AdminWalletType[]> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/wallet-types`);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Failed to fetch wallet types");
    }
    const data = await response.json();
    return data.wallet_types || [];
  } catch (error) {
    handleError(error);
    return [];
  }
};

export const createWalletType = async (payload: {
  name: string;
  slug?: string;
  description?: string;
  category: "crypto" | "fiat";
  network?: string | null;
  status?: string;
  provider?: string;
  provider_config?: Record<string, unknown> | null;
  allows_multiple?: boolean;
  sort_order?: number;
}): Promise<AdminWalletType | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/wallet-types`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to create wallet type");
    toast.success(data.message || "Wallet type created");
    return data.wallet_type as AdminWalletType;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updateWalletType = async (
  id: number,
  payload: Partial<{
    name: string;
    slug: string;
    description: string | null;
    category: "crypto" | "fiat";
    network: string | null;
    status: string;
    provider: string;
    provider_config: Record<string, unknown> | null;
    allows_multiple: boolean;
    sort_order: number;
  }>
): Promise<AdminWalletType | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/wallet-types/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to update wallet type");
    toast.success(data.message || "Wallet type updated");
    return data.wallet_type as AdminWalletType;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const deleteWalletType = async (id: number): Promise<boolean> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/wallet-types/${id}`, {
      method: "DELETE",
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to delete wallet type");
    toast.success(data.message || "Wallet type deleted");
    return true;
  } catch (error) {
    handleError(error);
    return false;
  }
};

export const syncWalletTypeKyc = async (
  id: number,
  kyc: Array<{ kyc_type_id: number; required?: boolean; sort_order?: number }>
): Promise<AdminWalletType | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/wallet-types/${id}/kyc`, {
      method: "PUT",
      body: JSON.stringify({ kyc }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to update KYC requirements");
    toast.success(data.message || "KYC requirements updated");
    return data.wallet_type as AdminWalletType;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export interface PajCashWebhookSettings {
  paj_configured: boolean;
  secret_configured: boolean;
  secret_hint: string | null;
  webhook_url: string;
  suggested_webhook_url: string;
  kyc_webhook_url: string;
  ramp_webhook_url: string;
  payment_webhook_url: string;
  kyc_callback_url: string;
}

export const fetchPajCashWebhookSettings = async (): Promise<PajCashWebhookSettings | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/pajcash/webhooks`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to load PajCash webhook settings");
    return data.data as PajCashWebhookSettings;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const updatePajCashWebhookSettings = async (payload: {
  webhook_url: string;
  webhook_secret?: string;
  apply_to_paj?: boolean;
}): Promise<PajCashWebhookSettings | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/pajcash/webhooks`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to save PajCash webhook settings");
    toast.success(data.message || "PajCash webhook settings saved");
    return data.data as PajCashWebhookSettings;
  } catch (error) {
    handleError(error);
    return null;
  }
};

export const testPajCashWebhook = async (
  type: "KYC" | "RAMP" | "PAYMENT"
): Promise<{ type: string; url?: string | null; delivered: boolean; error?: string | null } | null> => {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/admin/pajcash/webhooks/test`, {
      method: "POST",
      body: JSON.stringify({ type }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to test PajCash webhook");
    return data.data;
  } catch (error) {
    handleError(error);
    return null;
  }
};
