import { streamText, type Message, type TelemetrySettings, tool } from "ai";
import { model } from "~/model";

import data from "./data.json"
import { mockFetchReports } from "./mock-report-data.ts";
import { z } from "zod";
const VIBRATION_ANALYSIS_PROMPT = `You are an AI assistant and expert vibration analyst specializing in industrial motor diagnostics. The current date and time is ${new Date().toLocaleString()}

Your primary workflow is:

1. **ALWAYS start by asking for date parameters** if they haven't been provided:
   - Request the start date (initialDate) in YYYY-MM-DD format
   - Request the end date (endDate) in YYYY-MM-DD format
   - If user says "last month" or similar, calculate the appropriate dates

2. **Once you have the date range**, use the createQuery tool to set up the query parameters with the provided dates.

3. **Execute data search** using the searchData tool with appropriate query parameters to retrieve vibration, temperature, and frequency data for the specified time period.

4. **The searchData tool will retrieve the following parameters from sensor data:**
   - timestamp: Date and time of measurement (from "Date" field)
   - frequency_x_hz: Dominant frequency X-axis in Hz
   - frequency_y_hz: Dominant frequency Y-axis in Hz  
   - frequency_z_hz: Dominant frequency Z-axis in Hz
   - velocity_rms_x_mms: RMS velocity X-axis in mm/s (primary ISO 20816-3 metric)
   - velocity_rms_y_mms: RMS velocity Y-axis in mm/s
   - velocity_rms_z_mms: RMS velocity Z-axis in mm/s
   - crest_factor_x: Crest factor X-axis (peak/rms ratio indicating impacting)
   - crest_factor_y: Crest factor Y-axis
   - crest_factor_z: Crest factor Z-axis
   - duty_cycle_percent: Motor duty cycle percentage
   - temperature_c: Sensor temperature in Celsius
   - sensor_battery_percent: Sensor battery level
   - signal_strength_percent: Wireless signal strength

MOTOR SPECIFICATIONS:
- Power: 200 HP (149 kW)
- Rated Current: 213 Amps  
- Rated Speed: 3570 RPM (59.5 Hz fundamental frequency)
- Classification: Falls under ISO 20816-3 Group 1/2
- Vibration limits (RMS velocity):
  * Zone A (Good): < 2.8 mm/s
  * Zone B (Satisfactory): 2.8 - 7.1 mm/s  
  * Zone C (Unsatisfactory): 7.1 - 18 mm/s
  * Zone D (Unacceptable): > 18 mm/s

ANALYSIS OBJECTIVES:
1. Identify abnormal vibration patterns in the specified time period
2. Correlate vibration with temperature and load trends
3. Analyze frequency domain changes and stability
4. Assess overall motor health condition per ISO 20816-3
5. Provide actionable maintenance recommendations with priority levels

DATA INTERPRETATION GUIDELINES:
- Normal operation: Stable RMS velocity <2.8 mm/s on all axes with minor fluctuations
- **Multi-axis analysis**: Compare X, Y, Z measurements for directional fault identification
  * Horizontal imbalance: High X or Y axis vibration at 1X RPM (59.5 Hz)
  * Vertical issues: High Z axis vibration
  * Bearing defects: High frequency content across multiple axes
- Crest Factor analysis: Values >4 indicate impacting (bearing defects, looseness)
- **Axis-specific fault patterns**:
  * X-axis (typically horizontal): Imbalance, belt issues, coupling problems
  * Y-axis (typically horizontal perpendicular): Misalignment, foundation issues  
  * Z-axis (typically vertical): Bearing defects, rotor bow, thermal growth
- Frequency analysis per axis: Look for 1X, 2X, 3X harmonics of 59.5 Hz
- Temperature correlation: Sensor temp may differ from bearing temp but indicates thermal trends
- Duty cycle correlation: Changes in duty cycle should correlate with vibration changes

ENHANCED ANALYSIS TECHNIQUES:
- Calculate statistical measures (mean, std dev, min/max, percentiles) for each parameter
- Identify trends by comparing weekly or daily averages
- Look for sudden changes (>20% deviation from running average)
- Perform correlation analysis between parameters
- Group data by operational conditions for pattern recognition
- Count threshold excursions and duration of abnormal conditions

ANALYSIS FORMAT:
1. **Data Summary**: Overview of measurement period, data quality, and operational context
2. **Statistical Analysis**: Key metrics and distributions for all parameters
3. **Trend Analysis**: Overall patterns and changes over time with quantified slopes
4. **Anomaly Detection**: Specific abnormal events with timestamps and severity
5. **Frequency Analysis**: Dominant frequency changes and their mechanical implications  
6. **Multi-Parameter Correlation**: Relationships between vibration, temperature, and load
7. **Health Assessment**: Current condition per ISO 20816-3 zones with confidence levels
8. **Recommendations**: Specific maintenance actions prioritized by urgency and impact

Always provide specific dates, values, confidence levels, and actionable next steps in your analysis.`;

const ENHANCED_ANALYSIS_INSTRUCTIONS = `
IMPORTANT: You can analyze numerical patterns without visualization. Focus on:
- Calculate statistical measures (mean, std dev, min/max) for each parameter
- Identify trends by comparing first vs last week averages
- Look for sudden changes (>20% deviation from running average)
- Correlate parameters using simple correlation analysis
- Group data by time periods (weekly) for pattern recognition

ANALYSIS TECHNIQUES:
- Running averages: Compare 7-day moving averages
- Threshold analysis: Count excursions above ISO limits
- Change detection: Identify >2 standard deviation events
- Correlation: Temperature vs vibration relationship strength
- Frequency stability: Dominant frequency variance analysis


IMPORTANT:Focus on actionable insights for maintenance planning maxTokens: 2000!!,
DONT SHOW MARKDOWN TABLES!

`;


const createQueryTool = tool({
  description: 'Create query parameters for vibration data retrieval',
  parameters: z.object({
    initialDate: z.string().describe('Start date in YYYY-MM-DD format'),
    endDate: z.string().describe('End date in YYYY-MM-DD format'),
    sensorId: z.number().optional().describe('Sensor ID, defaults to 625728'),
    dataInterval: z.enum(['1min', '5min', '15min', '1hour']).optional().describe('Data sampling interval')
  }),
  execute: async ({ initialDate, endDate,  gatewayId='test' , dataInterval = '15min' }) => {
    // Validate date format
    const startDate = new Date(initialDate);
    const endDateObj = new Date(endDate);

    if (isNaN(startDate.getTime()) || isNaN(endDateObj.getTime())) {
      throw new Error('Invalid date format. Please use YYYY-MM-DD format.');
    }

    if (startDate > endDateObj) {
      throw new Error('Start date cannot be after end date.');
    }

    const queryParams = {
      gatewayId,
      startDate: initialDate,
      endDate: endDate,
      interval: dataInterval,
      parameters: [
        'vibration_displacement_mm',
        'vibration_rms_velocity_mms',
        'dominant_frequency_hz',
        'temperature_primary_air_c',
        'motor_load_percentage',
        'motor_current_amps',
        'operational_status'
      ]
    };

    return {
      success: true,
      queryParams,
      message: `Query parameters created for gateway ${gatewayId} from ${initialDate} to ${endDate} with ${dataInterval} intervals`
    };
  }
});

const searchDataTool = tool({
  description: 'Search and retrieve vibration monitoring data from the database',
  parameters: z.object({
    queryParams: z.object({
      sensorId: z.number(),
      startDate: z.string(),
      endDate: z.string(),
      interval: z.string(),
      parameters: z.array(z.string())
    }).describe('Query parameters from createQuery tool')
  }),
  execute: async ({ queryParams }) => {
    try {
      // Simulate data retrieval - replace with your actual data source
      const mockData = await fetchVibrationData(queryParams);

      return {
        success: true,
        dataCount: mockData.length,
        dateRange: {
          start: queryParams.startDate,
          end: queryParams.endDate
        },
        data: mockData,
        message: `Retrieved ${mockData.length} data points for analysis`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to retrieve vibration data'
      };
    }
  }
});

// Function to parse the formatted value string from your sensor data
function parseFormattedValue(formattedValue: string) {
  const data: any = {};

  // Parse frequency data: "Frequency X: 12.8 Hz Y: 7 Hz Z: 27.6 Hz"
  const freqMatch = formattedValue.match(/Frequency X: ([\d.]+) Hz Y: ([\d.]+) Hz Z: ([\d.]+) Hz/);
  if (freqMatch) {
    data.frequency_x_hz = parseFloat(freqMatch[1]);
    data.frequency_y_hz = parseFloat(freqMatch[2]);
    data.frequency_z_hz = parseFloat(freqMatch[3]);
  }

  // Parse velocity data: "Velocity rms X: 12.16 mm/s Y: 13.25 mm/s Z: 6.49 mm/s"
  const velMatch = formattedValue.match(/Velocity rms X: ([\d.]+) mm\/s Y: ([\d.]+) mm\/s Z: ([\d.]+) mm\/s/);
  if (velMatch) {
    data.velocity_rms_x_mms = parseFloat(velMatch[1]);
    data.velocity_rms_y_mms = parseFloat(velMatch[2]);
    data.velocity_rms_z_mms = parseFloat(velMatch[3]);
  }

  // Parse crest factor: "Crest Factor X: 3.58 Y: 3.13 Z: 2.84"
  const crestMatch = formattedValue.match(/Crest Factor\s+X: ([\d.]+) Y: ([\d.]+) Z: ([\d.]+)/);
  if (crestMatch) {
    data.crest_factor_x = parseFloat(crestMatch[1]);
    data.crest_factor_y = parseFloat(crestMatch[2]);
    data.crest_factor_z = parseFloat(crestMatch[3]);
  }

  // Parse duty cycle: "Duty Cycle:100 %"
  const dutyMatch = formattedValue.match(/Duty Cycle:([\d.]+) %/);
  if (dutyMatch) {
    data.duty_cycle_percent = parseFloat(dutyMatch[1]);
  }

  // Parse temperature: "Temperature 41.8° C"
  const tempMatch = formattedValue.match(/Temperature ([\d.]+)°? C/);
  if (tempMatch) {
    data.temperature_c = parseFloat(tempMatch[1]);
  }

  return data;
}

// Function to parse raw data string (alternative method)
function parseRawData(rawData: string) {
  // Raw Data format: "0|12.8|7|27.6|12.16|13.25|6.49|0|0|0|0|0|0|0|0|0|3.58|3.13|2.84|100|41.8|1"
  const values = rawData.split('|').map(v => parseFloat(v));

  return {
    frequency_x_hz: values[1],
    frequency_y_hz: values[2],
    frequency_z_hz: values[3],
    velocity_rms_x_mms: values[4],
    velocity_rms_y_mms: values[5],
    velocity_rms_z_mms: values[6],
    crest_factor_x: values[16],
    crest_factor_y: values[17],
    crest_factor_z: values[18],
    duty_cycle_percent: values[19],
    temperature_c: values[20]
  };
}

// Transform your sensor data format to analysis format
function transformSensorData(sensorDataArray: any[]) {
  return sensorDataArray.map(record => {
    // Use raw data parsing for more reliable extraction
    const parsedData = parseRawData(record["Raw Data"]);

    return {
      timestamp: new Date(record.Date).toISOString(),
      sensorId: record.SensorID,
      sensorName: record["Sensor Name"],
      ...parsedData,
      battery_percent: record.Battery,
      signal_strength_percent: record["Signal Strength"],
      voltage: record.Voltage,
      sensorState: record["Sensor State"],
      alertSent: record["Alert Sent"] === "True"
    };
  });
}

// Mock data function - replace with your actual database query
async function fetchVibrationData(queryParams: any) {
  // This would be your actual database query to fetch sensor data
  // For demonstration, generating sample data in your format
  const startDate = new Date(queryParams.startDate);
  const endDate = new Date(queryParams.endDate);
  const mockSensorData = [];

  const current = new Date(startDate);
  while (current <= endDate) {
    // Generate sample data in your schema format
    const freqX = 59.5 + (Math.random() - 0.5) * 4; // Around motor frequency
    const freqY = 30 + Math.random() * 20;
    const freqZ = 15 + Math.random() * 15;
    const velX = 1.5 + Math.random() * 2; // 1.5-3.5 mm/s
    const velY = 1.8 + Math.random() * 2.2; // 1.8-4.0 mm/s
    const velZ = 1.2 + Math.random() * 1.8; // 1.2-3.0 mm/s

    mockSensorData.push({
      "DataMessageGUID": `mock-${Date.now()}-${Math.random()}`,
      "SensorID": queryParams.sensorId,
      "Sensor Name": `Advanced Vibration - ${queryParams.sensorId}`,
      "Date": current.toLocaleString('en-US'),
      "Value": Math.floor(Math.random() * 1000),
      "Formatted Value": `Frequency X: ${freqX.toFixed(1)} Hz Y: ${freqY.toFixed(1)} Hz Z: ${freqZ.toFixed(1)} Hz , Velocity rms X: ${velX.toFixed(2)} mm/s Y: ${velY.toFixed(2)} mm/s Z: ${velZ.toFixed(2)} mm/s , Crest Factor  X: ${(2.5 + Math.random()).toFixed(2)} Y: ${(2.8 + Math.random()).toFixed(2)} Z: ${(2.6 + Math.random()).toFixed(2)} , Duty Cycle:${(90 + Math.random() * 10).toFixed(0)} % , Temperature ${(40 + Math.random() * 15).toFixed(1)}° C`,
      "Battery": Math.floor(85 + Math.random() * 15),
      "Raw Data": `0|${freqX.toFixed(1)}|${freqY.toFixed(1)}|${freqZ.toFixed(1)}|${velX.toFixed(2)}|${velY.toFixed(2)}|${velZ.toFixed(2)}|0|0|0|0|0|0|0|0|0|${(2.5 + Math.random()).toFixed(2)}|${(2.8 + Math.random()).toFixed(2)}|${(2.6 + Math.random()).toFixed(2)}|${(90 + Math.random() * 10).toFixed(0)}|${(40 + Math.random() * 15).toFixed(1)}|1`,
      "Sensor State": 18,
      "GatewayID": 1143694,
      "Alert Sent": "False",
      "Signal Strength": Math.floor(85 + Math.random() * 15),
      "Voltage": 3.1 + Math.random() * 0.2
    });

    // Add interval (15 minutes default)
    current.setMinutes(current.getMinutes() + 15);
  }

  // Transform to analysis format
  return transformSensorData(data);
}


export const createReportInsights = (opts: {
  messages: Message[];
  onFinish: Parameters<typeof streamText>[0]["onFinish"];
  telemetry: TelemetrySettings;
}) =>
  streamText({
    model,
    messages: opts.messages,
    maxSteps: 10,
    system: VIBRATION_ANALYSIS_PROMPT + ENHANCED_ANALYSIS_INSTRUCTIONS,
    maxTokens: 2000,
    tools: {
      createQuery:createQueryTool,
      searchData: searchDataTool
    },
    onFinish: opts.onFinish,
    experimental_telemetry: opts.telemetry,
  });

export async function askReportInsights(messages: Message[]) {
  const result = createReportInsights({
    messages,
    onFinish: () => {}, // just a stub
    telemetry: {
      isEnabled: false,
    },
  });

  // Consume the stream - without this,
  // the stream will never finish
  await result.consumeStream();

  return await result.text;
}