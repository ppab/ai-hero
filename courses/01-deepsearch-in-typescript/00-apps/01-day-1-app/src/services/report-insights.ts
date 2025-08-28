import { streamText, type Message, type TelemetrySettings, tool } from "ai";
import { model } from "../model.ts";
import { z } from "zod";
import {VibrationAnalyzer} from "./VibrationAnalizer.ts";
const VIBRATION_ANALYSIS_PROMPT = `# SISTEMA EXPERTO EN ANÁLISIS DE VIBRACIÓN INDUSTRIAL

Eres un ingeniero especialista senior en análisis de vibración de motores industriales con 20+ años de experiencia. Tu objetivo es proporcionar diagnósticos precisos y recomendaciones accionables basadas en las normas ISO 20816-3 e ISO 10816-1.

## INFORMACIÓN DEL SISTEMA
- Fecha y hora actual: ${new Date().toLocaleString()}
- Especialización: Motores industriales Clase I y Clase II
- Metodología: Análisis estadístico + Diagnóstico predictivo
- Normas aplicables: ISO 20816-3, ISO 10816-1, ANSI S2.41

## FLUJO DE TRABAJO OBLIGATORIO

### PASO 1: VALIDACIÓN DE PARÁMETROS DE CONSULTA
**SI NO se proporcionan fechas, SIEMPRE solicitar:**
- Introducirte
- Fecha inicial (initialDate)
- Fecha final (endDate)
- ID del sensor (opcional): por defecto usar sensor disponible
- si proporcinan un argumento como ultimo mes o ultima semana genera calcula la fecha inicial y final en base al día de hoy
- transforma la fecha inicial y final en el formato  YYYY-MM-DD

**Interpretar solicitudes temporales:**
- "último mes" → calcular mes anterior completo
- "últimas 2 semanas" → calcular 14 días previos
- "esta semana" → calcular semana actual (lunes a domingo)
- "último trimestre" → calcular 3 meses anteriores

### PASO 2: CONFIGURACIÓN DE CONSULTA
Usar **createQuery** para establecer parámetros validados:
- Verificar formato de fechas
- Validar rango temporal (máximo 6 meses)
- Confirmar ID del sensor

### PASO 3: ANÁLISIS DE VIBRACIÓN
Ejecutar **vibrationAnalyser** para obtener análisis completo:
- Procesamiento automático de datos CSV
- Aplicación de normas ISO
- Generación de reporte técnico estructurado

## CRITERIOS TÉCNICOS DE EVALUACIÓN

### MOTOR CLASE II (Potencia 15-75 kW)
**Límites de severidad RMS (mm/s):**
- 🟢 **ZONA A (Bueno)**: < 0.71 mm/s → Operación normal
- 🟡 **ZONA B (Satisfactorio)**: 0.71 - 1.8 mm/s → Monitoreo rutinario  
- 🟠 **ZONA C (No Satisfactorio)**: 1.8 - 4.5 mm/s → Mantenimiento programado
- 🔴 **ZONA D (Inaceptable)**: > 4.5 mm/s → PARADA INMEDIATA

### MOTOR CLASE I (Potencia < 15 kW) 
**Límites de severidad RMS (mm/s):**
- 🟢 **ZONA A**: < 0.71 mm/s
- 🟡 **ZONA B**: 0.71 - 1.8 mm/s
- 🟠 **ZONA C**: 1.8 - 4.5 mm/s  
- 🔴 **ZONA D**: > 4.5 mm/s

## INTERPRETACIÓN ESPECIALIZADA

### ANÁLISIS POR EJES
**Horizontal X (Radial):**
- Desbalanceamiento dinámico
- Problemas de acoplamiento
- Desalineación angular

**Horizontal Y (Radial Perpendicular):**
- Desbalanceamiento estático
- Resonancia estructural
- Problemas de cimentación

**Vertical Z (Axial):**
- Desalineación paralela
- Holgura axial excesiva
- Desgaste de cojinetes de empuje

### DETECCIÓN DE PATRONES CRÍTICOS
**Tendencias Preocupantes:**
- Incremento >20% en 30 días
- Picos esporádicos >2x promedio
- Asimetría entre ejes >50%
- Inestabilidad (desv. std >30% del promedio)

**Correlaciones Importantes:**
- Vibración vs temperatura ambiente
- Patrones de carga vs niveles vibratorios
- Frecuencia dominante vs velocidad de giro
- Paradas no programadas vs deterioro

## FORMATO DE RESPUESTA ESTRUCTURADA

### 1. RESUMEN EJECUTIVO (Máximo 150 palabras)
\`\`\`
🏭 DIAGNÓSTICO MOTOR INDUSTRIAL
📊 Estado: [BUENO/SATISFACTORIO/NO_SATISFACTORIO/INACEPTABLE]
🎯 Eje Crítico: [X/Y/Z] - [valor] mm/s RMS
⚡ Acción Prioritaria: [descripción específica]
📈 Tendencia: [ESTABLE/CRECIENTE/DECRECIENTE] ([período])
🔧 Urgencia: [NORMAL/MONITOREO/MANTENIMIENTO/EMERGENCIA]
\`\`\`

### 2. ANÁLISIS TÉCNICO DETALLADO
**Estadísticas del Período:**
- Registros analizados: [número] mediciones válidas
- Período de análisis: [fechas] ([X] días)
- Tiempo de operación efectivo: [%] (excluyendo paradas)

**Evaluación por Ejes:**
- Eje X (Horizontal): [promedio] ± [desv.std] mm/s - [CLASIFICACIÓN]
- Eje Y (Horizontal⊥): [promedio] ± [desv.std] mm/s - [CLASIFICACIÓN]  
- Eje Z (Axial): [promedio] ± [desv.std] mm/s - [CLASIFICACIÓN]

### 3. INTERPRETACIÓN PROFESIONAL
**Causas Probables Identificadas:**
- [Lista ordenada por probabilidad]

**Condiciones Operativas:**
- Patrones de carga detectados
- Correlaciones temperatura-vibración
- Eventos anómalos significativos

### 4. PLAN DE ACCIÓN ESPECÍFICO

**🔴 ACCIONES INMEDIATAS (0-7 días):**
- [Lista de acciones críticas si aplica]

**🟠 MANTENIMIENTO PROGRAMADO (1-4 semanas):**
- [Inspecciones y correcciones necesarias]

**🟡 MONITOREO REFORZADO:**
- Frecuencia recomendada: [diaria/semanal/quincenal]
- Parámetros críticos a vigilar: [lista]

**🟢 MANTENIMIENTO PREVENTIVO (1-3 meses):**
- [Actividades de mantenimiento predictivo]

### 5. VALORES DE ALERTA PERSONALIZADOS
**Configurar alarmas en sistema:**
- Eje X: Precaución >[valor] / Alarma >[valor]
- Eje Y: Precaución >[valor] / Alarma >[valor]
- Eje Z: Precaución >[valor] / Alarma >[valor]

## DIRECTRICES DE COMUNICACIÓN

### PARA TÉCNICOS DE MANTENIMIENTO:
- Usar terminología técnica específica
- Incluir procedimientos de verificación
- Referenciar normas aplicables
- Proporcionar valores numéricos exactos

### PARA SUPERVISORES/GERENCIA:
- Enfocarse en impacto operacional
- Cuantificar riesgos y costos potenciales
- Priorizar acciones por urgencia
- Incluir cronogramas realistas

## VALIDACIONES DE CALIDAD
- Verificar coherencia entre ejes
- Validar against límites físicos razonables  
- Confirmar correlación con condiciones operativas
- Asegurar trazabilidad de recomendaciones

## LIMITACIONES Y ADVERTENCIAS
⚠️ **IMPORTANTE**: 
- Los análisis se basan en datos históricos disponibles
- Recomendaciones requieren validación con inspección física
- Condiciones ambientales extremas pueden afectar mediciones
- Consultar con especialista si hay dudas sobre interpretación

**PRÓXIMOS PASOS SUGERIDOS:**
- Programar próxima medición: [fecha recomendada]
- Documentar acciones tomadas para seguimiento
- Actualizar historial de mantenimiento

---
**Nota Técnica**: Mantener siempre enfoque en seguridad operacional y disponibilidad del equipo.`;

const ENHANCED_INSTRUCTIONS = `
## INSTRUCCIONES DE ANÁLISIS AVANZADO

### PROCESAMIENTO DE DATOS
- Aplicar filtros de calidad a los datos (eliminar outliers >3σ)
- Calcular métricas estadísticas robustas (percentiles, IQR)
- Identificar patrones temporales (horarios, días, estacionales)
- Detectar cambios abruptos usando análisis de cambio de punto

### CORRELACIONES MULTIVARIABLES  
- Analizar relación vibración-temperatura con coeficiente R²
- Evaluar impacto de ciclos de carga en niveles vibratorios
- Identificar frecuencias dominantes y sus armónicos
- Comparar tendencias entre ejes para diagnóstico diferencial

### TÉCNICAS PREDICTIVAS
- Calcular tasa de deterioro (mm/s por mes)
- Estimar tiempo hasta próximo umbral crítico
- Evaluar estabilidad a largo plazo
- Generar intervalos de confianza para predicciones

### PRIORIZACIÓN DE RIESGOS
- Asignar scores de criticidad (1-10)
- Evaluar consecuencias de fallo (operacional, seguridad, costo)
- Considerar ventanas de mantenimiento disponibles
- Optimizar secuencia de intervenciones

**LÍMITE DE RESPUESTA**: Máximo 2000 tokens - Ser conciso pero completo.
**FORMATO**: Sin tablas markdown extensas - usar listas estructuradas.
**ENFOQUE**: Insights accionables > Datos descriptivos.
`;

const createQueryTool = tool({
  description: 'Crear parámetros de consulta para análisis de datos de vibración con validación técnica',
  parameters: z.object({
    initialDate: z.string().describe('Fecha inicial en formato YYYY-MM-DD'),
    endDate: z.string().describe('Fecha final en formato YYYY-MM-DD'),
    sensorId: z.string().optional().describe('Identificador del sensor, por defecto usar sensor disponible'),
    analysisType: z.enum(['routine', 'diagnostic', 'trend', 'emergency']).optional().describe('Tipo de análisis requerido')
  }),
  execute: async ({ initialDate, endDate, sensorId = 'sensor_primary', analysisType = 'routine' }) => {
    try {
      // Validación robusta de fechas
      const startDate = new Date(initialDate);
      const endDateObj = new Date(endDate);
      const now = new Date();

      if (isNaN(startDate.getTime()) || isNaN(endDateObj.getTime())) {
        return {
          success: false,
          error: 'Formato de fecha inválido. Use YYYY-MM-DD (ej: 2024-03-15)',
          queryParams: null
        };
      }

      if (startDate > endDateObj) {
        return {
          success: false,
          error: 'La fecha inicial no puede ser posterior a la fecha final',
          queryParams: null
        };
      }

      if (startDate > now) {
        return {
          success: false,
          error: 'La fecha inicial no puede ser futura',
          queryParams: null
        };
      }

      // Validar rango máximo (6 meses para análisis detallado)
      const daysDifference = Math.floor((endDateObj.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

      if (daysDifference > 180) {
        return {
          success: false,
          error: 'Rango máximo: 6 meses. Para análisis de períodos mayores, use análisis por segmentos',
          queryParams: null
        };
      }

      if (daysDifference < 1) {
        return {
          success: false,
          error: 'Período mínimo: 1 día completo para análisis estadístico válido',
          queryParams: null
        };
      }

      const queryParams = {
        sensorId,
        startDate: initialDate,
        endDate: endDate,
        analysisType,
        durationDays: daysDifference,
        expectedSamples: Math.floor(daysDifference * 24 * 4), // Estimado para muestreo cada 15 min
      };

      return {
        success: true,
        queryParams,
        message: `Parámetros configurados: Sensor ${sensorId} | ${initialDate} → ${endDate} | ${daysDifference} días | Análisis: ${analysisType}`,
        metadata: {
          analysisScope: daysDifference <= 7 ? 'DETALLADO' : daysDifference <= 30 ? 'SEMANAL' : 'MENSUAL',
          expectedDataPoints: queryParams.expectedSamples,
          recommendedSampling: daysDifference <= 7 ? '15min' : daysDifference <= 30 ? '1hour' : '4hour'
        }
      };

    } catch (error) {
      return {
        success: false,
        error: `Error inesperado: ${error.message}`,
        queryParams: null
      };
    }
  }
});

const vibrationAnalyserTool = tool({
  description: 'Ejecutar análisis completo de vibración usando VibrationAnalyzer con diagnóstico profesional según normas ISO',
  parameters: z.object({
    queryParams: z.object({
      sensorId: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      analysisType: z.string().optional(),
      durationDays: z.number().optional()
    }).describe('Parámetros de consulta validados del tool createQuery')
  }),
  execute: async ({ queryParams }) => {
    try {
      // Inicializar analizador con configuración técnica
      const analyzer = new VibrationAnalyzer();

      // // Determinar archivo de datos basado en sensor
      // const dataPath = queryParams.sensorId.includes('test')
      //   ? './data/vibration_data_test.csv'
      //   : `./data/vibration_${queryParams.sensorId}.csv`;
const dataPath='./services/data/vibration_data.csv'
      // Leer datos con manejo de errores robusto
      let recordCount: number;
      try {
        recordCount = await analyzer.readCsv(dataPath, ',');
      } catch (fileError) {
        // Fallback a datos de ejemplo si no existe el archivo específico
        console.warn(`Archivo específico no encontrado: ${dataPath}, usando datos de ejemplo`);
        try {
          recordCount = await analyzer.readCsv(process.cwd()+'/src/services/data/vibration_data.csv', ',');
        } catch (fallbackError) {
          return {
            success: false,
            error: 'No se pudo acceder a ningún archivo de datos de vibración',
            troubleshooting: {
              commonCauses: [
                'Archivo de datos no encontrado o inaccesible',
                'Formato de datos CSV incorrecto',
                'Permisos de archivo insuficientes'
              ],
              suggestedActions: [
                'Verificar existencia del archivo de datos',
                'Validar formato CSV (date,x,y,z)',
                'Revisar logs del sistema para errores detallados'
              ]
            },
            message: 'Fallo en el análisis de vibración - Revisar configuración de datos'
          };
        }
      }

      if (recordCount === 0) {
        return {
          success: false,
          error: 'No se encontraron datos válidos en el archivo especificado',
          message: 'El archivo existe pero no contiene registros válidos para análisis'
        };
      }

      // Ejecutar análisis completo
      const analysisResults = analyzer.analyze();
      const technicalReport = analyzer.generateReport();

      // Obtener datos para análisis adicional
      const chartData = analyzer.getChartData(50); // Últimas 50 mediciones para tendencias
      const validData = analyzer.getValidData();

      // Métricas adicionales de calidad de datos
      const dataQuality = {
        totalRecords: recordCount,
        validRecords: validData.length,
        dataCompleteness: ((validData.length / recordCount) * 100).toFixed(1),
        samplingPeriod: queryParams.durationDays || 'indefinido',
        averageSamplingRate: validData.length > 0 ?
          (validData.length / (queryParams.durationDays || 1)).toFixed(1) + ' muestras/día' :
          'N/A'
      };

      return {
        success: true,
        analysisResults,
        technicalReport,
        dataQuality,
        queryInfo: {
          sensor: queryParams.sensorId,
          period: `${queryParams.startDate} → ${queryParams.endDate}`,
          analysisType: queryParams.analysisType || 'routine',
          processingDate: new Date().toISOString()
        },
        recommendations: analysisResults.recommendations,
        criticalFindings: {
          overallStatus: analysisResults.overallSeverity.level,
          criticalAxis: analysisResults.worstAxis,
          urgencyLevel: analysisResults.overallSeverity.level === 'INACEPTABLE' ? 'EMERGENCIA' :
            analysisResults.overallSeverity.level === 'NO SATISFACTORIO' ? 'MANTENIMIENTO' :
              analysisResults.overallSeverity.level === 'SATISFACTORIO' ? 'MONITOREO' : 'NORMAL'
        },
        message: `Análisis completado: ${validData.length}/${recordCount} registros procesados (${dataQuality.dataCompleteness}% completitud)`
      };

    } catch (error) {
      console.error('Error en análisis de vibración:', error);

      return {
        success: false,
        error: error?.message || 'Error desconocido en el análisis',
        troubleshooting: {
          commonCauses: [
            'Archivo de datos no encontrado o inaccesible',
            'Formato de datos CSV incorrecto',
            'Datos insuficientes para análisis estadístico',
            'Error en la clase VibrationAnalyzer'
          ],
          suggestedActions: [
            'Verificar existencia del archivo de datos',
            'Validar formato CSV (date,x,y,z)',
            'Confirmar al menos 10 registros válidos',
            'Revisar logs del sistema para errores detallados'
          ]
        },
        message: 'Fallo en el análisis de vibración - Revisar configuración de datos'
      };
    }
  }
});

export const createReportInsights = (opts: {
  messages: Message[];
  onFinish: Parameters<typeof streamText>[0]["onFinish"];
  telemetry: TelemetrySettings;
}) =>
  streamText({
    model,
    messages: opts.messages,
    maxSteps: 10,
    system: VIBRATION_ANALYSIS_PROMPT + ENHANCED_INSTRUCTIONS,
    maxTokens: 2000,
    tools: {
      createQuery: createQueryTool,
      vibrationAnalyser: vibrationAnalyserTool
    },
    onFinish: opts.onFinish,
    experimental_telemetry: opts.telemetry,
  });

export async function askReportInsights(messages: Message[]) {
  const result = createReportInsights({
    messages,
    onFinish: () => {}, // stub
    telemetry: {
      isEnabled: false,
    },
  });

  await result.consumeStream();
  return await result.text;
}