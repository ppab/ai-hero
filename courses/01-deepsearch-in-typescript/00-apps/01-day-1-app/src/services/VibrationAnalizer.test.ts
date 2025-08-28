// vibrationAnalyzer.test.js
import { describe, it, expect, beforeEach } from 'vitest';
import VibrationAnalyzer from './VibrationAnalizer.ts';

describe('VibrationAnalyzer', () => {
  let analyzer;

  // Datos de prueba
  const sampleCSVData = `date	x	y	z
2025-08-12 06:04:37	0.95	1.13	0.96
2025-08-12 06:14:35	1.26	1.63	1.24
2025-08-12 06:24:35	1.26	1.68	1.10
2025-08-12 06:34:37	0	0	0
2025-08-12 06:44:35	0	0	0
2025-08-12 06:54:35	1.13	1.67	1.14
2025-08-12 07:04:38	1.45	1.18	1.23
2025-08-12 07:14:35	2.50	3.20	2.10`;

  const highVibrationCSV = `date	x	y	z
2025-08-12 06:04:37	4.95	5.13	4.96
2025-08-12 06:14:35	5.26	5.63	5.24
2025-08-12 06:24:35	5.50	5.80	5.30`;

  const lowVibrationCSV = `date	x	y	z
2025-08-12 06:04:37	0.35	0.43	0.36
2025-08-12 06:14:35	0.40	0.50	0.45
2025-08-12 06:24:35	0.38	0.48	0.42`;

  beforeEach(() => {
    analyzer = new VibrationAnalyzer();
  });

  describe('Constructor', () => {
    it('debería inicializar con valores por defecto correctos', () => {
      expect(analyzer.severityLimits.good).toBe(0.71);
      expect(analyzer.severityLimits.satisfactory).toBe(1.8);
      expect(analyzer.severityLimits.unsatisfactory).toBe(4.5);
      expect(analyzer.data).toEqual([]);
      expect(analyzer.analysis).toEqual({});
    });
  });

  describe('parseData', () => {
    it('debería parsear datos CSV correctamente', () => {
      const count = analyzer.parseData(sampleCSVData);

      expect(count).toBe(8);
      expect(analyzer.data).toHaveLength(8);
      expect(analyzer.data[0]).toEqual({
        date: '2025-08-12 06:04:37',
        x: 0.95,
        y: 1.13,
        z: 0.96
      });
    });

    it('debería manejar valores cero correctamente', () => {
      analyzer.parseData(sampleCSVData);

      const zeroRecord = analyzer.data[3];
      expect(zeroRecord.x).toBe(0);
      expect(zeroRecord.y).toBe(0);
      expect(zeroRecord.z).toBe(0);
    });

    it('debería manejar datos malformados', () => {
      const malformedCSV = `date	x	y	z
2025-08-12 06:04:37	abc	1.13	0.96
2025-08-12 06:14:35	1.26	def	1.24`;

      const count = analyzer.parseData(malformedCSV);
      expect(count).toBe(2);
      expect(analyzer.data[0].x).toBe(0); // abc se convierte a 0
      expect(analyzer.data[1].y).toBe(0); // def se convierte a 0
    });

    it('debería retornar 0 para CSV vacío', () => {
      const count = analyzer.parseData('date	x	y	z');
      expect(count).toBe(0);
    });
  });

  describe('getValidData', () => {
    beforeEach(() => {
      analyzer.parseData(sampleCSVData);
    });

    it('debería filtrar registros con valores cero', () => {
      const validData = analyzer.getValidData();

      expect(validData).toHaveLength(6); // 8 total - 2 con ceros
      validData.forEach(record => {
        expect(record.x).toBeGreaterThan(0);
        expect(record.y).toBeGreaterThan(0);
        expect(record.z).toBeGreaterThan(0);
      });
    });

    it('debería retornar array vacío cuando no hay datos válidos', () => {
      analyzer.data = [
        { date: '2025-08-12', x: 0, y: 0, z: 0 },
        { date: '2025-08-13', x: 0, y: 1, z: 0 }
      ];

      const validData = analyzer.getValidData();
      expect(validData).toHaveLength(0);
    });
  });

  describe('calculateStatistics', () => {
    beforeEach(() => {
      analyzer.parseData(sampleCSVData);
    });

    it('debería calcular estadísticas correctamente', () => {
      const stats = analyzer.calculateStatistics();

      expect(stats).toHaveProperty('x');
      expect(stats).toHaveProperty('y');
      expect(stats).toHaveProperty('z');

      // Verificar estructura de estadísticas
      expect(stats.x).toHaveProperty('min');
      expect(stats.x).toHaveProperty('max');
      expect(stats.x).toHaveProperty('avg');
      expect(stats.x).toHaveProperty('std');
      expect(stats.x).toHaveProperty('count');
    });

    it('debería calcular valores estadísticos precisos', () => {
      const stats = analyzer.calculateStatistics();

      expect(stats.x.count).toBe(6); // Solo datos válidos
      expect(stats.x.min).toBe(0.95);
      expect(stats.x.max).toBe(2.50);
      expect(stats.x.avg).toBeCloseTo(1.425, 2);

      // Verificar también otros ejes
      expect(stats.y.min).toBe(1.13);
      expect(stats.y.max).toBe(3.20);
      expect(stats.y.avg).toBeCloseTo(1.748, 2);

      expect(stats.z.min).toBe(0.96);
      expect(stats.z.max).toBe(2.10);
      expect(stats.z.avg).toBeCloseTo(1.295, 2);
    });

    it('debería lanzar error cuando no hay datos válidos', () => {
      analyzer.data = [{ date: '2025-08-12', x: 0, y: 0, z: 0 }];

      expect(() => analyzer.calculateStatistics()).toThrow('No hay datos válidos para analizar');
    });
  });

  describe('calculateStandardDeviation', () => {
    it('debería calcular desviación estándar correctamente', () => {
      const values = [1, 2, 3, 4, 5];
      const std = analyzer.calculateStandardDeviation(values);

      expect(std).toBeCloseTo(1.414, 2);
    });

    it('debería retornar 0 para valores idénticos', () => {
      const values = [2, 2, 2, 2];
      const std = analyzer.calculateStandardDeviation(values);

      expect(std).toBe(0);
    });

    it('debería manejar array de un solo valor', () => {
      const values = [5];
      const std = analyzer.calculateStandardDeviation(values);

      expect(std).toBe(0);
    });
  });

  describe('classifySeverity', () => {
    it('debería clasificar como BUENO para valores < 0.71', () => {
      const result = analyzer.classifySeverity(0.5);

      expect(result.level).toBe('BUENO');
      expect(result.color).toBe('green');
      expect(result.action).toBe('Continuar operación normal');
    });

    it('debería clasificar como SATISFACTORIO para valores 0.71-1.8', () => {
      const result = analyzer.classifySeverity(1.2);

      expect(result.level).toBe('SATISFACTORIO');
      expect(result.color).toBe('yellow');
      expect(result.action).toBe('Monitoreo de rutina');
    });

    it('debería clasificar como NO SATISFACTORIO para valores 1.8-4.5', () => {
      const result = analyzer.classifySeverity(3.0);

      expect(result.level).toBe('NO SATISFACTORIO');
      expect(result.color).toBe('orange');
      expect(result.action).toBe('Programar mantenimiento');
    });

    it('debería clasificar como INACEPTABLE para valores > 4.5', () => {
      const result = analyzer.classifySeverity(5.0);

      expect(result.level).toBe('INACEPTABLE');
      expect(result.color).toBe('red');
      expect(result.action).toBe('Mantenimiento inmediato');
    });

    it('debería manejar valores límite correctamente', () => {
      expect(analyzer.classifySeverity(0.71).level).toBe('SATISFACTORIO');
      expect(analyzer.classifySeverity(1.8).level).toBe('NO SATISFACTORIO');
      expect(analyzer.classifySeverity(4.5).level).toBe('INACEPTABLE');
    });
  });

  describe('identifyDowntime', () => {
    beforeEach(() => {
      analyzer.parseData(sampleCSVData);
    });

    it('debería identificar períodos de parada correctamente', () => {
      const downtimes = analyzer.identifyDowntime();

      expect(downtimes).toHaveLength(1);
      expect(downtimes[0]).toHaveProperty('start');
      expect(downtimes[0]).toHaveProperty('end');
      expect(downtimes[0]).toHaveProperty('duration');
      expect(downtimes[0].duration).toBe(2); // 2 registros con ceros
    });

    it('debería retornar array vacío cuando no hay paradas', () => {
      const noDowntimeCSV = `date	x	y	z
2025-08-12 06:04:37	0.95	1.13	0.96
2025-08-12 06:14:35	1.26	1.63	1.24`;

      analyzer.parseData(noDowntimeCSV);
      const downtimes = analyzer.identifyDowntime();

      expect(downtimes).toHaveLength(0);
    });

    it('debería manejar múltiples períodos de parada', () => {
      const multipleDowntimeCSV = `date	x	y	z
2025-08-12 06:04:37	1.95	1.13	0.96
2025-08-12 06:14:35	0	0	0
2025-08-12 06:24:35	1.26	1.68	1.10
2025-08-12 06:34:37	0	0	0
2025-08-12 06:44:35	0	0	0
2025-08-12 06:54:35	1.13	1.67	1.14`;

      analyzer.parseData(multipleDowntimeCSV);
      const downtimes = analyzer.identifyDowntime();

      expect(downtimes).toHaveLength(2);
      expect(downtimes[0].duration).toBe(1);
      expect(downtimes[1].duration).toBe(2);
    });
  });

  describe('calculateLinearTrend', () => {
    it('debería calcular tendencia creciente', () => {
      const values = [1, 2, 3, 4, 5];
      const trend = analyzer.calculateLinearTrend(values);

      expect(trend).toBeCloseTo(1, 1); // Pendiente aproximadamente 1
    });

    it('debería calcular tendencia decreciente', () => {
      const values = [5, 4, 3, 2, 1];
      const trend = analyzer.calculateLinearTrend(values);

      expect(trend).toBeCloseTo(-1, 1); // Pendiente aproximadamente -1
    });

    it('debería calcular tendencia estable', () => {
      const values = [3, 3, 3, 3, 3];
      const trend = analyzer.calculateLinearTrend(values);

      expect(trend).toBeCloseTo(0, 2);
    });
  });

  describe('detectTrends', () => {
    it('debería detectar tendencias correctamente', () => {
      // Crear datos con tendencia creciente en Y
      const trendData = Array.from({ length: 25 }, (_, i) => ({
        date: `2025-08-12 ${String(i + 6).padStart(2, '0')}:00:00`,
        x: 1.0 + Math.random() * 0.1,
        y: 1.0 + i * 0.05, // Tendencia creciente
        z: 1.0 + Math.random() * 0.1
      }));

      analyzer.data = trendData;
      const trends = analyzer.detectTrends();

      expect(trends).toHaveProperty('x');
      expect(trends).toHaveProperty('y');
      expect(trends).toHaveProperty('z');
      expect(trends.y.direction).toBe('INCREMENTO');
    });

    it('debería retornar null para datos insuficientes', () => {
      analyzer.data = Array.from({ length: 5 }, (_, i) => ({
        date: `2025-08-12 0${i}:00:00`,
        x: 1.0, y: 1.0, z: 1.0
      }));

      const trends = analyzer.detectTrends();
      expect(trends).toBeNull();
    });
  });

  describe('analyze', () => {
    beforeEach(() => {
      analyzer.parseData(sampleCSVData);
    });

    it('debería realizar análisis completo', () => {
      const analysis = analyzer.analyze();

      expect(analysis).toHaveProperty('totalRecords');
      expect(analysis).toHaveProperty('validRecords');
      expect(analysis).toHaveProperty('downtimeRecords');
      expect(analysis).toHaveProperty('downtimePeriods');
      expect(analysis).toHaveProperty('axisAnalysis');
      expect(analysis).toHaveProperty('worstAxis');
      expect(analysis).toHaveProperty('overallSeverity');
      expect(analysis).toHaveProperty('recommendations');
    });

    it('debería identificar el eje más crítico', () => {
      analyzer.parseData(highVibrationCSV);
      const analysis = analyzer.analyze();

      expect(['x', 'y', 'z']).toContain(analysis.worstAxis);
      expect(analysis.overallSeverity.level).toBe('INACEPTABLE');
    });

    it('debería lanzar error sin datos', () => {
      const emptyAnalyzer = new VibrationAnalyzer();
      expect(() => emptyAnalyzer.analyze()).toThrow('No hay datos para analizar');
    });
  });

  describe('getSeverityLevel', () => {
    it('debería convertir niveles de texto a números', () => {
      expect(analyzer.getSeverityLevel('BUENO')).toBe(1);
      expect(analyzer.getSeverityLevel('SATISFACTORIO')).toBe(2);
      expect(analyzer.getSeverityLevel('NO SATISFACTORIO')).toBe(3);
      expect(analyzer.getSeverityLevel('INACEPTABLE')).toBe(4);
      expect(analyzer.getSeverityLevel('UNKNOWN')).toBe(0);
    });
  });

  describe('generateRecommendations', () => {
    it('debería generar recomendaciones para niveles altos', () => {
      analyzer.parseData(highVibrationCSV);
      const analysis = analyzer.analyze();

      expect(analysis.recommendations.length).toBeGreaterThan(0);
      expect(analysis.recommendations[0]).toContain('URGENTE');
    });

    it('debería generar recomendaciones normales para niveles bajos', () => {
      analyzer.parseData(lowVibrationCSV);
      const analysis = analyzer.analyze();

      expect(analysis.recommendations).toContain('✅ NORMAL - El motor opera dentro de parámetros normales. Continuar con monitoreo de rutina.');
    });

    it('debería incluir recomendaciones sobre paradas', () => {
      analyzer.parseData(sampleCSVData);
      const analysis = analyzer.analyze();

      const downtimeRec = analysis.recommendations.find(rec => rec.includes('PARADAS'));
      expect(downtimeRec).toBeDefined();
    });
  });

  describe('generateReport', () => {
    it('debería generar reporte completo', () => {
      analyzer.parseData(sampleCSVData);
      analyzer.analyze();

      const report = analyzer.generateReport();

      expect(report).toContain('REPORTE DE ANÁLISIS DE VIBRACIÓN');
      expect(report).toContain('Horizontal (X)');
      expect(report).toContain('Vertical (Y)');
      expect(report).toContain('Axial (Z)');
      expect(report).toContain('RECOMENDACIONES');
    });

    it('debería mostrar mensaje cuando no hay análisis', () => {
      const report = analyzer.generateReport();
      expect(report).toBe('No se ha realizado análisis. Use analyze() primero.');
    });
  });

  describe('getChartData', () => {
    beforeEach(() => {
      analyzer.parseData(sampleCSVData);
    });

    it('debería generar datos para gráficas', () => {
      const chartData = analyzer.getChartData(5);

      expect(chartData).toHaveProperty('labels');
      expect(chartData).toHaveProperty('datasets');
      expect(chartData).toHaveProperty('severityLines');
      expect(chartData.datasets).toHaveLength(3); // X, Y, Z
      expect(chartData.labels.length).toBeLessThanOrEqual(5);
    });

    it('debería limitar el número de registros', () => {
      const chartData = analyzer.getChartData(3);
      expect(chartData.labels.length).toBeLessThanOrEqual(3);
    });

    it('debería incluir líneas de severidad', () => {
      const chartData = analyzer.getChartData();

      expect(chartData.severityLines.good).toBe(0.71);
      expect(chartData.severityLines.satisfactory).toBe(1.8);
      expect(chartData.severityLines.unsatisfactory).toBe(4.5);
    });
  });

  describe('Integration Tests', () => {
    it('debería procesar flujo completo de análisis', () => {
      const csvData = `date	x	y	z
2025-08-12 06:00:00	0.50	0.60	0.55
2025-08-12 07:00:00	1.20	1.50	1.10
2025-08-12 08:00:00	2.80	3.20	2.90
2025-08-12 09:00:00	0	0	0
2025-08-12 10:00:00	1.00	1.30	1.05`;

      // Flujo completo
      const recordCount = analyzer.parseData(csvData);
      const analysis = analyzer.analyze();
      const report = analyzer.generateReport();
      const chartData = analyzer.getChartData();

      // Verificaciones
      expect(recordCount).toBe(5);
      expect(analysis.validRecords).toBe(4);
      expect(analysis.downtimePeriods).toHaveLength(1);
      expect(report).toContain('REPORTE DE ANÁLISIS');
      expect(chartData.datasets).toHaveLength(3);
    });

    it('debería manejar diferentes escenarios de severidad', () => {
      const scenarios = [
        { data: lowVibrationCSV, expectedLevel: 'BUENO' },
        { data: sampleCSVData, expectedLevel: 'SATISFACTORIO' },
        { data: highVibrationCSV, expectedLevel: 'INACEPTABLE' }
      ];

      scenarios.forEach(scenario => {
        const testAnalyzer = new VibrationAnalyzer();
        testAnalyzer.parseData(scenario.data);
        const analysis = testAnalyzer.analyze();

        expect(analysis.overallSeverity.level).toBe(scenario.expectedLevel);
      });
    });
  });
});
