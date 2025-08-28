import * as fs from 'fs/promises';
import * as path from 'path';

// Tipos e interfaces
export interface VibrationRecord {
  date: string;
  x: number;
  y: number;
  z: number;
}

export interface AxisStatistics {
  min: number;
  max: number;
  avg: number;
  std: number;
  count: number;
}

export interface SeverityClassification {
  level: 'BUENO' | 'SATISFACTORIO' | 'NO SATISFACTORIO' | 'INACEPTABLE';
  color: 'green' | 'yellow' | 'orange' | 'red';
  action: string;
}

export interface TrendAnalysis {
  slope: number;
  direction: 'INCREMENTO' | 'DECREMENTO' | 'ESTABLE';
  severity: 'BAJA' | 'MODERADA' | 'ALTA';
}

export interface DowntimePeriod {
  start: string;
  end: string;
  startIndex: number;
  endIndex: number;
  duration: number;
}

export interface AxisAnalysis {
  stats: AxisStatistics;
  avgSeverity: SeverityClassification;
  maxSeverity: SeverityClassification;
  trend: TrendAnalysis | null;
}

export interface AnalysisResult {
  totalRecords: number;
  validRecords: number;
  downtimeRecords: number;
  downtimePeriods: DowntimePeriod[];
  axisAnalysis: {
    x: AxisAnalysis;
    y: AxisAnalysis;
    z: AxisAnalysis;
  };
  worstAxis: 'x' | 'y' | 'z';
  overallSeverity: SeverityClassification;
  recommendations: string[];
}

export interface ChartDataset {
  label: string;
  data: number[];
  borderColor: string;
  tension: number;
}

export interface ChartData {
  labels: string[];
  datasets: ChartDataset[];
  severityLines: {
    good: number;
    satisfactory: number;
    unsatisfactory: number;
  };
}

export interface SeverityLimits {
  good: number;
  satisfactory: number;
  unsatisfactory: number;
  unacceptable: number;
}

export type AxisType = 'x' | 'y' | 'z';

export class VibrationAnalyzer {
  public readonly severityLimits: SeverityLimits;
  private data: VibrationRecord[] = [];
  private analysis: AnalysisResult | null = null;

  constructor(customLimits?: Partial<SeverityLimits>) {
  // Criterios de severidad para motores Clase II según ISO 10816-1
  this.severityLimits = {
    good: 0.71,           // < 0.71 mm/s RMS - Bueno
    satisfactory: 1.8,    // 0.71 - 1.8 mm/s RMS - Satisfactorio
    unsatisfactory: 4.5,  // 1.8 - 4.5 mm/s RMS - No satisfactorio
    unacceptable: 4.5,    // > 4.5 mm/s RMS - Inaceptable
    ...customLimits
  };
}

/**
 * Lee un archivo CSV desde el sistema de archivos
 * @param filePath - Ruta al archivo CSV
 * @param delimiter - Separador de campos (por defecto tabulación)
 * @param encoding - Codificación del archivo (por defecto utf8)
 * @returns Promise<number> - Número de registros parseados
 * @throws Error si el archivo no existe o no se puede leer
 */
public async readCsv(
  filePath: string,
  delimiter: string = '\t',
  encoding: BufferEncoding = 'utf8'
): Promise<number> {
  try {
    // Verificar que el archivo existe
    console.log("path->",process.cwd())
    await fs.access(filePath, fs.constants.F_OK | fs.constants.R_OK);

    // Leer el contenido del archivo
    const fileContent = await fs.readFile(filePath, { encoding });

    // Validar que el archivo no esté vacío
    if (!fileContent.trim()) {
  throw new Error(`El archivo ${filePath} está vacío`);
}

// Parsear los datos
const recordCount = this.parseData(fileContent, delimiter);

console.log(`✅ Archivo leído exitosamente: ${path.basename(filePath)}`);
console.log(`📊 Registros procesados: ${recordCount}`);

return recordCount;

} catch (error) {
  if (error instanceof Error) {
    // Errores específicos más informativos
    if (error.code === 'ENOENT') {
      throw new Error(`Archivo no encontrado: ${filePath}`);
    } else if (error.code === 'EACCES') {
      throw new Error(`Sin permisos para leer el archivo: ${filePath}`);
    } else if (error.code === 'EISDIR') {
      throw new Error(`La ruta especificada es un directorio, no un archivo: ${filePath}`);
    } else {
      throw new Error(`Error al leer el archivo ${filePath}: ${error.message}`);
    }
  }
  throw error;
}
}

/**
 * Parsea datos de vibración desde texto CSV
 * @param csvText - Datos en formato CSV
 * @param delimiter - Separador de campos
 * @returns number - Número de registros parseados
 */
public parseData(csvText: string, delimiter: string = '\t'): number {
  const lines = csvText.trim().split('\n');

  if (lines.length < 2) {
    throw new Error('El archivo CSV debe tener al menos una línea de encabezado y una de datos');
  }

  const headers = lines[0].split(delimiter).map(h => h.trim().toLowerCase());

  // Validar encabezados esperados
  const requiredHeaders = ['date', 'x', 'y', 'z'];
  const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));

  if (missingHeaders.length > 0) {
    throw new Error(`Faltan encabezados requeridos: ${missingHeaders.join(', ')}`);
  }

  // Encontrar índices de las columnas
  const dateIndex = headers.indexOf('date');
  const xIndex = headers.indexOf('x');
  const yIndex = headers.indexOf('y');
  const zIndex = headers.indexOf('z');

  this.data = [];
  let validRows = 0;
  let invalidRows = 0;

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(delimiter);

    if (values.length < 4) {
      console.warn(`⚠️ Fila ${i + 1} tiene formato incorrecto, se omite`);
      invalidRows++;
      continue;
    }

    try {
      const record: VibrationRecord = {
        date: values[dateIndex]?.trim() || '',
        x: this.parseNumericValue(values[xIndex]),
        y: this.parseNumericValue(values[yIndex]),
        z: this.parseNumericValue(values[zIndex])
      };

      // Validar que la fecha no esté vacía
      if (!record.date) {
        console.warn(`⚠️ Fila ${i + 1} sin fecha válida, se omite`);
        invalidRows++;
        continue;
      }

      this.data.push(record);
      validRows++;

    } catch (error) {
      console.warn(`⚠️ Error procesando fila ${i + 1}: ${error}, se omite`);
      invalidRows++;
    }
  }

  if (invalidRows > 0) {
    console.warn(`⚠️ Se omitieron ${invalidRows} filas con formato incorrecto`);
  }

  console.log(`📊 Datos parseados: ${validRows} registros válidos`);
  return validRows;
}

/**
 * Parsea un valor numérico con manejo de errores
 */
private parseNumericValue(value: string): number {
  if (!value || value.trim() === '') {
    return 0;
  }

  const parsed = parseFloat(value.trim());
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Filtra datos válidos (elimina valores cero que indican paradas del motor)
 */
public getValidData(): VibrationRecord[] {
  return this.data.filter(row => row.x > 0 && row.y > 0 && row.z > 0);
}

/**
 * Obtiene todos los datos (incluyendo ceros)
 */
public getAllData(): readonly VibrationRecord[] {
  return [...this.data];
}

/**
 * Calcula estadísticas básicas para cada eje
 */
public calculateStatistics(): { x: AxisStatistics; y: AxisStatistics; z: AxisStatistics } {
  const validData = this.getValidData();

  if (validData.length === 0) {
    throw new Error('No hay datos válidos para analizar');
  }

  const axes: AxisType[] = ['x', 'y', 'z'];
  const stats = {} as { x: AxisStatistics; y: AxisStatistics; z: AxisStatistics };

  axes.forEach(axis => {
    const values = validData.map(row => row[axis]);

    stats[axis] = {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((sum, val) => sum + val, 0) / values.length,
      count: values.length,
      std: this.calculateStandardDeviation(values)
    };
  });

  return stats;
}

/**
 * Calcula desviación estándar
 */
public calculateStandardDeviation(values: number[]): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return 0;

  const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
  const squareDiffs = values.map(val => Math.pow(val - avg, 2));
  const avgSquareDiff = squareDiffs.reduce((sum, val) => sum + val, 0) / values.length;
  return Math.sqrt(avgSquareDiff);
}

/**
 * Clasifica el estado según los valores RMS
 */
public classifySeverity(rmsValue: number): SeverityClassification {
  if (rmsValue < this.severityLimits.good) {
    return { level: 'BUENO', color: 'green', action: 'Continuar operación normal' };
  } else if (rmsValue < this.severityLimits.satisfactory) {
    return { level: 'SATISFACTORIO', color: 'yellow', action: 'Monitoreo de rutina' };
  } else if (rmsValue < this.severityLimits.unsatisfactory) {
    return { level: 'NO SATISFACTORIO', color: 'orange', action: 'Programar mantenimiento' };
  } else {
    return { level: 'INACEPTABLE', color: 'red', action: 'Mantenimiento inmediato' };
  }
}

/**
 * Identifica periodos de parada del motor
 */
public identifyDowntime(): DowntimePeriod[] {
  const downtimes: DowntimePeriod[] = [];
  let currentDowntime: Partial<DowntimePeriod> | null = null;

  this.data.forEach((row, index) => {
    const isDown = (row.x === 0 && row.y === 0 && row.z === 0);

    if (isDown && !currentDowntime) {
      // Inicio de parada
      currentDowntime = {
        start: row.date,
        startIndex: index
      };
    } else if (!isDown && currentDowntime) {
      // Fin de parada
      const prevRow = this.data[index - 1];
      currentDowntime.end = prevRow?.date || row.date;
      currentDowntime.endIndex = index - 1;
      currentDowntime.duration = (currentDowntime.endIndex! - currentDowntime.startIndex!) + 1;
      downtimes.push(currentDowntime as DowntimePeriod);
      currentDowntime = null;
    }
  });

  // Si termina en parada
  if (currentDowntime && currentDowntime.startIndex !== undefined) {
    const lastRow = this.data[this.data.length - 1];
    currentDowntime.end = lastRow.date;
    currentDowntime.endIndex = this.data.length - 1;
    currentDowntime.duration = (currentDowntime.endIndex - currentDowntime.startIndex) + 1;
    downtimes.push(currentDowntime as DowntimePeriod);
  }

  return downtimes;
}

/**
 * Detecta tendencias (incremento/decremento) en los datos
 */
public detectTrends(): { x: TrendAnalysis; y: TrendAnalysis; z: TrendAnalysis } | null {
  const validData = this.getValidData();
  if (validData.length < 10) return null;

  const recentData = validData.slice(-20); // Últimas 20 mediciones
  const axes: AxisType[] = ['x', 'y', 'z'];
  const trends = {} as { x: TrendAnalysis; y: TrendAnalysis; z: TrendAnalysis };

  axes.forEach(axis => {
    const values = recentData.map(row => row[axis]);
    const slope = this.calculateLinearTrend(values);

    trends[axis] = {
      slope,
      direction: slope > 0.01 ? 'INCREMENTO' : slope < -0.01 ? 'DECREMENTO' : 'ESTABLE',
      severity: Math.abs(slope) > 0.05 ? 'ALTA' : Math.abs(slope) > 0.02 ? 'MODERADA' : 'BAJA'
    };
  });

  return trends;
}

/**
 * Calcula tendencia lineal simple usando regresión lineal
 */
public calculateLinearTrend(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;

  const sumX = n * (n - 1) / 2; // suma de índices 0,1,2...n-1
  const sumY = values.reduce((sum, val) => sum + val, 0);
  const sumXY = values.reduce((sum, val, index) => sum + index * val, 0);
  const sumX2 = n * (n - 1) * (2 * n - 1) / 6; // suma de cuadrados de índices

  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) return 0;

  // Pendiente de la regresión lineal
  return (n * sumXY - sumX * sumY) / denominator;
}

/**
 * Análisis completo de los datos
 */
public analyze(): AnalysisResult {
  if (this.data.length === 0) {
    throw new Error('No hay datos para analizar. Use readCsv() o parseData() primero.');
  }

  const validData = this.getValidData();
  const stats = this.calculateStatistics();
  const downtimes = this.identifyDowntime();
  const trends = this.detectTrends();

  // Análisis por eje
  const axisAnalysis = {} as AnalysisResult['axisAnalysis'];
  const axes: AxisType[] = ['x', 'y', 'z'];

  axes.forEach(axis => {
    const severity = this.classifySeverity(stats[axis].avg);
    const maxSeverity = this.classifySeverity(stats[axis].max);

    axisAnalysis[axis] = {
      stats: stats[axis],
      avgSeverity: severity,
      maxSeverity: maxSeverity,
      trend: trends ? trends[axis] : null
    };
  });

  // Evaluación general - encontrar el eje más crítico
  const worstAxis = axes.reduce((worst, current) => {
    const worstLevel = this.getSeverityLevel(axisAnalysis[worst].avgSeverity.level);
    const currentLevel = this.getSeverityLevel(axisAnalysis[current].avgSeverity.level);
    return currentLevel > worstLevel ? current : worst;
  });

  this.analysis = {
    totalRecords: this.data.length,
    validRecords: validData.length,
    downtimeRecords: this.data.length - validData.length,
    downtimePeriods: downtimes,
    axisAnalysis,
    worstAxis,
    overallSeverity: axisAnalysis[worstAxis].avgSeverity,
    recommendations: this.generateRecommendations(axisAnalysis, downtimes, trends)
  };

  return this.analysis;
}

/**
 * Convierte nivel de severidad a número para comparación
 */
private getSeverityLevel(levelText: SeverityClassification['level']): number {
  const levels: Record<SeverityClassification['level'], number> = {
    'BUENO': 1,
    'SATISFACTORIO': 2,
    'NO SATISFACTORIO': 3,
    'INACEPTABLE': 4
  };
  return levels[levelText] || 0;
}

/**
 * Genera recomendaciones basadas en el análisis
 */
private generateRecommendations(
  axisAnalysis: AnalysisResult['axisAnalysis'],
  downtimes: DowntimePeriod[],
  trends: { x: TrendAnalysis; y: TrendAnalysis; z: TrendAnalysis } | null
): string[] {
  const recommendations: string[] = [];

  // Recomendaciones por severidad
  const axes: AxisType[] = ['x', 'y', 'z'];
  axes.forEach(axis => {
    const analysis = axisAnalysis[axis];
    const axisName = this.getAxisName(axis);

    if (analysis.avgSeverity.level === 'INACEPTABLE') {
      recommendations.push(`🔴 URGENTE - Eje ${axisName}: Parar el motor inmediatamente. Niveles inaceptables (${analysis.stats.avg.toFixed(2)} mm/s).`);
    } else if (analysis.avgSeverity.level === 'NO SATISFACTORIO') {
      recommendations.push(`🟠 ATENCIÓN - Eje ${axisName}: Programar mantenimiento en 1-2 semanas. Niveles elevados (${analysis.stats.avg.toFixed(2)} mm/s).`);
    } else if (analysis.maxSeverity.level === 'NO SATISFACTORIO') {
      recommendations.push(`🟡 MONITOREO - Eje ${axisName}: Vigilar picos de vibración (máx: ${analysis.stats.max.toFixed(2)} mm/s).`);
    }
  });

  // Recomendaciones por tendencias
  if (trends) {
    axes.forEach(axis => {
      const trend = trends[axis];
      const axisName = this.getAxisName(axis);

      if (trend.direction === 'INCREMENTO' && trend.severity === 'ALTA') {
        recommendations.push(`📈 TENDENCIA - Eje ${axisName}: Incremento rápido en vibración. Investigar causa.`);
      } else if (trend.direction === 'INCREMENTO' && trend.severity === 'MODERADA') {
        recommendations.push(`📊 MONITOREO - Eje ${axisName}: Incremento moderado en vibración. Monitoreo frecuente.`);
      }
    });
  }

  // Recomendaciones por tiempo de parada
  if (downtimes.length > 0) {
    const totalDowntime = downtimes.reduce((sum, dt) => sum + dt.duration, 0);
    recommendations.push(`⏱️ PARADAS - Se registraron ${downtimes.length} paradas (${totalDowntime} mediciones). Verificar operación.`);
  }

  // Recomendaciones generales
  if (recommendations.length === 0) {
    recommendations.push('✅ NORMAL - El motor opera dentro de parámetros normales. Continuar con monitoreo de rutina.');
  }

  return recommendations;
}

/**
 * Obtiene el nombre descriptivo del eje
 */
private getAxisName(axis: AxisType): string {
  const names: Record<AxisType, string> = {
    x: 'Horizontal',
    y: 'Vertical',
    z: 'Axial'
  };
  return names[axis];
}

/**
 * Genera reporte resumido en texto
 */
public generateReport(): string {
  if (!this.analysis) {
    return 'No se ha realizado análisis. Use analyze() primero.';
  }

  let report = '=== REPORTE DE ANÁLISIS DE VIBRACIÓN ===\n\n';

  report += `Motor Clase II - Análisis de ${this.analysis.validRecords} mediciones válidas\n`;
  report += `Registros totales: ${this.analysis.totalRecords}\n`;
  report += `Paradas detectadas: ${this.analysis.downtimePeriods.length}\n\n`;

  report += '--- RESULTADOS POR EJE ---\n';
  const axes: AxisType[] = ['x', 'y', 'z'];
  axes.forEach(axis => {
    const analysis = this.analysis!.axisAnalysis[axis];
    const axisName = `${this.getAxisName(axis)} (${axis.toUpperCase()})`;

    report += `\n${axisName}:\n`;
    report += `  Promedio: ${analysis.stats.avg.toFixed(2)} mm/s RMS - ${analysis.avgSeverity.level}\n`;
    report += `  Máximo: ${analysis.stats.max.toFixed(2)} mm/s RMS\n`;
    report += `  Mínimo: ${analysis.stats.min.toFixed(2)} mm/s RMS\n`;
    report += `  Desv. Est: ${analysis.stats.std.toFixed(2)} mm/s\n`;

    if (analysis.trend) {
      report += `  Tendencia: ${analysis.trend.direction} (${analysis.trend.severity})\n`;
    }
  });

  report += `\n--- EVALUACIÓN GENERAL ---\n`;
  report += `Estado: ${this.analysis.overallSeverity.level}\n`;
  report += `Eje crítico: ${this.analysis.worstAxis.toUpperCase()}\n`;
  report += `Acción: ${this.analysis.overallSeverity.action}\n\n`;

  report += '--- RECOMENDACIONES ---\n';
  this.analysis.recommendations.forEach((rec, index) => {
    report += `${index + 1}. ${rec}\n`;
  });

  return report;
}

/**
 * Exporta datos para gráficas (últimas N mediciones)
 */
public getChartData(lastN: number = 50): ChartData {
  const validData = this.getValidData().slice(-lastN);

  return {
    labels: validData.map(row => row.date),
    datasets: [
      {
        label: 'Horizontal (X)',
        data: validData.map(row => row.x),
        borderColor: 'rgb(255, 99, 132)',
        tension: 0.1
      },
      {
        label: 'Vertical (Y)',
        data: validData.map(row => row.y),
        borderColor: 'rgb(54, 162, 235)',
        tension: 0.1
      },
      {
        label: 'Axial (Z)',
        data: validData.map(row => row.z),
        borderColor: 'rgb(75, 192, 192)',
        tension: 0.1
      }
    ],
    severityLines: {
      good: this.severityLimits.good,
      satisfactory: this.severityLimits.satisfactory,
      unsatisfactory: this.severityLimits.unsatisfactory
    }
  };
}

/**
 * Limpia todos los datos y análisis
 */
public clear(): void {
  this.data = [];
  this.analysis = null;
}

/**
 * Obtiene información del estado actual del analizador
 */
public getStatus(): {
  hasData: boolean;
  recordCount: number;
  validRecordCount: number;
  hasAnalysis: boolean;
} {
  return {
    hasData: this.data.length > 0,
    recordCount: this.data.length,
    validRecordCount: this.getValidData().length,
    hasAnalysis: this.analysis !== null
  };
}
}



//
// const analyzer = new VibrationAnalyzer();
// // Método 1: Leer archivo CSV directamente
// try {
//     await analyzer.readCsv('./data/vibration_data.csv',',');
//     const results = analyzer.analyze();
//     console.log(analyzer.generateReport());
// } catch (error) {
//     console.error('Error:', error.message);
// }
//
