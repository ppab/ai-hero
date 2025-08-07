// Mock data generator for reports API
import {inventario} from './inventario.ts'


export const generateMockReportsData = (startDate: string, endDate: string) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

  // Generate daily data points
  const dailyMetrics = [];
  for (let i = 0; i <= daysDiff; i++) {
    const currentDate = new Date(start);
    currentDate.setDate(start.getDate() + i);
    const dateStr = currentDate.toISOString().split('T')[0];

    // Simulate realistic business metrics with some randomness and trends
    const baseRevenue = 15000 + Math.sin(i * 0.1) * 3000; // Trend with some cyclical pattern
    const seasonalMultiplier = 1 + Math.sin((i / daysDiff) * Math.PI * 2) * 0.3;

    dailyMetrics.push({
      date: dateStr,
      revenue: Math.round((baseRevenue * seasonalMultiplier + (Math.random() - 0.5) * 2000) * 100) / 100,
      orders: Math.floor(45 + Math.random() * 25 + Math.sin(i * 0.15) * 10),
      visitors: Math.floor(1200 + Math.random() * 400 + Math.sin(i * 0.12) * 200),
      conversionRate: Math.round((2.5 + Math.random() * 1.5 + Math.sin(i * 0.08) * 0.5) * 100) / 100,
      averageOrderValue: Math.round((280 + Math.random() * 80 + Math.sin(i * 0.11) * 30) * 100) / 100,
      newCustomers: Math.floor(15 + Math.random() * 12),
      returningCustomers: Math.floor(25 + Math.random() * 15),
      bounceRate: Math.round((35 + Math.random() * 15 + Math.sin(i * 0.09) * 5) * 100) / 100,
      pageViews: Math.floor(2800 + Math.random() * 800 + Math.sin(i * 0.13) * 400),
      sessionDuration: Math.round((180 + Math.random() * 60 + Math.sin(i * 0.07) * 30) * 100) / 100,
    });
  }

  // Product performance data
  const productPerformance = [
    {
      productId: "PRD-001",
      productName: "Premium Widget Pro",
      category: "Electronics",
      totalRevenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.25) * 100) / 100,
      unitsSold: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.15),
      averageRating: 4.3,
      reviewCount: 234,
      returnRate: 2.1,
      profitMargin: 35.5
    },
    {
      productId: "PRD-002",
      productName: "Standard Widget",
      category: "Electronics",
      totalRevenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.35) * 100) / 100,
      unitsSold: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.25),
      averageRating: 4.1,
      reviewCount: 567,
      returnRate: 3.2,
      profitMargin: 28.3
    },
    {
      productId: "PRD-003",
      productName: "Widget Accessories Pack",
      category: "Accessories",
      totalRevenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.20) * 100) / 100,
      unitsSold: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.30),
      averageRating: 4.5,
      reviewCount: 189,
      returnRate: 1.8,
      profitMargin: 45.2
    },
    {
      productId: "PRD-004",
      productName: "Budget Widget Lite",
      category: "Electronics",
      totalRevenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.20) * 100) / 100,
      unitsSold: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.30),
      averageRating: 3.8,
      reviewCount: 445,
      returnRate: 4.1,
      profitMargin: 22.7
    }
  ];

  // Customer segments
  const customerSegments = [
    {
      segment: "VIP Customers",
      customerCount: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.newCustomers, 0) * 0.05),
      totalRevenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.40) * 100) / 100,
      averageOrderValue: 850.75,
      orderFrequency: 4.2,
      lifetimeValue: 3200.50
    },
    {
      segment: "Regular Customers",
      customerCount: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.newCustomers, 0) * 0.25),
      totalRevenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.35) * 100) / 100,
      averageOrderValue: 425.30,
      orderFrequency: 2.8,
      lifetimeValue: 1250.85
    },
    {
      segment: "Occasional Buyers",
      customerCount: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.newCustomers, 0) * 0.45),
      totalRevenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.20) * 100) / 100,
      averageOrderValue: 180.45,
      orderFrequency: 1.2,
      lifetimeValue: 285.75
    },
    {
      segment: "One-time Buyers",
      customerCount: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.newCustomers, 0) * 0.25),
      totalRevenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.05) * 100) / 100,
      averageOrderValue: 95.20,
      orderFrequency: 1.0,
      lifetimeValue: 95.20
    }
  ];

  // Marketing channels
  const marketingChannels = [
    {
      channel: "Organic Search",
      visitors: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.visitors, 0) * 0.35),
      conversions: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.32),
      revenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.30) * 100) / 100,
      cost: 0,
      roas: "∞", // Return on Ad Spend
      conversionRate: 3.2
    },
    {
      channel: "Paid Search",
      visitors: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.visitors, 0) * 0.25),
      conversions: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.28),
      revenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.32) * 100) / 100,
      cost: 8500.00,
      roas: 4.2,
      conversionRate: 4.1
    },
    {
      channel: "Social Media",
      visitors: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.visitors, 0) * 0.20),
      conversions: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.18),
      revenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.20) * 100) / 100,
      cost: 3200.00,
      roas: 2.8,
      conversionRate: 2.8
    },
    {
      channel: "Email Marketing",
      visitors: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.visitors, 0) * 0.15),
      conversions: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.15),
      revenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.15) * 100) / 100,
      cost: 800.00,
      roas: 7.5,
      conversionRate: 3.8
    },
    {
      channel: "Direct Traffic",
      visitors: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.visitors, 0) * 0.05),
      conversions: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.07),
      revenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.03) * 100) / 100,
      cost: 0,
      roas: "∞",
      conversionRate: 5.2
    }
  ];

  // Geographic performance
  const geographicPerformance = [
    {
      region: "North America",
      country: "United States",
      revenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.45) * 100) / 100,
      orders: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.42),
      customers: Math.floor((dailyMetrics.reduce((sum, day) => sum + day.newCustomers, 0) + dailyMetrics.reduce((sum, day) => sum + day.returningCustomers, 0)) * 0.40)
    },
    {
      region: "Europe",
      country: "United Kingdom",
      revenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.25) * 100) / 100,
      orders: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.28),
      customers: Math.floor((dailyMetrics.reduce((sum, day) => sum + day.newCustomers, 0) + dailyMetrics.reduce((sum, day) => sum + day.returningCustomers, 0)) * 0.30)
    },
    {
      region: "North America",
      country: "Canada",
      revenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.15) * 100) / 100,
      orders: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.15),
      customers: Math.floor((dailyMetrics.reduce((sum, day) => sum + day.newCustomers, 0) + dailyMetrics.reduce((sum, day) => sum + day.returningCustomers, 0)) * 0.15)
    },
    {
      region: "Europe",
      country: "Germany",
      revenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.10) * 100) / 100,
      orders: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.10),
      customers: Math.floor((dailyMetrics.reduce((sum, day) => sum + day.newCustomers, 0) + dailyMetrics.reduce((sum, day) => sum + day.returningCustomers, 0)) * 0.10)
    },
    {
      region: "Asia Pacific",
      country: "Australia",
      revenue: Math.round((dailyMetrics.reduce((sum, day) => sum + day.revenue, 0) * 0.05) * 100) / 100,
      orders: Math.floor(dailyMetrics.reduce((sum, day) => sum + day.orders, 0) * 0.05),
      customers: Math.floor((dailyMetrics.reduce((sum, day) => sum + day.newCustomers, 0) + dailyMetrics.reduce((sum, day) => sum + day.returningCustomers, 0)) * 0.05)
    }
  ];

  // Summary metrics
  const totalRevenue = dailyMetrics.reduce((sum, day) => sum + day.revenue, 0);
  const totalOrders = dailyMetrics.reduce((sum, day) => sum + day.orders, 0);
  const totalVisitors = dailyMetrics.reduce((sum, day) => sum + day.visitors, 0);
  const avgConversionRate = dailyMetrics.reduce((sum, day) => sum + day.conversionRate, 0) / dailyMetrics.length;
  const avgOrderValue = totalRevenue / totalOrders;

  return {
    metadata: {
      startDate,
      endDate,
      totalDays: daysDiff + 1,
      generatedAt: new Date().toISOString()
    },
    summary: {
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalOrders,
      totalVisitors,
      averageConversionRate: Math.round(avgConversionRate * 100) / 100,
      averageOrderValue: Math.round(avgOrderValue * 100) / 100,
      totalNewCustomers: dailyMetrics.reduce((sum, day) => sum + day.newCustomers, 0),
      totalReturningCustomers: dailyMetrics.reduce((sum, day) => sum + day.returningCustomers, 0),
      averageBounceRate: Math.round((dailyMetrics.reduce((sum, day) => sum + day.bounceRate, 0) / dailyMetrics.length) * 100) / 100,
      averageSessionDuration: Math.round((dailyMetrics.reduce((sum, day) => sum + day.sessionDuration, 0) / dailyMetrics.length) * 100) / 100
    },
    dailyMetrics,
    productPerformance,
    customerSegments,
    marketingChannels,
    geographicPerformance
  };
};

// Example usage for your fetch function:
export const mockFetchReports = async (query: string) => {
  // Parse query parameters
  const params = new URLSearchParams(query);
  const startDate = params.get('startDate') || '2024-01-01';
  const endDate = params.get('endDate') || '2024-01-31';

  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));

  return {
    ok: true,
    json: async () =>inventario
  };
};

// TypeScript types for the mock data structure
export interface DailyMetric {
  date: string;
  revenue: number;
  orders: number;
  visitors: number;
  conversionRate: number;
  averageOrderValue: number;
  newCustomers: number;
  returningCustomers: number;
  bounceRate: number;
  pageViews: number;
  sessionDuration: number;
}

export interface ProductPerformance {
  productId: string;
  productName: string;
  category: string;
  totalRevenue: number;
  unitsSold: number;
  averageRating: number;
  reviewCount: number;
  returnRate: number;
  profitMargin: number;
}

export interface CustomerSegment {
  segment: string;
  customerCount: number;
  totalRevenue: number;
  averageOrderValue: number;
  orderFrequency: number;
  lifetimeValue: number;
}

export interface MarketingChannel {
  channel: string;
  visitors: number;
  conversions: number;
  revenue: number;
  cost: number;
  roas: number | string;
  conversionRate: number;
}

export interface GeographicPerformance {
  region: string;
  country: string;
  revenue: number;
  orders: number;
  customers: number;
}

export interface MockReportsData {
  metadata: {
    startDate: string;
    endDate: string;
    totalDays: number;
    generatedAt: string;
  };
  summary: {
    totalRevenue: number;
    totalOrders: number;
    totalVisitors: number;
    averageConversionRate: number;
    averageOrderValue: number;
    totalNewCustomers: number;
    totalReturningCustomers: number;
    averageBounceRate: number;
    averageSessionDuration: number;
  };
  dailyMetrics: DailyMetric[];
  productPerformance: ProductPerformance[];
  customerSegments: CustomerSegment[];
  marketingChannels: MarketingChannel[];
  geographicPerformance: GeographicPerformance[];
}